import type { AiMemory } from '../content/ai/ai.types';
import type { EntityId } from '../state/EntityStore.types';
import { compareById } from '../utils/compareById';
import type { Vec2 } from '../utils/geometry.types';
import { SeededRandom } from '../utils/SeededRandom';
import type { BtStatus } from './bt/BtNode.types';
import type { BotMemory, BotLegendControllerContent, BotTurn } from './BotLegendController.types';
import { BotMovement } from './BotMovement';
import { BotTargeting } from './BotTargeting';
import type { Decision, DecisionInput } from './Controller.types';
import { pickReadySlot } from './pickReadySlot';
import { isPlayableTeam } from '../teams/playableTeams';

/**
 * The conditions and actions every bot Legend tree is built from (architecture 11 §4.2):
 * surviving, choosing and fighting an enemy (and casting), defending its own lane structures,
 * attacking the lane's next enemy structure and walking. Which enemy it picks is `BotTargeting`'s;
 * how the bot gets there (A\* round obstacles, footprint edges, detours) is `BotMovement`'s;
 * following the lane is `BotLaneLeaves`'. `BotLegendController` and `RoverController` arrange the
 * leaves into their trees. Stateless apart from scratch: what a bot remembers is its brain.
 */
export class BotLeaves {
  private readonly movement = new BotMovement();
  private readonly targeting = new BotTargeting();

  /**
   * @param content - The difficulties, the retreat points and the bots' queries (`readiness`,
   *   `lineOfFire`, `reach`); the leaves hold no numbers.
   */
  public constructor(private readonly content: BotLegendControllerContent) {}

  /** Whether `profileId` names one of the injected difficulties. */
  public hasProfile(profileId: string): boolean {
    return this.content.difficulties[profileId] !== undefined;
  }

  /**
   * Gathers one decision's turn, or `null` when the bot cannot decide (not indexed or teamless).
   * A live attack on an untargetable unit starts the turn with a `stop`: the bot drops it
   * (DEC-266), as `CombatSystem` keeps it.
   *
   * @throws Error when the brain names a difficulty that does not exist (a content error).
   */
  public begin({ state, entityId, brain, perception }: DecisionInput): BotTurn | null {
    const difficulty = this.content.difficulties[brain.profileId];
    if (difficulty === undefined) {
      throw new Error(
        `Bot "${entityId}" names difficulty "${brain.profileId}", which does not exist.`,
      );
    }
    const position = BotMovement.positionOf(state, entityId);
    const team = state.entities.teamOf(entityId);
    if (position === undefined || !isPlayableTeam(team)) {
      return null;
    }
    const memory = BotLeaves.read(brain.memory, (id) => state.entities.isTargetable(id));
    const turn: BotTurn = {
      state,
      id: entityId,
      team,
      position,
      difficulty,
      perception,
      rng: SeededRandom.fromState(brain.rngState),
      memory,
      next: memory,
      commands: [],
      enemy: null,
      objective: null,
      destination: null,
    };
    const lock = state.entities.attackTargetOf(entityId);
    if (lock !== null && state.entities.isUntargetable(lock)) {
      BotMovement.stop(turn);
    }
    return turn;
  }

  /** The decision a finished turn makes; an unplayable turn keeps its brain. */
  public static finish(turn: BotTurn | null, input: DecisionInput): Decision {
    return turn === null
      ? { commands: [], memory: input.brain.memory, rngState: input.brain.rngState }
      : { commands: turn.commands, memory: turn.next, rngState: turn.rng.getState() };
  }

  /** Below the retreat line, or still under the rejoin line once retreating. */
  public shouldRetreat(turn: BotTurn): boolean {
    const health = turn.state.entities.healthFractionOf(turn.id) ?? 1;
    const { retreatHealthFraction, rejoinHealthFraction } = turn.difficulty;
    const isRetreating = turn.memory.isRetreating
      ? health < rejoinHealthFraction
      : health < retreatHealthFraction;
    turn.next = { ...turn.next, isRetreating };
    return isRetreating;
  }

  /** Drops the target and heads for the nearest allied retreat point (lower id on a tie). */
  public retreat(turn: BotTurn): BtStatus {
    let best: { readonly id: string; readonly position: Vec2 } | null = null;
    let bestGap = Number.POSITIVE_INFINITY;
    for (const feature of turn.state.world?.definition.features ?? []) {
      const gap = BotMovement.gapSquared(turn.position, feature.position);
      const isNearer =
        gap < bestGap || (gap === bestGap && best !== null && compareById(feature.id, best.id) < 0);
      if (feature.team === turn.team && this.content.retreatTo.includes(feature.kind) && isNearer) {
        best = feature;
        bestGap = gap;
      }
    }
    if (best === null) {
      return 'failure';
    }
    if (turn.memory.targetId !== null) {
      BotMovement.stop(turn);
    }
    return this.moveTo(turn, best.position);
  }

  /** Picks the enemy in `engageRadius` to fight (`BotTargeting.findEnemy`). */
  public findEnemy(turn: BotTurn): boolean {
    return this.targeting.findEnemy(turn);
  }

  /** Picks an enemy attacking the bot's own structures on `lane` (`BotTargeting.findDefence`). */
  public findDefence(turn: BotTurn, lane: string): boolean {
    return this.targeting.findDefence(turn, lane);
  }

  /**
   * Attacks `turn.enemy`, may cast at it, and closes in until it is in reach with a clear line of
   * fire (DEC-317). While a wall would stop its shot, it holds no target, so it does not shoot
   * into the wall, and it moves for a clear shot (DEC-317 addendum). An enemy on ground
   * the nav grid blocks (inside a tower's fort court) is closed in on as a siege closes in, so the
   * bot follows it inside instead of waiting at the edge (DEC-189). A bot stuck on the way goes
   * round (`BotMovement.goRound`, DEC-193).
   */
  public fight(turn: BotTurn): BtStatus {
    const { state, id, enemy } = turn;
    const at = enemy === null ? undefined : BotMovement.positionOf(state, enemy);
    if (enemy === null || at === undefined) {
      return 'failure';
    }
    const isHolding = BotLeaves.attackAndHold(
      turn,
      enemy,
      this.content.reach.isInReach(state.entities, id, enemy),
      this.content.lineOfFire.isClear(state, id, enemy),
    );
    this.mayCast(turn, enemy, at);
    if (isHolding) {
      return 'running';
    }
    if (BotMovement.goRound(turn)) {
      return 'running';
    }
    const isOnOpenGround = state.world?.grid.isWalkableAt(at.x, at.y) ?? true;
    return isOnOpenGround ? this.moveTo(turn, at) : this.movement.closeIn(turn, at, 0);
  }

  /**
   * Finds `lane`'s next standing enemy structure (18 §6.2) once the bot has come within
   * `engageRadius` of the point hordes gather at to attack it. A gate that cannot be broken yet
   * does not count, so the bot stays with its horde, which holds in front of it.
   */
  public findObjective(turn: BotTurn, lane: string): boolean {
    const { state, team, position, difficulty } = turn;
    const routes = state.world?.routes ?? null;
    if (routes === null || lane === '') {
      return false;
    }
    const objective = state.laneStructures.objectiveFor(lane, team, state.entities);
    const progress = routes.distanceAlong(lane, team, position);
    if (
      objective === null ||
      !objective.isBreakable ||
      progress + difficulty.engageRadius < objective.frontProgress
    ) {
      return false;
    }
    turn.objective = objective;
    return true;
  }

  /**
   * Attacks `turn.objective` (11 §4.2 `Push`): A\* to the edge of its footprint on the bot's side
   * (from its collider radius), then straight at it for the last step, holding once it is in
   * reach with a clear line of fire (B66-F1, `BotMovement.closeIn`, DEC-317). While a wall would
   * stop its shot it holds no target, as in `fight`. The edge faces the
   * bot, so a Stronghold behind its wall ring is reached through the ring's gate instead of leaned
   * on from outside. A bot stuck on the way goes round (`BotMovement.goRound`, DEC-193).
   */
  public siege(turn: BotTurn): BtStatus {
    const { state, id, objective } = turn;
    if (objective === null) {
      return 'failure';
    }
    const isHolding = BotLeaves.attackAndHold(
      turn,
      objective.id,
      this.content.reach.isInReach(state.entities, id, objective.id),
      this.content.lineOfFire.isClear(state, id, objective.id),
    );
    if (isHolding || BotMovement.goRound(turn)) {
      return 'running';
    }
    return this.movement.closeIn(turn, objective, objective.radius);
  }

  /**
   * One `move` toward `to`, or a halt once there, round blocked ground (`BotMovement.moveTo`):
   * the walking leaf of the trees.
   */
  public moveTo(turn: BotTurn, to: Vec2 | null): BtStatus {
    return this.movement.moveTo(turn, to);
  }

  /**
   * The opening Fight and Push share (DEC-168, B9). With a clear line of fire (`isClear`; always
   * for a melee attack) it points the bot's attack at `targetId` unless it already is, and holds
   * the bot still when it is also in reach. Without one it drops the target it holds, so
   * `CombatSystem`, which fires with no line-of-fire check, does not shoot into the wall (DEC-317
   * addendum). The `stop` that drops it also drops the heading, so the caller's `move` that
   * follows in the same turn keeps the bot moving for a clear shot. Returns whether it holds.
   */
  private static attackAndHold(
    turn: BotTurn,
    targetId: EntityId,
    isInReach: boolean,
    isClear: boolean,
  ): boolean {
    if (!isClear) {
      if (turn.memory.targetId !== null) {
        BotMovement.stop(turn);
      }
      return false;
    }
    if (targetId !== turn.memory.targetId) {
      turn.commands.push({ type: 'attack-target', actorId: turn.id, targetId });
      turn.next = { ...turn.next, targetId };
    }
    if (isInReach) {
      BotMovement.halt(turn);
    }
    return isInReach;
  }

  /**
   * Casts one of its ready abilities at the enemy when the cast is due and the roll comes up
   * (11 §4.2, DEC-205); with none ready it casts nothing and tries again next decision.
   */
  private mayCast(turn: BotTurn, enemy: EntityId, at: Vec2): void {
    const { abilityUseChance, castIntervalTicks } = turn.difficulty;
    if (turn.state.tick < turn.memory.nextCastTick || turn.rng.nextFloat() >= abilityUseChance) {
      return;
    }
    const aim = { point: { x: at.x, y: at.y }, targetId: enemy };
    const slot = pickReadySlot(turn, this.content.readiness, aim);
    if (slot === null) {
      return;
    }
    turn.commands.push({ type: 'cast-ability', actorId: turn.id, slot, aim });
    turn.next = { ...turn.next, nextCastTick: turn.state.tick + castIntervalTicks };
  }

  /**
   * A bot's memory from its brain; anything it does not hold reads as a fresh bot's. A target it
   * may no longer pick (dead, removed or Veiled, DEC-266) reads as none, so a later fight with it
   * sends a new `attack-target` (`CombatSystem` keeps a Veiled target but does not hit it).
   */
  private static read(memory: AiMemory, isTargetable: (id: EntityId) => boolean): BotMemory {
    return {
      lane: typeof memory.lane === 'string' ? memory.lane : '',
      isRetreating: memory.isRetreating === true,
      targetId:
        typeof memory.targetId === 'string' && isTargetable(memory.targetId)
          ? memory.targetId
          : null,
      nextCastTick: typeof memory.nextCastTick === 'number' ? memory.nextCastTick : 0,
      isHalted: memory.isHalted === true,
      pathGoalX: typeof memory.pathGoalX === 'number' ? memory.pathGoalX : null,
      pathGoalY: typeof memory.pathGoalY === 'number' ? memory.pathGoalY : null,
      pathStepX: typeof memory.pathStepX === 'number' ? memory.pathStepX : null,
      pathStepY: typeof memory.pathStepY === 'number' ? memory.pathStepY : null,
      pathVersion: typeof memory.pathVersion === 'number' ? memory.pathVersion : null,
    };
  }
}
