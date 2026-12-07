import type {
  AbilityRejectReason,
  AbilitySlot,
} from '../content/abilities/AbilityDefinition.types';
import type { LevelProgress } from '../components/Progression.types';
import type { MatchPhase } from '../config/matchPhases';
import type { PlayableTeam, Team } from '../teams/teams.types';
import type { EntityId } from './EntityStore.types';
import type { TeamState } from './GameState.types';
import type { Horde } from './Horde.types';
import type { DuelScore, ScheduledMark } from './MatchState.types';
import type { MapObjectSnapshot } from '../content/maps/mapObjects.types';
import type { Polygon, Rect } from '../utils/geometry.types';

/**
 * One entity as the client sees it. A field is `null` when the entity has no component behind it
 * (no `Transform`, `Jump`, `Health`, `Progression`, `Aether`, `TeamMembership`, `ZoneArea`,
 * `Capturable`, `StatusEffects`, `ProjectileFlight`, `Aura` or `CathedralGemState`), never a
 * made-up default.
 */
export type EntitySnapshot = {
  readonly mapObjectId?: string;
  /**
   * An entity built from a map feature (a structure or a capture zone): the feature's id
   * (`MapFeatureLink`), so a HUD tile or capture point binds to its entity by identity, never by
   * position. Absent for an entity built from no feature. One feature may back several entities
   * (the Cathedral's zone and its gem structure, DEC-233), so a consumer selects by this id
   * and by the group it reads (`FeatureKeyedGroup`).
   */
  readonly mapFeatureId?: string;
  /**
   * `true` while a status makes the entity `hidden` (Veil, DEC-266): an enemy's screen does not
   * draw it and a click does not pick it; its own side draws it faded. Absent otherwise (set only
   * when `true`, so no other snapshot changes).
   */
  readonly isHidden?: boolean;
  /**
   * A Legend's sub-class (spec) id from its roster slot (`RosterSlot.specId`), so the client draws
   * its sprite sheet (DEC-378 (2)). Left out for every other entity and for a Legend whose slot
   * names none.
   */
  readonly specId?: string;
  /**
   * A big boss's body outline in world units (`CombatHitbox`, DEC-381): a click inside it selects
   * the unit. Left out for every unit that is only its disc.
   */
  readonly combatHitbox?: Polygon;
  readonly id: EntityId;
  readonly kind: string;
  readonly family: string;
  readonly definitionId: string;
  readonly team: Team | null;
  /** `facing` is a unit vector (DEC-192); the client interpolates it like the position. */
  readonly transform: {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly facing: { readonly x: number; readonly y: number };
  } | null;
  /**
   * The drawn height above the ground in metres, from any lift (today only a Legend's `Jump`,
   * DEC-390; named for what the view draws, DEC-420): above 0 only in the air; `null` for every
   * entity that nothing can lift.
   */
  readonly elevation: { readonly height: number } | null;
  readonly health: { readonly current: number; readonly max: number } | null;
  /** A Legend's level and XP (`Progression`, DEC-224); `null` for every entity that does not level. */
  readonly progression: ProgressionSnapshot | null;
  /** A Legend's aether pool (`Aether`, DEC-230); `null` for every entity without one. */
  readonly aether: { readonly current: number; readonly max: number } | null;
  /** The ground a zone covers (`ZoneArea`), as polygons in world units; `null` for non-zones. */
  readonly area: readonly Polygon[] | null;
  /**
   * The solid outline of a body placed during the match (an obstacle's `Footprint`: a Shield
   * Wall), as polygons in world units, so the client can draw it. Absent for every other entity:
   * a structure and a map object are drawn from the map.
   */
  readonly outline?: readonly Polygon[];
  /** A capture point's state (`Capturable`, architecture 07 §7); `null` for every other entity. */
  readonly capture: CaptureSnapshot | null;
  /**
   * The statuses active on the entity (`StatusEffects`), oldest first; `null` for an entity that
   * takes none (a structure). The client draws Fury's wind-up from it (DEC-283).
   */
  readonly statuses: readonly StatusSnapshot[] | null;
  /**
   * A shot in the air (`ProjectileFlight`, DEC-306): how fast it flies and how far through its
   * ending it is, so the client can draw an arrow falling or a bolt fizzling; `null` for every
   * other entity.
   */
  readonly projectile: ProjectileSnapshot | null;
  /**
   * The entity's aura (`Aura`, DEC-315 (4)) in world units: its `radius`, measured beyond the
   * outline box (DEC-323 (3)), and that `box` (`outlineBoxOf`: the `Footprint` box, or a box of no
   * size at the centre). `null` for every entity without an aura, or without a box to measure
   * from. The client draws the field from it, so no radius lives in the client.
   */
  readonly aura: { readonly radius: number; readonly box: Rect } | null;
  /** The Cathedral gem's state (`CathedralGemState`, DEC-291, DEC-292); `null` for the rest. */
  readonly gem: GemSnapshot | null;
  /**
   * The unit's latest melee sweep (`Combat.lastSwing`, DEC-304), so the client can draw a fading
   * wedge for a few frames; `null` when it has made none. Display only.
   */
  readonly swing: SwingSnapshot | null;
};

/** A melee sweep as the client sees it. */
export type SwingSnapshot = {
  /** The tick the swing was made. */
  readonly atTick: number;
  /** Unit vector the wedge points along. */
  readonly direction: { readonly x: number; readonly y: number };
  /** How far the wedge reaches from the attacker's centre, metres. */
  readonly radius: number;
  /** The wedge's angle in degrees. */
  readonly arcDegrees: number;
};

/** A projectile's flight as the client sees it. */
export type ProjectileSnapshot = {
  /**
   * How far it has flown, as a share of its `range`: 0 at its origin, 1 at its end (an ended
   * shot). The client draws an arrow's arc along it (DEC-322 (2)).
   */
  readonly flownShare: number;
  /**
   * Whether it is an arc shot (`ProjectileFlight.isArc`, DEC-342): the client draws it coming from
   * above, with a shadow on its mark.
   */
  readonly isArc: boolean;
  /**
   * Metres from its origin to where it stops: the definition's range, or the distance to its aim
   * point for an arc shot (`ProjectileFlight.range`). The arc's height scales with it.
   */
  readonly range: number;
  /**
   * The radius in metres of the blast where it lands (`ProjectileLaunch.splash`, DEC-342); `null`
   * for a shot with no blast. The client draws its burst this wide.
   */
  readonly blastRadius: number | null;
  /** How far through its ending it is, 0 to 1 (`ProjectileFlight.endingShare`); `null` while it flies. */
  readonly ending: number | null;
  /**
   * Whether the shot is lit: it flew over a shape flagged `canLightShots` (a lava river, a camp
   * fire) and burns what it lands on (`ProjectileFlight.isLit`, HC-Q89, DEC-345). The client draws
   * it in a fire colour.
   */
  readonly isLit: boolean;
};

/** One active status as the client sees it: its id and how far through its time it is. */
export type StatusSnapshot = {
  readonly id: string;
  /** Ticks since it was first applied (a reapplication keeps counting). */
  readonly ticksActive: number;
  /** Ticks until it ends; `null` for a status that lasts until removed. */
  readonly ticksLeft: number | null;
};

/** The Cathedral gem as the client sees it: whose colour it shows, and its glow. */
export type GemSnapshot = {
  /** Who holds the Cathedral (DEC-291: the gem shows that team's colour). */
  readonly holder: Team;
  /** Ticks the glow still lasts; 0 when it is dark. */
  readonly glowTicksLeft: number;
  /** Hits since the glow last went dark: more hits glow brighter and wider (DEC-292). */
  readonly glowHits: number;
  /** Ticks since the last hit (0 on the tick it was struck), or `null` before the first. */
  readonly ticksSinceHit: number | null;
};

/**
 * A group a consumer may read by `EntitySnapshot.mapFeatureId`: at most one entity of a feature
 * carries it, which core checks (`map-feature-groups-unique`), so the lookup finds one value and
 * never hides another (DEC-233, DEC-255, DEC-256).
 */
export type FeatureKeyedGroup = keyof Pick<EntitySnapshot, 'health' | 'capture'>;

/** A Legend's level and XP as the client sees it (architecture 03 §5, the HUD's XP ring). */
type ProgressionSnapshot = LevelProgress & {
  /** From 1 to the curve's cap. */
  readonly level: number;
};

/** One zone's capture state as the client sees it. */
export type CaptureSnapshot = {
  readonly owner: Team;
  /** -1 (fully Dark) to +1 (fully Light); 0 is neutral. */
  readonly progress: number;
  /** Checkpoints the current capture has passed, from 0 to `checkpoints`. */
  readonly checkpoint: number;
  /** How many checkpoints a full capture passes (`GameConfig.match.capturePoints`). */
  readonly checkpoints: number;
  /** The mini-boss that blocks capture, or `null`. */
  readonly lockedBy: EntityId | null;
  /**
   * Each side's summed unit weight inside the zone this tick (DEC-145 (c)); a side's share of the
   * total is its density.
   */
  readonly presence: Readonly<Record<Team, number>>;
};

/**
 * One ability bar slot as the HUD shows it (architecture 05 §15 `AbilitySlotSnapshot`). An empty
 * slot has `abilityId: null`, both cooldown fields and the cost at 0 and `blockedBy: 'empty-slot'`.
 */
export type AbilitySlotSnapshot = {
  readonly slot: AbilitySlot;
  readonly abilityId: string | null;
  /** Ticks until the cooldown ends; 0 when it is over. */
  readonly cooldownRemainingTicks: number;
  /** The ability's full cooldown in ticks. */
  readonly cooldownTicks: number;
  /** The aether the cast costs now, after status modifiers. */
  readonly aetherCost: number;
  /** The ultimate's meter 0..1 on the ultimate slot; `null` on every other slot. */
  readonly charge: number | null;
  /** Whether a cast would be accepted now. */
  readonly isReady: boolean;
  /** Why it would be refused; `null` exactly when `isReady`. */
  readonly blockedBy: AbilityRejectReason | null;
};

/** What only the human player's Legend needs (architecture 05 §15, DEC-232). */
export type PlayerSnapshot = {
  readonly entityId: EntityId;
  /** In bar order: every slot, empty ones included. */
  readonly slots: readonly AbilitySlotSnapshot[];
};

/** Where the match is in its timeline, for the HUD's phase and countdowns (plan §4.2). */
export type MatchSnapshot = {
  readonly phase: MatchPhase;
  readonly phaseEnteredTick: number;
  /** The unfired timeline entries in tick order; empty after the last one. */
  readonly upcoming: readonly ScheduledMark[];
  /**
   * The tick the pre-match countdown ends (`MatchState.countdownEndTick`, from config), also once
   * its `countdown-over` mark has left `upcoming`: the HUD counts the countdown down to it and the
   * match time up from it (DEC-278).
   */
  readonly countdownEndTick: number;
  /** The human's Legend; `null` in sim mode, or when the human slot names no Legend definition. */
  readonly humanLegendId: EntityId | null;
  /** The Duel's score and kill target (ADR 0016); present only in a Duel. */
  readonly duel?: DuelScore;
};

/** A lane horde as the client sees it (architecture 18 §4): the store's plain fields, copied. */
export type HordeSnapshot = Horde;

/** One playable team's match counters as the client sees them (architecture 18 §3.4). */
type TeamSnapshot = TeamState;

/**
 * The state of a match after one tick, as plain data: objects, arrays, numbers, strings and
 * `null` only, so it survives `structuredClone` and `postMessage` unchanged (D8). The client keeps
 * the previous and the current snapshot and interpolates between them (architecture 03 §5).
 */
export type Snapshot = {
  readonly mapObjects?: readonly MapObjectSnapshot[];
  readonly tick: number;
  readonly match: MatchSnapshot;
  /** The human Legend's player-only data; `null` in sim mode or when it has no ability bar. */
  readonly player: PlayerSnapshot | null;
  /** In the store's insertion order. */
  readonly entities: readonly EntitySnapshot[];
  /** In creation order. */
  readonly hordes: readonly HordeSnapshot[];
  readonly teams: Readonly<Record<PlayableTeam, TeamSnapshot>>;
};
