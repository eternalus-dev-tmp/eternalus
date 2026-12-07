import { Abilities } from '../components/Abilities';
import type { Aim } from '../components/AbilitySlotRuntime.types';
import { Aether } from '../components/Aether';
import { Health } from '../components/Health';
import { Jump } from '../components/Jump';
import { StatusEffects } from '../components/StatusEffects';
import type {
  AbilityRejectReason,
  AbilitySlot,
} from '../content/abilities/AbilityDefinition.types';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { SlotReadiness } from '../state/SlotReadiness.types';
import type { Ability } from './AbilityRegistry.types';
import type { CastRejectReason } from './CastValidator.types';

/**
 * Decides whether a caster may cast a slot now (architecture 05 §6, §7): the one cast rule of a
 * match. `Simulation` builds one and injects it, as the `SlotReadiness` port, into the
 * `cast-ability` handler, the player snapshot and the bots, and gives it to `AbilitySystem`, which
 * asks again before the cast runs (ADR 0026 decision 2).
 * The checks, in order (the first that fails is the reason): the caster exists and is alive, the
 * slot holds an ability, the ability is built (`unavailable`), no other cast of the caster waits
 * (`casting`), the match does not hold units idle, no status forbids casting and the caster is
 * not in the air (`cannot-cast`: the countdown is a freeze, DEC-88; a Legend casts no ability in
 * the air, DEC-420 (4), but for a gadget, DEC-474, and a dash, DEC-466; a basic attack does not
 * come here), the cooldown is over, an ultimate's
 * meter is full (`not-charged`), the aether covers the price, the aim suits the ability's
 * targeting (its `CastTargeting` strategy: a directional cast needs a direction, `no-target`),
 * each step's own checks (`AbilityEffect.casterBlockedBy`: Berserk's grown body needs room,
 * `no-room`; then `AbilityEffect.aimBlockedBy`: a summoned wall needs room, `no-target`), then each
 * restriction in content order. `slotBlockedBy` runs the same checks without the aim's.
 * A refused cast spends nothing and starts no cooldown.
 */
export class CastValidator implements SlotReadiness {
  /** @param registry - Where abilities are composed (`AbilityRegistry`). */
  public constructor(private readonly registry: { resolve(abilityId: string): Ability }) {}

  /**
   * Why `actorId` may not cast `slot` now whatever the aim, or `null`: the slot's own state, for
   * the player snapshot.
   *
   * @throws Error when `actorId` names no entity.
   */
  public slotBlockedBy(
    state: GameState,
    actorId: EntityId,
    slot: AbilitySlot,
  ): AbilityRejectReason | null {
    const reason = this.blockedBy(state, actorId, slot, null);
    if (reason === 'unknown-entity') {
      throw new Error(`CastValidator: no entity "${actorId}" to judge slot ${slot} of.`);
    }
    return reason;
  }

  /**
   * What `abilityId` costs `actorId` now: its `aetherCost` times the caster's `aetherCost` status
   * multiplier (concussion's +25%, more-abilities.md §7).
   */
  public priceOf(state: GameState, actorId: EntityId, abilityId: string): number {
    return this.price(state, actorId, this.registry.resolve(abilityId));
  }

  /** The full cooldown of `abilityId` in ticks. */
  public cooldownTicksOf(abilityId: string): number {
    return this.registry.resolve(abilityId).definition.cooldownTicks;
  }

  /**
   * Whether a bot may cast what `actorId` holds in `slot`: the slot holds an ability not authored
   * `canBotCast: false` (`INBOX.md` HC-Q83).
   */
  public canBotCast(state: GameState, actorId: EntityId, slot: AbilitySlot): boolean {
    const abilityId = state.entities.get(actorId)?.findComponent(Abilities)?.slot(slot)?.abilityId;
    return abilityId != null && this.registry.resolve(abilityId).definition.canBotCast !== false;
  }

  /**
   * Why `actorId` may not cast `slot` aimed at `aim` now, or `null` when it may: the checks in
   * order, the aim's only when `aim` is given (`slotBlockedBy` passes `null`).
   */
  public blockedBy(
    state: GameState,
    actorId: EntityId,
    slot: AbilitySlot,
    aim: Aim | null,
  ): CastRejectReason | null {
    const caster = state.entities.get(actorId);
    if (caster === undefined) {
      return 'unknown-entity';
    }
    if (caster.findComponent(Health)?.isDead === true) {
      return 'dead';
    }
    const abilities = caster.findComponent(Abilities);
    const runtime = abilities?.slot(slot);
    if (abilities === undefined || runtime?.abilityId == null) {
      return 'empty-slot';
    }
    const ability = this.registry.resolve(runtime.abilityId);
    const { definition } = ability;
    if (!ability.isAvailable) {
      return 'unavailable';
    }
    if (abilities.hasPendingCast) {
      return 'casting';
    }
    // DEC-420 (4): a Legend attacks in the air but casts no ability in the air, but for a gadget
    // and a dash (`canCastInAir`).
    if (
      state.match.isIdleHeld ||
      caster.findComponent(StatusEffects)?.has('cannot-cast') === true ||
      (caster.findComponent(Jump)?.isAirborne === true && !CastValidator.canCastInAir(ability))
    ) {
      return 'cannot-cast';
    }
    if (runtime.isCoolingDown(state.tick)) {
      return 'on-cooldown';
    }
    if (definition.slot === 'ultimate' && runtime.charge < 1) {
      return 'not-charged';
    }
    if (caster.findComponent(Aether)?.canAfford(this.price(state, actorId, ability)) !== true) {
      return 'not-enough-aether';
    }
    const { targeting } = ability;
    const aimReason =
      aim === null || targeting === null
        ? null
        : targeting.strategy.aimBlockedBy(targeting.spec, aim, actorId, state);
    if (aimReason !== null) {
      return aimReason;
    }
    const stepReason = CastValidator.stepBlockedBy(ability, aim, actorId, state);
    if (stepReason !== null) {
      return stepReason;
    }
    for (const { rule, spec } of ability.restrictions) {
      const reason = rule.check(spec, actorId, state);
      if (reason !== null) {
        return reason;
      }
    }
    return null;
  }

  /**
   * Whether `ability` may be cast in the air: a gadget (DEC-474), or an ability with a step of its
   * own that moves its caster, a dash or a teleport (`AbilityEffect.isCasterMotion`, DEC-466).
   */
  private static canCastInAir({ definition, steps }: Ability): boolean {
    return (
      definition.slot === 'gadget' || steps.some(({ effect }) => effect.isCasterMotion === true)
    );
  }

  /**
   * The first reason a step of `ability` gives: its check of the caster
   * (`AbilityEffect.casterBlockedBy`), then, with an aim, its check of `aim`
   * (`AbilityEffect.aimBlockedBy`); `null` when no step refuses.
   */
  private static stepBlockedBy(
    ability: Ability,
    aim: Aim | null,
    actorId: EntityId,
    state: GameState,
  ): AbilityRejectReason | null {
    for (const { effect, spec } of ability.steps) {
      const reason =
        effect.casterBlockedBy?.(spec, actorId, state) ??
        (aim === null ? null : (effect.aimBlockedBy?.(spec, aim, actorId, state) ?? null));
      if (reason !== null) {
        return reason;
      }
    }
    return null;
  }

  /** The price of an ability already resolved (see `priceOf`). */
  private price(state: GameState, actorId: EntityId, ability: Ability): number {
    const multiplier =
      state.entities.get(actorId)?.findComponent(StatusEffects)?.multiplier('aetherCost') ?? 1;
    return ability.definition.aetherCost * multiplier;
  }
}
