import { Abilities } from '../components/Abilities';
import type { AbilitySlotRuntime } from '../components/AbilitySlotRuntime';
import { Health } from '../components/Health';
import { StatusEffects } from '../components/StatusEffects';
import type { ContentCatalogue } from '../content/ContentCatalogue';
import type {
  StatusEffectDefinition,
  StatusExpireSpec,
  StatusSteeringKind,
} from '../content/status-effects/statusEffects.types';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { Rng } from '../utils/Rng.types';

/**
 * The one way a status reaches or leaves an entity (architecture 05 section 8): abilities, weapons,
 * projectiles and structures call `apply`, auras and holds call `remove`, `StatusEffectSystem`
 * calls `expire` and `removeBroken`. It emits every `status-applied` and `status-expired`, and
 * fills the holder's `granted` slot with a status's `grants` ability while the status lasts (Fury's
 * dash, DEC-270), so the slot changes in the same call as the status. When the status whose ability
 * the slot holds ends, the slot takes the ability of the last status still active (oldest first)
 * that grants one, or empties, unless an ended status's `onExpire` lands a grant (`expire`). It
 * also tells an ability step how long a status lasts (`durationFor`).
 * `DefaultSystemPipeline` builds the match's one instance and hands it to the systems that need it.
 */
export class StatusEffectApplier {
  /** @param statuses - The loaded status effects (`loadStatusEffects`). */
  public constructor(private readonly statuses: ContentCatalogue<StatusEffectDefinition>) {}

  /**
   * The polarity of status `statusId` (`buff`, `debuff` or `form`), from its definition.
   *
   * @throws UnknownDefinitionError when no status has the id `statusId`.
   */
  public polarityOf(statusId: string): StatusEffectDefinition['polarity'] {
    return this.statuses.get(statusId).polarity;
  }

  /**
   * Applies status `statusId` to `targetId`, credited to `sourceId`. Returns whether it landed: a
   * missing or dead target, or one without `StatusEffects` (a structure), is immune, and so is a
   * `control-immune` target to hard control and a target whose content is immune to the status
   * (`StatusEffects.isImmuneTo`: the Sentinel to Fear, DEC-207), whatever the source.
   * Each application that lands draws from the match's seeded RNG (`state.rng`) only what its
   * status leaves open (Fear, DEC-382 (R3 D)): one of its `steering` forms when it has two or more,
   * and, with no `durationTicks`, a whole tick count from `durationTicks` to `maxDurationTicks`
   * when the status has a `maxDurationTicks`. Every other status draws nothing.
   *
   * @param durationTicks - The source's own duration for this application (a debuff step's
   *   `durationTicks`); the status's own duration, or a drawn one, when omitted.
   * @throws UnknownDefinitionError when no status has the id `statusId`.
   * @throws Error when `durationTicks` is given and is not a positive whole number of ticks.
   */
  public apply(
    state: GameState,
    targetId: EntityId,
    statusId: string,
    sourceId: EntityId | null,
    durationTicks?: number,
  ): boolean {
    if (durationTicks !== undefined && !(Number.isInteger(durationTicks) && durationTicks > 0)) {
      throw new Error(
        `A status duration must be a positive whole tick count, got ${String(durationTicks)}.`,
      );
    }
    const definition = this.statuses.get(statusId);
    const target = state.entities.get(targetId);
    const statuses = target?.findComponent(StatusEffects);
    if (
      target === undefined ||
      statuses === undefined ||
      target.findComponent(Health)?.isDead === true ||
      statuses.isImmuneTo(statusId) ||
      (definition.controlClass === 'hard' && statuses.has('control-immune'))
    ) {
      return false;
    }
    const steering = StatusEffectApplier.drawForm(definition, state.rng);
    statuses.apply(
      definition,
      sourceId,
      state.tick,
      durationTicks ?? StatusEffectApplier.drawDuration(definition, state.rng),
      steering,
    );
    if (definition.grants !== undefined) {
      target.findComponent(Abilities)?.slot('granted')?.hold(definition.grants);
    }
    state.events.emit('status-applied', { entityId: targetId, statusId, sourceId });
    return true;
  }

  /**
   * How long status `statusId` lasts when an ability's step applies it, in ticks: the step's own
   * time, else the status's own duration, times `stretch` (the caster's `abilityDuration`,
   * Erudition, DEC-337), rounded and at least 1 tick. A status with `hasFixedDuration` keeps its
   * time (DEC-361). A status that draws its time (`maxDurationTicks`: Fear, DEC-382 (R3 D)),
   * applied by a step with no time of its own, gets no time here: `apply` draws it where the
   * application lands.
   *
   * @remarks ponytail: `stretch` does not lengthen a drawn time. No caster with `abilityDuration`
   * applies a status that draws its time (Fear is the Sentinel's Rip & Tear). Upgrade: pass
   * `stretch` to `apply` and stretch the drawn time there.
   *
   * @param statusId - The status the step applies.
   * @param stepTicks - The step's own `durationTicks`, if it has one.
   * @param stretch - What the time is multiplied by (`CastFacts.stretch`).
   * @returns The ticks, or `undefined` when neither the step nor the status has a time (a status
   *   that lasts until removed, applied by a step with no time of its own), or when the step has
   *   no time and the status draws its own.
   * @throws UnknownDefinitionError when no status has the id `statusId`.
   */
  public durationFor(
    statusId: string,
    stepTicks: number | undefined,
    stretch: number,
  ): number | undefined {
    const { durationTicks, maxDurationTicks, hasFixedDuration } = this.statuses.get(statusId);
    if (stepTicks === undefined && maxDurationTicks !== undefined) {
      return undefined;
    }
    const own = stepTicks ?? durationTicks;
    const factor = hasFixedDuration === true ? 1 : stretch;
    return own === null ? undefined : Math.max(1, Math.round(own * factor));
  }

  /**
   * Ends status `statusId` on `targetId` now (an aura left, a hold released) and emits
   * `status-expired`. Returns whether it was active.
   */
  public remove(state: GameState, targetId: EntityId, statusId: string): boolean {
    const statuses = state.entities.get(targetId)?.findComponent(StatusEffects);
    const active = statuses?.active.find((status) => status.definition.id === statusId);
    if (statuses === undefined || active === undefined) {
      return false;
    }
    const { sourceId, definition } = active;
    statuses.remove(statusId);
    StatusEffectApplier.ended(state, targetId, statuses, definition, sourceId);
    return true;
  }

  /**
   * Takes `count` stacks off status `statusId` on `targetId` (a lost minion level) with one event:
   * `status-stacks-lost` with the stacks left, or, when none is left, the end `remove` gives
   * (`granted` slot, `status-expired`). Returns whether it was active.
   */
  public removeStacks(
    state: GameState,
    targetId: EntityId,
    statusId: string,
    count: number,
  ): boolean {
    const statuses = state.entities.get(targetId)?.findComponent(StatusEffects);
    const active = statuses?.active.find((status) => status.definition.id === statusId);
    if (statuses === undefined || active === undefined) {
      return false;
    }
    const { sourceId, definition } = active;
    const stacks = statuses.removeStacks(statusId, count) ?? 0;
    if (stacks === 0) {
      StatusEffectApplier.ended(state, targetId, statuses, definition, sourceId);
    } else {
      state.events.emit('status-stacks-lost', { entityId: targetId, statusId, sourceId, stacks });
    }
    return true;
  }

  /**
   * Ends every status on `targetId` that a hit broke (`StatusEffectRuntime.isBroken`, DEC-327),
   * oldest first, as `remove` does: no `onExpire`, since the status did not run out.
   */
  public removeBroken(state: GameState, targetId: EntityId): void {
    const broken = state.entities
      .get(targetId)
      ?.findComponent(StatusEffects)
      ?.active.filter((status) => status.isBroken)
      .map((status) => status.definition.id);
    for (const statusId of broken ?? []) {
      this.remove(state, targetId, statusId);
    }
  }

  /**
   * Removes every status on `targetId` that is over at `state.tick`, emitting `status-expired` for
   * each, oldest first, then runs their `onExpire` (stun → `control-immune`), credited to the same
   * source. When the slot held the grant of a status that ended, it takes the grant of the last
   * status still active only if no follow-up landed a grant of its own.
   */
  public expire(state: GameState, targetId: EntityId): void {
    const target = state.entities.get(targetId);
    const statuses = target?.findComponent(StatusEffects);
    if (target === undefined || statuses === undefined) {
      return;
    }
    const slot = target.findComponent(Abilities)?.slot('granted');
    let hasGrantEnded = false;
    // Allocated only when a status with an onExpire times out, never per tick (NFR-023).
    let followUps: [StatusExpireSpec, EntityId | null][] | undefined;
    for (const status of statuses.active) {
      if (status.hasExpired(state.tick)) {
        state.events.emit('status-expired', {
          entityId: targetId,
          statusId: status.definition.id,
          sourceId: status.sourceId,
        });
        hasGrantEnded ||= StatusEffectApplier.holdsGrantOf(slot, status.definition);
        for (const spec of status.definition.onExpire) {
          (followUps ??= []).push([spec, status.sourceId]);
        }
      }
    }
    statuses.expire(state.tick);
    // A follow-up that lands a grant fills the slot itself, later than the expiry: the slot then
    // never passes through another ability on the way, which would end its cooldown (`hold`).
    let isRegrantDue = hasGrantEnded;
    if (followUps !== undefined) {
      for (const [spec, sourceId] of followUps) {
        if (
          this.apply(state, targetId, spec.statusId, sourceId) &&
          this.statuses.get(spec.statusId).grants !== undefined
        ) {
          isRegrantDue = false;
        }
      }
    }
    if (isRegrantDue) {
      StatusEffectApplier.regrant(slot, statuses);
    }
  }

  /**
   * The form of one application of `definition`: drawn from `rng` when the status has two or more
   * `steering` forms, its one form with no draw, `undefined` when it does not steer.
   */
  private static drawForm(
    definition: StatusEffectDefinition,
    rng: Rng,
  ): StatusSteeringKind | undefined {
    const forms = definition.steering ?? [];
    return forms.length < 2 ? forms[0] : forms[rng.nextInt(0, forms.length - 1)];
  }

  /**
   * The drawn duration of one application of `definition` with no source time: a whole tick count
   * from `durationTicks` to `maxDurationTicks`, both inclusive. `undefined`, with no draw, when the
   * status has no `maxDurationTicks` (it lasts its `durationTicks`).
   */
  private static drawDuration(definition: StatusEffectDefinition, rng: Rng): number | undefined {
    const { durationTicks, maxDurationTicks } = definition;
    return durationTicks === null || maxDurationTicks === undefined
      ? undefined
      : rng.nextInt(durationTicks, maxDurationTicks);
  }

  /**
   * Ends status `definition`, which has just left `statuses` on `targetId` before its time
   * (`remove`, or `removeStacks` with no stack left): when the holder's `granted` slot held its
   * grant, the slot takes the grant of the last status still active, or empties. Then it emits
   * `status-expired`.
   */
  private static ended(
    state: GameState,
    targetId: EntityId,
    statuses: StatusEffects,
    definition: StatusEffectDefinition,
    sourceId: EntityId | null,
  ): void {
    const slot = state.entities.get(targetId)?.findComponent(Abilities)?.slot('granted');
    if (StatusEffectApplier.holdsGrantOf(slot, definition)) {
      StatusEffectApplier.regrant(slot, statuses);
    }
    state.events.emit('status-expired', { entityId: targetId, statusId: definition.id, sourceId });
  }

  /** Whether `slot` (the holder's `granted` slot) holds the ability `definition` grants. */
  private static holdsGrantOf(
    slot: AbilitySlotRuntime | undefined,
    definition: StatusEffectDefinition,
  ): boolean {
    return definition.grants !== undefined && slot?.abilityId === definition.grants;
  }

  /**
   * Fills `slot` from `statuses` once the status whose ability it held has left them: the grant of
   * the last active status (oldest first) that has one, or nothing.
   */
  private static regrant(slot: AbilitySlotRuntime | undefined, statuses: StatusEffects): void {
    const granting = statuses.active.findLast(({ definition }) => definition.grants !== undefined);
    slot?.hold(granting?.definition.grants ?? null);
  }
}
