import type { AbilitySlot } from '../content/abilities/AbilityDefinition.types';
import type { EntityId } from '../state/EntityStore.types';
import type { Team } from '../teams/teams.types';
import type { Vec2 } from '../utils/geometry.types';
import type { EffectStep } from './AbilityEffect.types';
import type { ComposableAbility } from './AbilityRegistry.types';

/**
 * A basic attack's hit as `HitEffects` casts its on-hit steps: by the attacker at its level and
 * for its team, at the struck body, placed from the attacker's centre (or, for a shot whose owner
 * is gone, from where the shot was fired) to the body's.
 */
export type LandedHit = {
  readonly casterId: EntityId;
  readonly casterLevel: number;
  readonly casterTeam: Team | undefined;
  readonly targetId: EntityId;
  readonly from: Vec2;
  readonly to: Vec2;
};

/**
 * The on-hit steps `HitEffects.runCast` runs as one cast: who they are credited to and under
 * which id, the slot, the steps and how they grow with the caster's level.
 */
export type OnHitCast = {
  readonly casterId: EntityId;
  /**
   * The id the steps' damage is credited under: the status's or the weapon's (a basic attack) or
   * the ability's (a shot).
   */
  readonly sourceId: string;
  readonly slot: AbilitySlot;
  readonly steps: readonly EffectStep[];
  /** Per-level growth of a step field; `{}` for a basic attack's steps. */
  readonly scaling: ComposableAbility['scaling'];
  readonly casterLevel: number;
};
