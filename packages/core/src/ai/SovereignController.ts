import type { Command } from '../commands/Command.types';
import { NO_HEADING } from '../commands/handlers/StopHandler.constants';
import type { SovereignProfileDefinition } from '../content/ai/ai.types';
import type { AiMemory } from '../state/AiState.types';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import { sqrt } from '../utils/deterministicMath';
import { circleAroundRect, clampToRect, isPointInRect } from '../utils/geometry';
import type { Vec2 } from '../utils/geometry.types';
import { TickRate } from '../utils/TickRate';
import type { Controller, Decision, DecisionInput } from './Controller.types';
import type { SovereignStep, SovereignTurn } from './SovereignController.types';
import { waypointStep } from './waypointStep';

/**
 * Drives a Sovereign (DEC-72, architecture 11 §4). It holds its throne room, which it reads from
 * the Sovereign (`EntityStore.throneRoomOf`, set once at spawn, DEC-461, HC-B77 (1)): the drawn
 * hall's upright box and the throne point. It fights the nearest intruder: a living enemy or neutral
 * unit whose centre is in the box, or one that attacks it from within its reach (DEC-484). It keeps
 * that target while the target stays an intruder. It walks to the target, round blocked ground by
 * A\* waypoints inside the box, and its goal stays `roomMargin` inside each edge of the box, so it
 * never leaves the room. The attack itself (a cleave) is `CombatSystem`'s. With no target, it walks back to the
 * throne point and stands there. A Sovereign with no throne room decides nothing.
 *
 * Sniping (DEC-72): an enemy that has the Sovereign as its attack target and in its own reach,
 * while the Sovereign cannot reach it, is a sniper. After `snipePatienceSeconds` of this, the
 * Sovereign snipes it: it targets the sniper and sends `boss-move` with the profile's `snipe`, a
 * beam that `BossMoveSystem` aims at the attack target. It stands through the telegraph and the
 * recovery. Stateless: the target, the sniper and the timers live in the brain's memory.
 */
export class SovereignController implements Controller {
  public readonly id = 'sovereign';

  /** @param profiles - Every Sovereign profile by id (`content/ai/sovereigns/`). */
  public constructor(
    private readonly profiles: Readonly<Record<string, SovereignProfileDefinition>>,
  ) {}

  /** Whether `profileId` names a Sovereign profile. */
  public hasProfile(profileId: string): boolean {
    return this.profiles[profileId] !== undefined;
  }

  /**
   * Decides one step. A Sovereign that is not in the spatial index, has no team or has no throne
   * room decides nothing.
   *
   * @throws Error when the brain names no Sovereign profile (a content error).
   */
  public decide({ state, entityId, brain, perception }: DecisionInput): Decision {
    const profile = this.profiles[brain.profileId];
    if (profile === undefined) {
      throw new Error(
        `Entity "${entityId}" names Sovereign profile "${brain.profileId}", unknown.`,
      );
    }
    const at = SovereignController.positionOf(state, entityId);
    const team = state.entities.teamOf(entityId);
    const room = state.entities.throneRoomOf(entityId);
    if (at === null || team === undefined || room === undefined) {
      return { commands: [], memory: brain.memory, rngState: brain.rngState };
    }
    const rate = new TickRate(state.config.tickRate);
    const { commands, memory } = SovereignController.step({
      state,
      id: entityId,
      team,
      at,
      room,
      memory: brain.memory,
      profile,
      perception,
      ticks: (seconds) => rate.toTicks(seconds),
    });
    return { commands, memory, rngState: brain.rngState };
  }

  /** Stands while a snipe lands and recovers; else snipes when it may, or holds the room. */
  private static step(turn: SovereignTurn): SovereignStep {
    if (turn.state.tick < SovereignController.numberOf(turn.memory, 'standUntil')) {
      return { commands: [], memory: turn.memory };
    }
    const watched = { ...turn, memory: SovereignController.watch(turn) };
    return SovereignController.snipe(watched) ?? SovereignController.holdRoom(watched);
  }

  /**
   * The memory with this decision's sniper: the one it watched before if that one still snipes,
   * else the nearest one within the snipe's range (ties go to the lower id), with the tick it was
   * first seen; `null` for none.
   */
  private static watch({
    state,
    id,
    team,
    at,
    memory,
    profile,
    perception,
  }: SovereignTurn): AiMemory {
    const watched = typeof memory.sniperId === 'string' ? memory.sniperId : null;
    const sniperId = SovereignController.nearest(
      state,
      perception.unitsWithin(at, profile.snipe.range, { hostileTo: team, aliveOnly: true }),
      at,
      (candidate) => SovereignController.isSniping(state, candidate, id),
      watched,
    );
    const sniperSince =
      sniperId === null
        ? null
        : sniperId === watched
          ? (memory.sniperSince ?? state.tick)
          : state.tick;
    return { ...memory, sniperId, sniperSince };
  }

  /**
   * Snipes the sniper once it has sniped for `snipePatienceSeconds` and the snipe is off cooldown;
   * `null` when it may not.
   */
  private static snipe({ state, id, memory, profile, ticks }: SovereignTurn): SovereignStep | null {
    const { sniperId } = memory;
    if (
      typeof sniperId !== 'string' ||
      state.tick - SovereignController.numberOf(memory, 'sniperSince') <
        ticks(profile.snipePatienceSeconds) ||
      state.tick < SovereignController.numberOf(memory, 'snipeReadyAt')
    ) {
      return null;
    }
    // The command applies next tick, and the move lands its telegraph after that (`boss-move`).
    const landTick = state.tick + 1 + ticks(profile.snipe.telegraphSeconds);
    return {
      commands: [
        { type: 'move', actorId: id, direction: NO_HEADING },
        { type: 'attack-target', actorId: id, targetId: sniperId },
        { type: 'boss-move', actorId: id, moveId: profile.snipe.id },
      ],
      memory: {
        ...memory,
        targetId: sniperId,
        standUntil: landTick + ticks(profile.snipe.recoverSeconds),
        snipeReadyAt: landTick + ticks(profile.snipe.cooldownSeconds),
      },
    };
  }

  /** Targets the room's nearest intruder (or drops a target that left) and walks or stands. */
  private static holdRoom(turn: SovereignTurn): SovereignStep {
    const { id, memory } = turn;
    const kept = typeof memory.targetId === 'string' ? memory.targetId : null;
    const targetId = SovereignController.roomTarget(turn, kept);
    const commands: Command[] = [];
    if (targetId !== kept) {
      commands.push(
        targetId === null
          ? { type: 'stop', actorId: id }
          : { type: 'attack-target', actorId: id, targetId },
      );
    }
    commands.push({
      type: 'move',
      actorId: id,
      direction: SovereignController.heading(turn, targetId),
    });
    return { commands, memory: { ...memory, targetId } };
  }

  /**
   * The target to fight: `kept` while it is still an intruder (`isIntruder`), else the intruder
   * nearest the Sovereign, else `null`. A tie goes to the candidate listed first: the units round
   * the box come before the attackers, and each list is in id order.
   */
  private static roomTarget(turn: SovereignTurn, kept: EntityId | null): EntityId | null {
    const { state, id, team, at, room, profile, perception } = turn;
    if (kept !== null && SovereignController.isIntruder(turn, kept)) {
      return kept;
    }
    // The circle round the box holds the box. An attacker in reach past a corner of the box can
    // stand outside that circle (DEC-484); the snipe's range holds every attacker the Sovereign
    // answers. The spread copies each result: `Perception` reuses its result array.
    const { center, radius } = circleAroundRect(room.bounds);
    const candidates = [
      ...perception.unitsWithin(center, radius, { aliveOnly: true }),
      ...perception.unitsWithin(at, profile.snipe.range, {
        hostileTo: team,
        neutralAttackersOf: id,
        aliveOnly: true,
      }),
    ];
    return SovereignController.nearest(state, candidates, at, (candidate) =>
      SovereignController.isIntruder(turn, candidate),
    );
  }

  /**
   * The accepted candidate with a known position nearest `from` (ties go to the first, the lower
   * id), else `null`. An accepted `preferred` candidate wins at once.
   */
  private static nearest(
    state: GameState,
    candidates: Iterable<EntityId>,
    from: Vec2,
    accept: (candidate: EntityId) => boolean,
    preferred: EntityId | null = null,
  ): EntityId | null {
    let best: EntityId | null = null;
    let bestGap = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
      const point = SovereignController.positionOf(state, candidate);
      if (point === null || !accept(candidate)) continue;
      if (candidate === preferred) return candidate;
      const gap = SovereignController.gap(point, from);
      if (gap < bestGap) {
        best = candidate;
        bestGap = gap;
      }
    }
    return best;
  }

  /**
   * Whether `candidate` is a living unit of another team (enemy or neutral) whose centre is in the
   * room's box, edges included, or that attacks the Sovereign from within the Sovereign's reach.
   * DEC-484: the King also fights an attacker that he can reach, and he never leaves the room
   * (`heading` stands while the target is in reach).
   */
  private static isIntruder(
    { state, id, team, room }: SovereignTurn,
    candidate: EntityId,
  ): boolean {
    const other = state.entities.teamOf(candidate);
    const point = SovereignController.positionOf(state, candidate);
    return (
      other !== undefined &&
      other !== team &&
      point !== null &&
      state.entities.isAlive(candidate) &&
      (isPointInRect(point, room.bounds) ||
        (state.entities.attackTargetOf(candidate) === id &&
          state.entities.isInReach(id, candidate)))
    );
  }

  /**
   * The way to walk: none with the target in reach; else toward the target, clamped per axis to
   * `roomMargin` inside the room's box, or, with no target, toward the throne point; none once
   * that point is within `arrivalRadius`. Where blocked ground (the throne) lies on the straight
   * line, it heads for the next A\* waypoint of `state.paths` round it (`waypointStep`). It takes
   * only a waypoint inside the room's box: the box is convex and holds both ends, so each leg
   * stays in the room (DEC-72, DEC-484). It stands when there is no such way.
   */
  private static heading(turn: SovereignTurn, targetId: EntityId | null): Vec2 {
    const { state, id, at, room, profile } = turn;
    if (targetId !== null && state.entities.isInReach(id, targetId)) {
      return NO_HEADING;
    }
    const point = targetId === null ? null : SovereignController.positionOf(state, targetId);
    const goal = point === null ? room.throne : clampToRect(point, room.bounds, profile.roomMargin);
    if (SovereignController.gap(goal, at) <= profile.arrivalRadius) {
      return NO_HEADING;
    }
    // ponytail: no cache, one search per decision while the line is blocked (2 Kings, a room-sized
    // way). Upgrade: pass his memory as `waypointStep`'s cache if profiling shows the cost.
    const next = { x: 0, y: 0 };
    const isInRoom = (waypoint: Vec2): boolean => isPointInRect(waypoint, room.bounds);
    if (waypointStep(state.paths, at, goal, next, { isAccepted: isInRoom }) === 'none') {
      return NO_HEADING;
    }
    const length = SovereignController.gap(next, at);
    return length === 0 ? NO_HEADING : { x: (next.x - at.x) / length, y: (next.y - at.y) / length };
  }

  /**
   * Whether `attackerId` attacks the Sovereign from out of its reach: the Sovereign is its attack
   * target and in its reach, and the Sovereign cannot reach it.
   */
  private static isSniping(state: GameState, attackerId: EntityId, sovereignId: EntityId): boolean {
    return (
      state.entities.attackTargetOf(attackerId) === sovereignId &&
      state.entities.isInReach(attackerId, sovereignId) &&
      !state.entities.isInReach(sovereignId, attackerId)
    );
  }

  /** Where the spatial index holds `id`, or `null` when it does not. */
  private static positionOf(state: GameState, id: EntityId): Vec2 | null {
    const index = state.space?.indexOf(id);
    if (state.space === null || index === undefined) return null;
    return {
      x: state.space.positions[2 * index] ?? 0,
      y: state.space.positions[2 * index + 1] ?? 0,
    };
  }

  /** A number the memory holds under `key`, or 0. */
  private static numberOf(memory: AiMemory, key: string): number {
    const value = memory[key];
    return typeof value === 'number' ? value : 0;
  }

  /** The distance between two points. */
  private static gap(from: Vec2, to: Vec2): number {
    return sqrt((from.x - to.x) ** 2 + (from.y - to.y) ** 2);
  }
}
