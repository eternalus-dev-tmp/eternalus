import type { Command } from '../commands/Command.types';
import { NO_HEADING } from '../commands/handlers/StopHandler.constants';
import type { SovereignProfileDefinition } from '../content/ai/ai.types';
import type { AiMemory } from '../state/AiState.types';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import { sqrt } from '../utils/deterministicMath';
import type { Vec2 } from '../utils/geometry.types';
import { TickRate } from '../utils/TickRate';
import type { Controller, Decision, DecisionInput } from './Controller.types';
import type { SovereignStep, SovereignTurn } from './SovereignController.types';

/**
 * Drives a Sovereign (DEC-72, architecture 11 §4). It holds its throne room: a circle of the
 * profile's `roomRadius` around the throne point, which is where it stood at its first decision
 * (its spawn position). It fights the nearest living enemy or neutral unit whose centre is in the
 * room, and it keeps that target while the target stays in the room. It walks to the target, but
 * its centre stays `roomMargin` inside the room's edge, so it never leaves the room. The attack
 * itself (a cleave) is `CombatSystem`'s. With no target in the room, it walks back to the throne
 * point and stands there.
 *
 * Sniping (DEC-72): an enemy that has the Sovereign as its attack target and in its own reach,
 * while the Sovereign cannot reach it, is a sniper. After `snipePatienceSeconds` of this, the
 * Sovereign snipes it: it targets the sniper and sends `boss-move` with the profile's `snipe`, a
 * beam that `BossMoveSystem` aims at the attack target. It stands through the telegraph and the
 * recovery. Stateless: the throne point, the target, the sniper and the timers live in the
 * brain's memory.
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
   * Decides one step. A Sovereign that is not in the spatial index, or has no team, decides
   * nothing.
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
    if (at === null || team === undefined) {
      return { commands: [], memory: brain.memory, rngState: brain.rngState };
    }
    const { throneX, throneY } = brain.memory;
    const throne =
      typeof throneX === 'number' && typeof throneY === 'number' ? { x: throneX, y: throneY } : at;
    const rate = new TickRate(state.config.tickRate);
    const { commands, memory } = SovereignController.step({
      state,
      id: entityId,
      team,
      at,
      throne,
      memory: { ...brain.memory, throneX: throne.x, throneY: throne.y },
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
   * The target to fight: `kept` while it is still a living intruder in the room, else the living
   * enemy or neutral unit in the room nearest the Sovereign (ties go to the lower id), else `null`.
   */
  private static roomTarget(turn: SovereignTurn, kept: EntityId | null): EntityId | null {
    const { state, at, throne, profile, perception } = turn;
    if (kept !== null && SovereignController.isIntruder(turn, kept)) {
      return kept;
    }
    return SovereignController.nearest(
      state,
      perception.unitsWithin(throne, profile.roomRadius, { aliveOnly: true }),
      at,
      (candidate) => SovereignController.isIntruder(turn, candidate),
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

  /** Whether `candidate` is a living unit of another team (enemy or neutral) in the room. */
  private static isIntruder(
    { state, team, throne, profile }: SovereignTurn,
    candidate: EntityId,
  ): boolean {
    const other = state.entities.teamOf(candidate);
    const point = SovereignController.positionOf(state, candidate);
    return (
      other !== undefined &&
      other !== team &&
      point !== null &&
      state.entities.isAlive(candidate) &&
      SovereignController.gap(point, throne) <= profile.roomRadius
    );
  }

  /**
   * The way to walk: none with the target in reach; else toward the target, pulled in to
   * `roomMargin` inside the room's edge, or, with no target, toward the throne point; none once
   * that point is within `arrivalRadius`.
   */
  private static heading(turn: SovereignTurn, targetId: EntityId | null): Vec2 {
    const { state, id, at, throne, profile } = turn;
    if (targetId !== null && state.entities.isInReach(id, targetId)) {
      return NO_HEADING;
    }
    const point = targetId === null ? null : SovereignController.positionOf(state, targetId);
    const goal = point === null ? throne : SovereignController.inRoom(turn, point);
    const length = SovereignController.gap(goal, at);
    return length <= profile.arrivalRadius
      ? NO_HEADING
      : { x: (goal.x - at.x) / length, y: (goal.y - at.y) / length };
  }

  /** `point`, pulled in to at most `roomMargin` inside the room's edge. */
  private static inRoom({ throne, profile }: SovereignTurn, point: Vec2): Vec2 {
    const reach = Math.max(0, profile.roomRadius - profile.roomMargin);
    const out = SovereignController.gap(point, throne);
    return out <= reach
      ? point
      : {
          x: throne.x + ((point.x - throne.x) * reach) / out,
          y: throne.y + ((point.y - throne.y) * reach) / out,
        };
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
