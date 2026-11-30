import type {
  StatusEffectDefinition,
  StatusFlag,
  StatusStat,
  StatusSteeringKind,
} from '../content/status-effects/statusEffects.types';
import type { ScaledModifier } from './StatusEffects.types';
import { StatusEffectRuntime } from './StatusEffectRuntime';

/**
 * The statuses on an entity (architecture 05 section 8) and what they add up to: one multiplier per
 * stat (each modifier's `value` once per stack, `StatModifier`) and the set of flags, recomputed
 * whenever the list changes or a status breaks, so every reader asks one question per tick. A
 * modifier scaled by lost health (`byLostHealth`) is kept apart and added in when its reader gives
 * the health. An entity without this component is immune to statuses (structures); one with it may
 * be immune to some by its content (`UnitDefinition.statusImmunities`: the Sentinel to Fear,
 * DEC-207). Ids are plain strings (`components/` may not import `state/`).
 */
export class StatusEffects {
  private readonly activeList: StatusEffectRuntime[] = [];

  private readonly immunities: ReadonlySet<string>;

  /** The newest active status that steers its holder; recomputed with the flags. */
  private steeringStatus: StatusEffectRuntime | undefined = undefined;

  /** @param immunities - The ids of the statuses this entity never gets (its content's). */
  public constructor(immunities: readonly string[] = []) {
    this.immunities = new Set(immunities);
  }

  private readonly spare: StatusEffectRuntime[] = [];

  /** Per stat, every active fixed `mul` modifier's `value` raised to its stacks. */
  private readonly products = new Map<StatusStat, number>();

  /** Per stat, the sum of every active fixed `add` modifier's `value` × its stacks. */
  private readonly bonuses = new Map<StatusStat, number>();

  /** The active modifiers scaled by lost health; empty for nearly every entity. */
  private readonly scaled: ScaledModifier[] = [];

  private readonly flags = new Set<StatusFlag>();

  /** The active statuses, oldest first. Read them, do not keep them: they are reused. */
  public get active(): readonly StatusEffectRuntime[] {
    return this.activeList;
  }

  /**
   * Applies `definition` (loaded, in ticks) at `tick`: a new instance, or the active one reapplied
   * by its stacking rule. Use `combat/StatusEffectApplier`, which also emits `status-applied`.
   *
   * @param durationTicks - This application's duration when its source overrides the definition's.
   * @param steering - This application's form, of the definition's `steering` forms; the first
   *   form when omitted.
   */
  public apply(
    definition: StatusEffectDefinition,
    sourceId: string | null,
    tick: number,
    durationTicks?: number,
    steering?: StatusSteeringKind,
  ): void {
    const existing = this.find(definition.id);
    if (existing === undefined) {
      const runtime = this.spare.pop() ?? new StatusEffectRuntime(definition);
      this.activeList.push(runtime.start(definition, sourceId, tick, durationTicks, steering));
    } else {
      existing.reapply(sourceId, tick, durationTicks, steering);
    }
    this.recompute();
  }

  /**
   * Removes the status `statusId` now, whatever its timer (an aura left, a hold released). Returns
   * whether it was active. Use `combat/StatusEffectApplier.remove`, which also emits the event. Not
   * from inside a loop over `active` (a listener during `StatusEffectSystem`'s pass): it splices.
   */
  public remove(statusId: string): boolean {
    const status = this.find(statusId);
    if (status === undefined) {
      return false;
    }
    this.activeList.splice(this.activeList.indexOf(status), 1);
    this.spare.push(status);
    this.recompute();
    return true;
  }

  /**
   * Takes `count` stacks (a whole number, at least 1) off status `statusId` now, keeping its
   * timer (a lost minion level); it ends when none are left. Returns the stacks left, or `undefined` when it was not active. Use
   * `combat/StatusEffectApplier.removeStacks`, which also emits the event.
   */
  public removeStacks(statusId: string, count: number): number | undefined {
    const status = this.find(statusId);
    if (status === undefined) {
      return undefined;
    }
    const left = Math.max(0, status.stacks - count);
    if (left === 0) {
      this.remove(statusId);
      return 0;
    }
    status.stacks = left;
    this.recompute();
    return left;
  }

  /** Removes every status that is over at `tick` (`StatusEffectRuntime.hasExpired`). */
  public expire(tick: number): void {
    let kept = 0;
    for (const status of this.activeList) {
      if (status.hasExpired(tick)) {
        this.spare.push(status);
      } else {
        this.activeList[kept] = status;
        kept += 1;
      }
    }
    if (kept !== this.activeList.length) {
      this.activeList.length = kept;
      this.recompute();
    }
  }

  /**
   * Marks every active status that `endsOnHit` as broken (its holder hit or was hit, DEC-267,
   * DEC-327) and returns whether any was. A broken status stops counting at once (no flags, no
   * modifiers), so a Veil ends at the hit; it stays listed, so this is safe inside a loop over
   * `active`, until `StatusEffectApplier.removeBroken` removes it. One that has run out at `tick`
   * does not break: it ends by expiry, so a hit inside its `status-expired` cannot end it twice.
   */
  public breakOnHit(tick: number): boolean {
    let hasBroken = false;
    for (const status of this.activeList) {
      if (status.definition.endsOnHit === true && !status.hasExpired(tick)) {
        status.isBroken = true;
        hasBroken = true;
      }
    }
    if (hasBroken) {
      this.recompute();
    }
    return hasBroken;
  }

  /** Whether this entity never gets the status `statusId` (`StatusEffectApplier` refuses it). */
  public isImmuneTo(statusId: string): boolean {
    return this.immunities.has(statusId);
  }

  /**
   * The newest active, unbroken status that steers this entity (`StatusEffectRuntime.steering`,
   * Fear), whose `heading` `MovementSystem` walks along in place of the entity's own (a zero
   * heading stands); `undefined` with none.
   */
  public get steering(): StatusEffectRuntime | undefined {
    return this.steeringStatus;
  }

  /**
   * What `stat` is multiplied by: (1 + every `add`) × every `mul`; 1 with no modifier on it.
   *
   * @param healthFraction - The holder's health over its max health, from 0 to 1, for a modifier
   *   scaled by lost health (`byLostHealth`); full health (no part of it) when omitted.
   */
  public multiplier(stat: StatusStat, healthFraction = 1): number {
    let bonus = this.bonuses.get(stat) ?? 0;
    let product = this.products.get(stat) ?? 1;
    if (this.scaled.length === 0) {
      return (1 + bonus) * product; // nearly every entity: no loop on the hot path (NFR-023)
    }
    for (const { stat: scaledStat, op, value, byLostHealth, stacks } of this.scaled) {
      if (scaledStat !== stat) {
        continue;
      }
      const part = Math.min(1, Math.max(0, (1 - healthFraction) / (1 - byLostHealth.fullAt)));
      for (let stack = 0; stack < stacks; stack += 1) {
        if (op === 'add') {
          bonus += value * part;
        } else {
          product *= 1 + (value - 1) * part;
        }
      }
    }
    return (1 + bonus) * product;
  }

  /**
   * What `stat` would be multiplied by with one more instance of `definition` (one stack) beside
   * the active ones, by the same fold as `multiplier`. It changes nothing. `BuffEffect` measures
   * the body that a cast would grow with it (DEC-382, `INBOX.md` HC-Q113, DEC-426 (b)).
   */
  public multiplierWith(
    stat: StatusStat,
    definition: Pick<StatusEffectDefinition, 'modifiers'>,
  ): number {
    const bonuses = new Map(this.bonuses);
    const products = new Map(this.products);
    for (const modifier of definition.modifiers) {
      StatusEffects.fold(bonuses, products, modifier, 1);
    }
    return StatusEffects.combine(stat, bonuses, products);
  }

  /** Whether any active status sets `flag`. */
  public has(flag: StatusFlag): boolean {
    return this.flags.has(flag);
  }

  private find(statusId: string): StatusEffectRuntime | undefined {
    for (const status of this.activeList) {
      if (status.definition.id === statusId) {
        return status;
      }
    }
    return undefined;
  }

  private recompute(): void {
    this.products.clear();
    this.bonuses.clear();
    this.scaled.length = 0;
    this.flags.clear();
    this.steeringStatus = undefined;
    for (const status of this.activeList) {
      const { definition, stacks, isBroken } = status;
      if (isBroken) {
        continue;
      }
      if (status.steering !== null) {
        this.steeringStatus = status;
      }
      for (const modifier of definition.modifiers) {
        const { stat, op, value, byLostHealth } = modifier;
        if (byLostHealth !== undefined) {
          this.scaled.push({ stat, op, value, byLostHealth, stacks });
        } else {
          StatusEffects.fold(this.bonuses, this.products, modifier, stacks);
        }
      }
      for (const flag of definition.flags) {
        this.flags.add(flag);
      }
    }
  }

  /** Folds `stacks` of one modifier into its stat's `add` bonus or `mul` product. */
  private static fold(
    bonuses: Map<StatusStat, number>,
    products: Map<StatusStat, number>,
    { stat, op, value }: StatusEffectDefinition['modifiers'][number],
    stacks: number,
  ): void {
    if (op === 'add') {
      bonuses.set(stat, (bonuses.get(stat) ?? 0) + value * stacks);
      return;
    }
    let product = products.get(stat) ?? 1;
    // Repeated multiplication, not Math.pow, which core avoids (ADR 0012).
    for (let stack = 0; stack < stacks; stack += 1) {
      product *= value;
    }
    products.set(stat, product);
  }

  /** A stat's multiplier: (1 + its `add` bonus) × its `mul` product. */
  private static combine(
    stat: StatusStat,
    bonuses: ReadonlyMap<StatusStat, number>,
    products: ReadonlyMap<StatusStat, number>,
  ): number {
    return (1 + (bonuses.get(stat) ?? 0)) * (products.get(stat) ?? 1);
  }
}
