import type { PlayableTeam, Team } from '../../teams/teams.types';
import type { MapObjectArt } from './mapObjects.types';
import type { Polygon, Rect, Vec2 } from '../../utils/geometry.types';

/**
 * The kinds of placed things a generated map contains. Each kind becomes one entity kind when
 * the match starts (`EntityFactory`), so the list is specific rather than generic.
 */
export type MapFeatureKind =
  | 'stronghold'
  | 'spawner-tower'
  | 'buff-tower'
  | 'wall-segment'
  | 'gate'
  | 'turret'
  | 'camp'
  | 'corner-camp'
  | 'capture-point'
  | 'cathedral'
  | 'obstacle';

/** The shape of a feature's minimap marker. */
export type MinimapGlyphShape = 'dot' | 'square' | 'diamond' | 'ring';

/** Which palette entry colours a minimap marker. `team` uses the owner's team colour. */
export type MinimapColourRole = 'team' | 'neutral' | 'objective' | 'terrain' | 'obstacle';

/** How a feature looks on the minimap. Sizes are in minimap pixels at a device pixel ratio of 1. */
export type MinimapGlyph = {
  readonly shape: MinimapGlyphShape;
  readonly size: number;
  readonly colourRole: MinimapColourRole;
};

/** A single placed thing on the map, such as a tower, a camp or the Cathedral. */
export type MapFeature = {
  readonly id: string;
  readonly kind: MapFeatureKind;
  readonly team: Team;
  /** Content id of the definition this feature spawns, e.g. `'spawner-tower'` or `'tree'`. */
  readonly definitionId: string;
  readonly position: Vec2;
  readonly minimapGlyph: MinimapGlyph;
  /** The lane this feature belongs to, for lane structures, gates and capture points. */
  readonly laneId?: string;
  /** The ground the feature covers, in world units, when its definition has a size. */
  readonly footprint?: Polygon;
  /** Generated boundary dimensions; palace presentation must use the actual enclosing layout. */
  readonly wallBoundary?: Pick<MapLayout['wallRing'], 'radius' | 'thickness'>;
};

/**
 * One team's throne on a generated map: where its Sovereign stands and the throne room it guards
 * (DEC-435, DEC-461). `thronesOf` (map/) finds it; `SovereignSpawner` (entities/) builds the King.
 */
export type Throne = {
  readonly team: PlayableTeam;
  readonly position: Vec2;
  readonly throneRoom: Rect;
};

/** The kinds of ground shapes that are not entities. Walls are features, not terrain. */
export type MapTerrainKind = 'out-of-bounds' | 'rift';

/**
 * A ground shape that is part of the map's layout. This only describes where it is;
 * `WorldMap` and collision decide what it blocks.
 */
export type MapTerrain = {
  readonly id: string;
  readonly kind: MapTerrainKind;
  readonly shape: Polygon;
};

/** A path that units follow from the Light gate to the Dark gate. Every segment is straight. */
export type MapLane = {
  readonly id: string;
  readonly index: number;
  readonly path: readonly Vec2[];
};

/** Everything needed to build and draw one generated map. Sizes are in world units. */
export type MapDefinition = {
  readonly id: string;
  readonly displayName: string;
  readonly width: number;
  readonly height: number;
  readonly seed: number;
  readonly lanes: readonly MapLane[];
  readonly terrain: readonly MapTerrain[];
  readonly features: readonly MapFeature[];
};

/** Content describing one kind of placed thing: how big it is and how it shows on the minimap. */
export type MapFeatureDefinition = {
  readonly id: string;
  readonly kind: MapFeatureKind;
  readonly minimapGlyph: MinimapGlyph;
  /** Radius of the round footprint in world units; 0 for features without one. */
  readonly footprintRadius: number;
  /** Whether the footprint blocks walking in the `WorldMap` grid. */
  readonly isBlocking: boolean;
  /**
   * Whether, when a blocking map object of the feature's id stands round it (a lane tower's fort),
   * its footprint is the fort's court: stamped as court ground (`WorldMap.stampCourt`), closed to
   * straight lines but routable for A\* and the lane flow fields through the doorways (DEC-217
   * (15); DEC-315 amends DEC-185 (A): the lane runs through the west and east doorways).
   */
  readonly isCourt?: true;
  /**
   * Name the HUD shows for this kind; `null` when no screen names it. Not copied into `MapFeature`.
   *
   * TODO(sam): when structure content exists, the stronghold, wall, tower and cathedral names move
   * to `StructureDefinition.displayName` (one per kind, 04 §5); this field then keeps only kinds
   * without a structure definition (capture-point).
   */
  readonly displayName: string | null;
};

/**
 * One bend of a lane on the Light half. `u` is the fraction of the way from the Stronghold to
 * the centre line; `v` is the fraction of the lane's final sideways offset reached there.
 * Lanes are straight segments between bends, so a one-bend profile is the MVP straight lane.
 */
export type LaneKnot = { readonly u: number; readonly v: number };

/** A camp definition and the minimum depth (0 at a lane, 1 midway between two lanes) it needs. */
export type CampWeightClass = { readonly minDepth: number; readonly definitionId: string };

/** An obstacle definition and its relative chance when obstacles are scattered. */
export type ObstacleChoice = { readonly definitionId: string; readonly weight: number };

/**
 * Layout tuning the generator reads besides the `MapConfig` counts. All lengths are in world
 * units and angles in degrees. Presets may override the lane and terrain parts.
 */
export type MapLayout = {
  /** Id and display name of a map generated without a preset. */
  readonly unnamedMap: { readonly id: string; readonly displayName: string };
  readonly strongholdInset: number;
  readonly laneEdgeMargin: number;
  readonly laneProfile: readonly LaneKnot[];
  readonly laneBands: {
    readonly spawner: readonly [number, number];
    readonly buff: readonly [number, number];
  };
  readonly wallRing: {
    /** Open, enemy-facing shield arc from cliff to cliff (DEC-158; no closed ring, DEC-159). */
    readonly frontArc: { readonly verticalScale: number; readonly curveStepDegrees: number };
    readonly radius: number;
    readonly thickness: number;
    /** The arc facing the enemy over which the gates are spread evenly (architecture 06 §3). */
    readonly exitArcDegrees: number;
    readonly gateArcDegrees: number;
    readonly maxSegmentArcDegrees: number;
    /** Narrowest walkable gap a gate may leave between its two turrets. */
    readonly minGateOpening: number;
    /** How far a lane runs straight out of its gate before it may bend. */
    readonly laneApron: number;
  };
  readonly camps: {
    readonly band: readonly [number, number];
    readonly weightClasses: readonly CampWeightClass[];
  };
  readonly cornerCamps: {
    readonly insetX: number;
    readonly insetY: number;
    readonly stepX: number;
  };
  readonly rift: { readonly halfWidth: number; readonly bridgeWidth: number };
  readonly defaultCornerSize: number;
  readonly obstacles: {
    readonly perTenThousandUnits: number;
    readonly laneClearance: number;
    readonly featureClearance: number;
    readonly choices: readonly ObstacleChoice[];
  };
  readonly footprintSides: number;
  readonly navCellSize: number;
  readonly definitionIds: {
    readonly stronghold: string;
    readonly spawnerTower: string;
    readonly buffTower: string;
    readonly wallSegment: string;
    readonly gate: string;
    readonly turret: string;
    readonly cornerCamp: string;
    readonly capturePoint: string;
    readonly cathedral: string;
    readonly bridgeSegment: string;
  };
};

/** The rift's half-width at a height. `y` is a fraction of the world height (0 top, 1 bottom). */
export type RiftWidthKnot = { readonly y: number; readonly halfWidth: number };

/**
 * An authored look for a map. It may shape the ground and bend the lanes, but it never places
 * a structure: towers, gates, camps and capture points always come from the generator, so a
 * preset honours every `MapConfig` count by construction. Positions are fractions of the world
 * size, so a preset scales with the world; layout lengths (Stronghold inset, wall ring, corner
 * camps) stay absolute, so very small worlds are rejected by validation.
 */
export type MapPreset = {
  readonly id: string;
  readonly displayName: string;
  /** Out-of-bounds polygons on the Light (west) half, in fractions of the world size. */
  readonly westOutOfBounds: readonly Polygon[];
  /**
   * The rift's width from top to bottom: `y` as a fraction of the world height, `halfWidth`
   * in world units (the rift does not get wider in a bigger world). The rift is centred on the
   * symmetry axis, so the map stays mirror-symmetric; a bridge gap is cut wherever a lane
   * crosses it.
   */
  readonly riftProfile: readonly RiftWidthKnot[];
  readonly laneProfile?: readonly LaneKnot[];
};

/** Which pass draws a decoration: `ground` under terrain and lanes, `detail` above features. */
export type MapDecorationLayer = 'ground' | 'detail';

/** Cosmetic roof cutaways never change collision or ownership. */
type MapDecorationVisibility = 'roof' | 'interior';

/** Authored artwork with explicit selection, reflection and physical-object metadata. */
export type MapDecoration = {
  readonly id: string;
  readonly shape: Polygon;
  readonly color: string;
  readonly layer: MapDecorationLayer;
  /** Main building that owns this piece, if any. */
  readonly buildingId?: string;
  /** Roof/interior visibility; omitted for permanent walls and ground. */
  readonly visibility?: MapDecorationVisibility;
  /** Floor or doorway included in the building's roof-toggle target. */
  readonly isFootprint?: true;
  /** Reflect this west-half piece as a complete polygon. */
  readonly isMirrored?: true;
  /** Optional authored identity for the reflected artwork. */
  readonly mirrorId?: string;
  /** Suppresses this feature's main-view placeholder. Gameplay rings and minimap markers remain. */
  readonly replacesFeature?: string;
  /** Presentation region polygon that supplies local atmospheric effects. */
  readonly ambientBiome?: BiomeKind;
  /** Cosmetic shimmer follows this authored lava surface, without changing its collider. */
  readonly sceneryAnimation?: 'lava-flow';
  readonly object?: MapObjectArt;
  /** A bridge deck cuts a walkable corridor through otherwise solid decorative terrain. */
  readonly isPassage?: true;
  /**
   * A doorway a Duel closes (SCRUM-450): `MapObjectBuilder` makes it a map object that blocks only
   * in a Duel whose rules close the Cathedral (`DUEL_RULES.arena.isCathedralClosed`).
   */
  readonly isDuelBarrier?: true;
  /** Authored lane surface replaces the main view's schematic screen-width lane line. */
  readonly isLaneSurface?: true;
};

/** A selectable same-world building, derived from its interior floor and door polygons. */
export type MapBuilding = {
  readonly id: string;
  readonly footprint: readonly Polygon[];
};

/** Presentation data kept separate from the generated simulation map contract. */
export type MapPresentation = {
  readonly scenery: readonly MapDecoration[];
  readonly buildings: readonly MapBuilding[];
};

/** Shared presentation biome vocabulary (DEC-238). */
export type BiomeKind = 'snow' | 'lava';
/** Shrine equipment themes, independent of gameplay weights (DEC-238). */
export type CampTheme = 'corner' | 'heavy' | 'medium' | 'light';
