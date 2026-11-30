import type { PlayableTeam } from '../../teams/teams.types';
import type { Polygon } from '../../utils/geometry.types';

/** Physical map-object categories; material marks and floors are not objects. */
export type MapObjectKind =
  | 'tree'
  | 'rock'
  | 'house'
  | 'wall'
  | 'furniture'
  | 'fort'
  | 'camp'
  | 'terrain'
  | 'stronghold'
  | 'cathedral'
  | 'spawner-tower'
  | 'buff-tower'
  | 'turret'
  | 'gate';

/**
 * Which piece of a lane tower's fort a wall object is: the 7 walls by side (the lane gates split
 * the west and east walls, the south gate splits the south wall) and the 4 corner towers.
 */
export type FortWallRole =
  | 'top'
  | 'left'
  | 'left-lower'
  | 'right'
  | 'right-lower'
  | 'bottom-left'
  | 'bottom-right'
  | 'corner-tower';

/**
 * What an object's footprint does to a shot (HC-Q89, DEC-345). A map builder sets them; an object
 * without them stops a shot. A unit or a dash collides with the footprint whatever they say.
 */
type MapObjectFlags = {
  /**
   * A shot flies over the footprint: it is no wall to a shot. A unit or a dash still stops. On an
   * object with health (a camp fire), a shot aimed at the object still lands on it
   * (`MapObjectBody.shotsCross`, `AreaHitQuery.shotPolygonsOf`, HC-Q105, Q104-9).
   */
  readonly canShotsCross?: true;
  /**
   * A shot that flies over the footprint, outside its passages, catches fire (if its definition
   * lets it). A passage (a bridge deck) does not light a shot.
   */
  readonly canLightShots?: true;
};

/**
 * What a map builder says about an object besides its art: what it does to a shot
 * (`MapObjectFlags`), the structure it is part of the body of (`MapObject.partOf`) and which piece
 * of a fort it is (`MapObject.fortWall`).
 */
export type MapObjectTraits = MapObjectFlags & {
  /**
   * The id of the feature whose structure this object is part of the body of: a wall of a lane
   * tower's fort, or the Stronghold's outer walls and its throne (DEC-386 (1)). It blocks
   * (`MapObject.isBlocking`) and has no health of its own while the structure stands: a hit on it
   * is a hit on the structure (one pool, DEC-185 B), and reach to it is reach to the structure. Its
   * polygons are solid polygons of the structure's `Footprint` (`structureBodyParts`). When the
   * structure falls, the piece that took the killing hit falls with it and each other piece stands
   * alone as a ruin with health of its own (DEC-217 (12), DEC-219 (a), DEC-408; `StructureRuins`).
   */
  readonly partOf?: string;
  /**
   * Which piece of its tower's fort a wall that is `partOf` the tower is; read by `fortWallBands`
   * and `courtBoxOf`.
   */
  readonly fortWall?: FortWallRole;
};

/** Authored ownership: all art of one object changes together when that object is destroyed. */
export type MapObjectArt = MapObjectTraits & {
  readonly id: string;
  readonly kind: MapObjectKind;
  readonly isFootprint: boolean;
};

/** Exact world geometry shared by collision, targeting and destruction presentation. */
export type MapObject = MapObjectTraits & {
  readonly id: string;
  readonly kind: MapObjectKind;
  readonly footprints: readonly Polygon[];
  readonly isBlocking: boolean;
  readonly buildingId?: string;
  readonly isInterior?: true;
  readonly passages?: readonly Polygon[];
  /**
   * The side that built it: its Stronghold and everything of that palace, its gates, wall
   * segments, turrets and lane towers. Only the other side may break it (DEC-121 (a)). Absent on
   * scenery (trees, rocks, houses, camps, forts), which anyone may break.
   */
  readonly team?: PlayableTeam;
  /**
   * A doorway that blocks only in a Duel whose rules close the Cathedral (SCRUM-450): `isBlocking`
   * is `false` here, and `Simulation` makes it blocking for such a Duel.
   */
  readonly isDuelBarrier?: true;
  /**
   * Takes no damage (`BreakabilityStep`): set only by `duelMapObjects` on the Cathedral's walls in a
   * Duel (DEC-348). Absent everywhere else, where the kind's health decides.
   */
  readonly isUnbreakable?: true;
};

/**
 * What is left of a map object (DEC-389, HC-B38 (3)). `standing`: it is whole. `ruin`: a
 * structure's body whose structure is gone (a lane tower's fort, a wall turret's pylon); it still
 * stands and blocks, and it draws as ruins (DEC-341, HC-Q91); a pylon keeps its own health
 * (DEC-388). `destroyed`: its own health ran out; it blocks no more and draws as rubble.
 */
export type MapObjectCondition = 'standing' | 'ruin' | 'destroyed';

/** Mutable object state projected from the simulation; geometry stays in the map definition. */
export type MapObjectSnapshot = {
  readonly id: string;
  readonly entityId: string | null;
  readonly health: { readonly current: number; readonly max: number } | null;
  readonly condition: MapObjectCondition;
  /**
   * The health of the structure mounted on it, while that stands (a wall turret on its pylon,
   * DEC-388). `health` is then the object's own.
   */
  readonly mountedHealth?: { readonly current: number; readonly max: number };
};
