import type { ControllerId } from '../ai/ai.types';
import type { AbilityEffectSpec, AuthoredEffectSpec } from '../abilities/AbilityDefinition.types';
import type { EntityDefinitionBase } from '../EntityDefinition.types';
import type { Polygon } from '../../utils/geometry.types';

/**
 * How a unit moves. All values must be positive. Content files author speeds per second (the game
 * doc's "N m/s"); `loadDefaultContent` converts them to per tick once, so systems only see ticks
 * (architecture 03 §10, 10 §2).
 */
export type MovementProfile = {
  /** Top speed: metres per second in content files, metres per tick once loaded. */
  readonly maxSpeed: number;
  /** Speed gained while accelerating: m/s² in content files, metres per tick² once loaded. */
  readonly acceleration: number;
  /** How hard the unit is to push (knockback, Sentinel sprint-through). */
  readonly mass: number;
  /**
   * Momentum (the Sentinel's Wrecking Run, DEC-307): turns slide and lose speed. Without it the
   * unit turns at once and keeps its speed.
   */
  readonly momentum?: MomentumProfile;
};

/**
 * A unit with momentum gains speed at `acceleration` up to `walkSpeed`, then slowly up to
 * `maxSpeed` over `rampDuration` while it keeps moving forward. Only `grip` takes away the part of
 * its velocity that does not point where it is heading, so a turn slides and loses speed and a
 * unit that stops steering coasts to a stop (architecture 10 §2). All values must be positive.
 */
export type MomentumProfile = {
  /** Speed reached fast, below `maxSpeed`: metres per second in content, metres per tick loaded. */
  readonly walkSpeed: number;
  /** Time from `walkSpeed` to `maxSpeed` moving straight: seconds in content, ticks loaded. */
  readonly rampDuration: number;
  /** How fast sideways and backward motion slides off: m/s² in content, metres per tick² loaded. */
  readonly grip: number;
};

/**
 * How a unit steers: one `MovementStrategy` per id in `entities/strategies/defaultStrategyRegistry.ts`
 * (architecture 04 §4).
 */
export type MovementStrategyId = 'lane-follow' | 'leashed-chase';

/** How an attack is carried out; one `AttackStrategy` per id in `entities/strategies/defaultStrategyRegistry.ts`. */
export type AttackStrategyId = 'melee' | 'melee-sweep' | 'ranged-projectile';

/**
 * How a ranged shot loses damage with distance travelled (05 §10): full damage up to `fullTo`
 * metres, then a straight fall to `floor` (a fraction of the damage) at `floorAt` metres, and
 * `floor` beyond. `fullTo` must be positive and below `floorAt`; `floor` in (0, 1].
 */
export type ProjectileFalloff = {
  readonly fullTo: number;
  readonly floorAt: number;
  readonly floor: number;
};

/**
 * A shot's blast (DEC-342): where it lands it damages every enemy unit whose circle meets a circle
 * of `radius` metres. `radius` must be positive; `edgeMultiplier` in [0, 1].
 */
export type ProjectileSplash = {
  /** Blast radius in metres. */
  readonly radius: number;
  /** Share of the damage a unit at the blast's edge takes; the share rises straight to 1 at the centre. */
  readonly edgeMultiplier: number;
};

/**
 * What a ranged attack fires: a projectile definition id, its damage fall-off (`null`: none) and,
 * for a shot that bursts where it lands, its blast. Absent `splash`: the shot hits one body.
 */
export type ProjectileLaunch = {
  readonly projectileId: string;
  readonly falloff: ProjectileFalloff | null;
  readonly splash?: ProjectileSplash;
};

/**
 * The fields every basic attack has. All numbers must be positive. `Step` is the type of its
 * `onHit` steps: `AuthoredEffectSpec` as authored (`AuthoredUnitAttack`), `AbilityEffectSpec` once
 * loaded (the default), as a status's `onHit` steps are.
 */
type AttackBase<Step> = {
  /** Damage per hit, before damage steps. */
  readonly damage: number;
  /** Reach in metres, measured edge to edge between the two footprints. */
  readonly reach: number;
  /** Time between hits: seconds in content files, ticks once loaded. */
  readonly interval: number;
  /**
   * Effect steps run on each body the attack strikes, after its damage and before the attacker's
   * statuses' `onHit` steps (05 §10 `WeaponAttack.onHit`; a turret bolt's concussion): times in
   * seconds as authored, in ticks once loaded (`loadWeapons`, `loadTurrets`, DEC-241). Absent =
   * none.
   */
  readonly onHit?: readonly Step[];
};

/** A hit that lands in the tick it is made. */
export type MeleeAttack<Step = AbilityEffectSpec> = AttackBase<Step> & {
  readonly strategy: 'melee';
};

/**
 * A weapon swing (DEC-184): hits every body the area in front of the attacker reaches, not one
 * target. `reach` is the swing's radius from the body edge; `arcDegrees` is the angle of the
 * wedge, authored in degrees (the owner's unit) and in (0, 180] (DEC-304).
 */
export type SweepAttack<Step = AbilityEffectSpec> = AttackBase<Step> & {
  readonly strategy: 'melee-sweep';
  readonly arcDegrees: number;
};

/**
 * A shot: spawns a projectile that lands later (05 §10). `reach` is the distance it is fired from.
 */
export type RangedAttack<Step = AbilityEffectSpec> = AttackBase<Step> & {
  readonly strategy: 'ranged-projectile';
  readonly projectile: ProjectileLaunch;
};

/**
 * Which of a unit's attacks an `attack-target` or `attack-aim` command uses: `'basic'` (the
 * default, the first attack of its weapon) or `'melee'` (its melee attack, DEC-308). Architecture
 * 05 §10 plans a later `'heavy'`.
 */
export type AttackMode = 'basic' | 'melee';

/**
 * A unit's basic attack (architecture 05 §10, `WeaponAttack`). A mob's attack lives on its
 * definition; a Legend has none and attacks with its weapon (`Legend`).
 */
export type UnitAttack<Step = AbilityEffectSpec> =
  MeleeAttack<Step> | SweepAttack<Step> | RangedAttack<Step>;

/**
 * A basic attack as authored: its `onHit` steps' times in seconds. `loadWeapons` and `loadTurrets`
 * load it into a `UnitAttack`.
 */
export type AuthoredUnitAttack = UnitAttack<AuthoredEffectSpec>;

/**
 * A unit's attacks by mode, resolved once at spawn (`attacksByMode`). Every unit has a basic
 * attack.
 */
export type UnitAttacks = Readonly<Partial<Record<AttackMode, UnitAttack>>> & {
  readonly basic: UnitAttack;
};

/**
 * A big boss's body shape (DEC-381), in local world units for the art's left-facing pose
 * (`CombatHitbox` mirrors it when the unit faces right).
 */
export type BodyShape = {
  /** The body outline: clicks, attack reach and hits count on it instead of the collider circle. */
  readonly outline: Polygon;
  /** The head inside the outline: a shot whose flight line crosses it gets the head-shot bonus. */
  readonly head?: Polygon;
};

/** What every unit definition (Legend or mob) has. Shared, immutable and keyed by `id`. */
export type UnitDefinition = EntityDefinitionBase & {
  /** Full base health. */
  readonly baseHealth: number;
  /** Collider circle radius in world units. */
  readonly footprintRadius: number;
  /**
   * The body shape of a big boss (DEC-381); `CombatHitbox` holds it. Leave it out for a unit that
   * is only its circle (DEC-183).
   */
  readonly bodyShape?: BodyShape;
  /** Sight radius in world units. */
  readonly visionRadius: number;
  /** Top speed, acceleration and mass; `movementStrategy` says how the unit steers. */
  readonly movementProfile: MovementProfile;
  /** The strategy that steers this unit each tick; none for a unit nothing steers. */
  readonly movementStrategy?: MovementStrategyId;
  /**
   * The basic attack; a unit without one cannot attack (a training dummy). Its `onHit` is typed
   * `never[]`: a mob's attack has no `onHit` until the loader converts its times to ticks
   * (DEC-241), so authoring one is a type error.
   */
  readonly attack?: UnitAttack<never>;
  /** The controller that drives this unit (architecture 11 §2); none for the player. */
  readonly controller?: ControllerId;
  /** The AI profile its controller reads (`content/ai/profiles/`); the controller id by default. */
  readonly aiProfile?: string;
  /**
   * The statuses this unit never gets, from any source (the Sentinel's Fear, DEC-207: "content on
   * the class, not a check in code"); absent = none. `KnownStatusRefsRule` checks the ids.
   */
  readonly statusImmunities?: readonly string[];
};
