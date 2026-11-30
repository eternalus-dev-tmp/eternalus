import { Combat } from '../components/Combat';
import { Progression } from '../components/Progression';
import type { StatusEffectRuntime } from '../components/StatusEffectRuntime';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import type { AbilityEffectSpec } from '../content/abilities/AbilityDefinition.types';
import type { UnitAttack } from '../content/units/units.types';
import type { AreaAttacker } from '../state/AreaHitQuery.types';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { Shooter } from '../state/HitRunner.types';
import type { AbilityRegistry } from './AbilityRegistry';
import { CastInstance } from './CastInstance';
import type { StepServices } from './CastInstance.types';
import type { LandedHit, OnHitCast } from './HitEffects.types';
import type { ShapePlacement } from './shapes/AreaShape.types';
import type { TargetQuery } from './TargetQuery';

/**
 * Runs the on-hit steps each time a basic attack lands (architecture 05 §8, §10): the attack's own
 * `onHit` (05 §10 `WeaponAttack.onHit`; a heavy bolt's concussion), then the `onHit` of each of the
 * attacker's statuses (Fury's knock-back). Each list runs as one cast through the registry's
 * strategies, as an ability's steps do (`CastInstance`): credited to the attacker, from the
 * `default-action` slot (the basic attack), aimed at the struck body and placed from the attacker
 * to it, which the `hit` shape reads. The attack's cast is named after the attacker's weapon, or
 * its definition when it has none (a turret), as the attack's damage source is
 * (`weaponSourceOf`); a status's after the status. The attack strategy calls it where the hit
 * lands (`MeleeAttackStrategy` in the tick, `WeaponImpact` when a shot lands). A shot whose owner
 * left the store before it landed still runs its attack's steps, cast from the owner as it fired
 * (`Shooter`); the statuses' steps need the live owner, so they do not run. `runSteps` runs any
 * list of steps for a landed hit the same way, without the statuses': a lit arrow's burn.
 * `runCast` runs a list of steps with its own credit, slot, scaling and level: a shot's `onHit`
 * steps when it lands (`AbilityImpact`; Hamstring).
 */
export class HitEffects {
  /** What `afterHit` reads for an attacker with no `StatusEffects`. */
  private static readonly NO_STATUSES: readonly StatusEffectRuntime[] = [];

  /** What `afterHit` reads for an attack with no `onHit` steps. */
  private static readonly NO_STEPS: readonly AbilityEffectSpec[] = [];

  /**
   * @param registry - Where effect and shape strategies are found (the `AbilityRegistry`).
   * @param services - The match's one damage pipeline and status applier, and the ports that put
   *   a step's shot and body into the match.
   * @param targets - The match's one target query, for the steps' targets.
   */
  public constructor(
    private readonly registry: Pick<AbilityRegistry, 'effectFor' | 'shapeFor'>,
    private readonly services: StepServices,
    private readonly targets: Pick<TargetQuery, 'find'>,
  ) {}

  /**
   * Runs the `onHit` steps of `attack`, then those of every status on `attackerId`, oldest status
   * first, for the basic attack that just struck `targetId`. Nothing runs, and nothing is
   * allocated (NFR-023), when neither the attack nor any status has `onHit` steps; nothing runs
   * when the struck body is gone or has no position, or the attacker has no position, or the
   * attacker is gone and no `shooter` is given.
   *
   * @param attack - The attack that struck; absent runs only the statuses' steps.
   * @param shooter - A shot's owner as it fired: the attack's steps run from it when the attacker
   *   is gone. Ignored while the attacker is in the store.
   */
  public afterHit(
    state: GameState,
    attackerId: EntityId,
    targetId: EntityId,
    attack?: UnitAttack,
    shooter?: Shooter,
  ): void {
    const active =
      state.entities.get(attackerId)?.findComponent(StatusEffects)?.active ??
      HitEffects.NO_STATUSES;
    const steps = attack?.onHit ?? HitEffects.NO_STEPS;
    if (steps.length === 0 && !HitEffects.hasOnHit(active)) {
      return;
    }
    const landed = HitEffects.landing(state, attackerId, targetId, shooter);
    if (landed === undefined) {
      return;
    }
    const { hit, caster } = landed;
    if (steps.length > 0) {
      this.run(state, hit, caster.source.definitionId, steps);
    }
    // Only the statuses active at the hit (none once the attacker is gone): a step may add one to
    // the attacker (a buff on hit).
    for (let index = 0, count = active.length; index < count; index += 1) {
      const definition = active[index]?.definition;
      if (definition?.onHit !== undefined) {
        this.run(state, hit, definition.id, definition.onHit);
      }
    }
  }

  /**
   * Runs `steps` as one cast named `id` for a hit that landed: the steps of a lit shot's
   * `litOnHit` (HC-Q89, DEC-345). The attacker's statuses' steps do not run. Nothing runs for no
   * steps, or when the struck body is gone or has no position, or the attacker has no position, or
   * the attacker is gone and no `shooter` is given.
   *
   * @param id - The cast's name: the weapon that fired the shot (its `payload.source.definitionId`).
   * @param shooter - A shot's owner as it fired: the steps run from it when the attacker is gone.
   *   Ignored while the attacker is in the store.
   */
  public runSteps(
    state: GameState,
    attackerId: EntityId,
    targetId: EntityId,
    id: string,
    steps: readonly AbilityEffectSpec[],
    shooter?: Shooter,
  ): void {
    const landed = HitEffects.landing(state, attackerId, targetId, shooter);
    if (landed !== undefined) {
      this.run(state, landed.hit, id, steps);
    }
  }

  /**
   * Runs `cast`'s steps as one cast through the registry's strategies (`CastInstance`), at once
   * (an on-hit step never waits: it runs where the hit lands), placed at `placement` (from the
   * attacker or the shot's contact point to the struck body) and aimed at `targetId` there, the
   * one body the `hit` shape holds. `AbilityImpact` runs a shot's `onHit` steps through it.
   *
   * @param caster - The caster's team and position for the steps' areas (`CastFacts.caster`);
   *   absent, the store's.
   */
  public runCast(
    state: GameState,
    cast: OnHitCast,
    placement: ShapePlacement,
    targetId: EntityId,
    caster?: AreaAttacker,
  ): void {
    // ponytail: steps bound and one CastInstance per hit, fine at a few hits a second; cache the
    // bound steps per status or attack if on-hit steps become common.
    new CastInstance(
      {
        casterId: cast.casterId,
        ...(caster === undefined ? {} : { caster }),
        ability: {
          id: cast.sourceId,
          steps: cast.steps.map((spec) => ({
            effect: this.registry.effectFor(spec.kind),
            spec,
            delayTicks: 0, // an on-hit step never waits: it runs where the hit lands
          })),
          definition: { scaling: cast.scaling },
        },
        slot: cast.slot,
        aim: { point: placement.to, targetId },
        origin: placement.from,
        casterLevel: cast.casterLevel,
        tick: state.tick,
        // A basic attack's hit: the ability stats do not apply (DEC-337).
        // ponytail: a shot's `onHit` steps get 1 too: the payload does not carry the cast's
        // `abilityPotency` and `abilityDuration`, and no Legend with them throws a shot (Hamstring
        // is a Warrior's). Upgrade: carry both in the payload's `ability` impact, as `casterLevel`.
        potency: 1,
        stretch: 1,
      },
      { ...this.services, state, effects: this.registry, targets: this.targets },
    ).run({ from: placement.from, to: placement.to, targetId });
  }

  /**
   * The hit of `attackerId` on `targetId` as the steps cast it, and its caster: the attacker as it
   * is now, or `shooter` when the attacker is gone. `undefined` when the struck body is gone or has
   * no position, or the attacker has no position, or the attacker is gone and no `shooter` is
   * given. The one look-up of `afterHit` and `runSteps`.
   */
  private static landing(
    state: GameState,
    attackerId: EntityId,
    targetId: EntityId,
    shooter: Shooter | undefined,
  ): { readonly hit: LandedHit; readonly caster: Shooter } | undefined {
    const struck = state.entities.get(targetId)?.findComponent(Transform)?.position;
    const caster =
      state.entities.get(attackerId) === undefined
        ? shooter
        : HitEffects.liveShooter(state, attackerId);
    if (struck === undefined || caster === undefined) {
      return undefined;
    }
    const hit: LandedHit = {
      casterId: attackerId,
      casterLevel: caster.ownerLevel,
      casterTeam: caster.team,
      targetId,
      from: { x: caster.origin.x, y: caster.origin.y },
      to: { x: struck.x, y: struck.y },
    };
    return { hit, caster };
  }

  /** Runs `steps` as one cast named `id`, by the attacker of `hit`, at the struck body. */
  private run(
    state: GameState,
    { casterId, casterLevel, casterTeam, targetId, from, to }: LandedHit,
    id: string,
    steps: readonly AbilityEffectSpec[],
  ): void {
    this.runCast(
      state,
      { casterId, sourceId: id, slot: 'default-action', steps, scaling: {}, casterLevel },
      { from, to },
      targetId,
      { team: casterTeam, position: from },
    );
  }

  /**
   * The attacker in the store as the shooter of its own hit, as it is now: its cast named after its
   * weapon, or its definition (`weaponSourceOf`). `undefined` when it has no position.
   */
  private static liveShooter(state: GameState, attackerId: EntityId): Shooter | undefined {
    const attacker = state.entities.get(attackerId);
    const origin = attacker?.findComponent(Transform)?.position;
    if (attacker === undefined || origin === undefined) {
      return undefined;
    }
    return {
      team: state.entities.teamOf(attackerId),
      ownerLevel: attacker.findComponent(Progression)?.level ?? 1,
      origin,
      source: { definitionId: attacker.findComponent(Combat)?.weaponId ?? attacker.definitionId },
    };
  }

  /** Whether any of `active` has `onHit` steps; a loop, so a hit with none allocates nothing. */
  private static hasOnHit(active: readonly StatusEffectRuntime[]): boolean {
    for (let index = 0, count = active.length; index < count; index += 1) {
      if (active[index]?.definition.onHit !== undefined) {
        return true;
      }
    }
    return false;
  }
}
