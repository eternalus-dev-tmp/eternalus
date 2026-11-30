import { Health } from '../components/Health';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { DamageSource, HitPath } from '../state/GameEvents.types';
import type { DamageResult } from './DamagePipeline.types';
import type { DamageStep } from './DamageStep.types';
import type { KillCredit } from './KillCredit';

/**
 * The one way damage reaches `Health` (architecture 05 §9). Anything with `Health` can be hit the
 * same way: Legends, mobs, bosses, structures and destructible obstacles such as trees. An entity
 * without `Health` (an indestructible obstacle) is never damaged.
 *
 * Emits `damage-applied` for every hit that lands, `damage-blocked` for one a step takes to 0, and
 * `entity-died` with the killer for the hit that takes health to 0; `DeathSystem` removes the dead
 * later in the tick. A fall (`collapse`) is announced the same way. With a `KillCredit`, a death by
 * the Cathedral gem names the victim's last enemy damager as its killer (DEC-346).
 *
 * Every rule that changes a hit (friendly fire, statuses, structure multipliers, breakability) is a
 * `DamageStep`, run in order before `Health`; add one in `defaultDamageSteps.ts`. No step changes
 * `kill` or `collapse`; `execute` runs the steps only to find a full block.
 */
export class DamagePipeline {
  /**
   * @param steps - The rules each hit runs through, in order (`createDefaultDamageSteps`).
   * @param credit - Who a death by the gem counts for (DEC-346), and the last Legend hitters a
   *   boss keeps (DEC-416); without it every killer is the hit's source and no boss keeps one.
   */
  public constructor(
    private readonly steps: readonly DamageStep[],
    private readonly credit?: KillCredit,
  ) {}

  /**
   * Deals `amount` (finite, ≥ 0) damage from `source` to `targetId`. `path` is where the hit came
   * from (the body-part bonuses read it, DEC-381); a hit from no side (a status tick, a collapse)
   * leaves it out.
   */
  public apply(
    state: GameState,
    targetId: EntityId,
    amount: number,
    source: DamageSource,
    path?: HitPath,
  ): DamageResult {
    return this.hit(state, targetId, amount, source, this.steps, path);
  }

  /**
   * Kills `targetId` with one hit from `source` for its whole health, shields included. No step
   * changes or blocks it (the gem eruption's blast, DEC-371 "BOSS guards" C: every unit in the zone
   * dies), and it emits the same events as a lethal `apply`, so kill credit and death are unchanged.
   * It skips breakability and friendly fire too: never use it on a wall, a gate or an ally.
   */
  public kill(state: GameState, targetId: EntityId, source: DamageSource): DamageResult {
    // `Health.applyDamage` takes only what the shields and health hold.
    return this.hit(state, targetId, Number.MAX_VALUE, source, []);
  }

  private hit(
    state: GameState,
    targetId: EntityId,
    amount: number,
    source: DamageSource,
    steps: readonly DamageStep[],
    path?: HitPath,
  ): DamageResult {
    const target = state.entities.get(targetId);
    if (target === undefined) {
      return { applied: false, reason: 'no-target' };
    }

    const health = target.findComponent(Health);
    if (health === undefined) {
      return { applied: false, reason: 'no-health' };
    }
    if (health.isDead) {
      return { applied: false, reason: 'already-dead' };
    }

    if (amount === 0) {
      return { applied: false, reason: 'zero-damage' };
    }
    const final = this.afterSteps(state, targetId, amount, source, steps, path);
    if (final === 0) {
      state.events.emit('damage-blocked', { targetId, source });
      return { applied: false, reason: 'blocked' };
    }
    return this.land(state, targetId, health, final, source);
  }

  /**
   * Takes all of `targetId`'s health from `source` in one hit that no step changes: it falls with
   * what it stands on or in (a building's contents, 07 §13; a wall turret on its pylon, DEC-388).
   * No modifier can leave it alive, so it falls on the same tick. It is announced as `apply`
   * announces a lethal hit, so the fall scores and pays as a last hit does.
   */
  public collapse(state: GameState, targetId: EntityId, source: DamageSource): DamageResult {
    const health = state.entities.get(targetId)?.findComponent(Health);
    if (health === undefined) {
      return { applied: false, reason: state.entities.has(targetId) ? 'no-health' : 'no-target' };
    }
    if (health.isDead) {
      return { applied: false, reason: 'already-dead' };
    }
    return this.land(state, targetId, health, health.total, source);
  }

  /**
   * Kills `targetId` outright (an ability's `execute` step, DEC-204): it takes the target's health
   * and every shield bar. The damage steps run on that amount only to find a full block (an
   * unbreakable structure, a body that takes no damage, a teammate): then nothing happens. A step
   * that only reduces the hit does not count, so nothing reduces an execute (not `damageTaken`,
   * not a shield). It is announced as a killing hit from `source` (`damage-applied`, then
   * `entity-died`), so the kill, the XP, the assists and the ultimate meter follow as for any kill.
   */
  public execute(state: GameState, targetId: EntityId, source: DamageSource): DamageResult {
    const target = state.entities.get(targetId);
    if (target === undefined) {
      return { applied: false, reason: 'no-target' };
    }
    const health = target.findComponent(Health);
    if (health === undefined) {
      return { applied: false, reason: 'no-health' };
    }
    if (health.isDead) {
      return { applied: false, reason: 'already-dead' };
    }
    if (this.afterSteps(state, targetId, health.total, source, this.steps) === 0) {
      return { applied: false, reason: 'blocked' };
    }
    return this.land(state, targetId, health, health.total, source);
  }

  /** `amount` after each of `steps`, in order, never below 0; `path` as `apply` takes it. */
  private afterSteps(
    state: GameState,
    targetId: EntityId,
    amount: number,
    source: DamageSource,
    steps: readonly DamageStep[],
    path?: HitPath,
  ): number {
    const from = path === undefined ? {} : { path };
    return steps.reduce(
      (current, step) =>
        Math.max(0, step.adjust({ targetId, amount: current, source, ...from }, state)),
      amount,
    );
  }

  /** Takes `amount` off `health` and announces the hit, and the death when it kills. */
  private land(
    state: GameState,
    targetId: EntityId,
    health: Health,
    amount: number,
    source: DamageSource,
  ): DamageResult {
    const { toShields, toBase } = health.applyDamage(amount);
    state.events.emit('damage-applied', { targetId, amount: toBase, absorbed: toShields, source });
    this.credit?.recordHit(state, targetId, source);

    const killed = health.isDead;
    if (killed) {
      const killer = this.credit?.killerOf(state, targetId, source) ?? source;
      state.events.emit('entity-died', { entityId: targetId, killer });
    }
    return { applied: true, amount: toBase, absorbed: toShields, killed };
  }
}
