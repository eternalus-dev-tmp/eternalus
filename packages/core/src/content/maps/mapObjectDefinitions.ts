import type { ObstacleDefinition } from '../obstacles/obstacles.types';
import type { MapObjectKind } from './mapObjects.types';

/**
 * Health of each map-object kind; `null` is indestructible. Scenery HP is the owner ruling
 * DEC-121 (b): "100HP for this sprint. will be tuned in the future." Structure HP follows
 * balancing.md.
 */
export const MAP_OBJECT_HEALTH = {
  tree: 100, // TUNE: DEC-121 (b), this sprint only
  rock: 100, // TUNE: DEC-121 (b), this sprint only
  house: 100, // TUNE: DEC-121 (b), this sprint only
  furniture: 100, // TUNE: DEC-121 (b), this sprint only
  camp: 100, // TUNE: DEC-121 (b), this sprint only
  wall: 2000,
  fort: 100, // TUNE: DEC-121 (b), this sprint only
  terrain: null,
  stronghold: 10000,
  cathedral: null,
  // Unused: a lane tower's own map object (its keep) is always its body, and shares its one
  // health pool (DEC-185 B; DEC-217 (13)). The palace (its floor, `stronghold` above) and the gates
  // keep their own health; a hit on the palace floor never takes the Stronghold's (DEC-344 (4)).
  // The Stronghold's outer walls and throne (`MapObject.partOf`) share the Stronghold's pool, so
  // their `wall` and `furniture` health is unused (DEC-386 (1)).
  'spawner-tower': 3000,
  'buff-tower': 2500,
  // The pylon's own health: the turret is mounted on it and has its own (DEC-388).
  // DEC-396 (HC-Q120 (1) B): the same as a wall segment.
  turret: 2000,
  gate: 3000,
} as const satisfies Record<MapObjectKind, number | null>;

/**
 * Whether each map-object kind is a structure (DEC-405: "towers, gates, walls, etc"); every kind
 * must choose. Walls, turrets, gates and the palace stand in for the structure family (07 §1,
 * §13). A fort counts for its walls: a lane tower's fort is the tower's own body, and a capture
 * point's fort is walls like the Cathedral's. Scenery is not a structure. Which kinds count is
 * the build's reading of the owner's "etc" (DEC-405 row), not his words.
 */
const IS_STRUCTURE_MAP_OBJECT = {
  tree: false,
  rock: false,
  house: false,
  wall: true,
  furniture: false,
  fort: true,
  camp: false,
  terrain: false,
  stronghold: true,
  cathedral: false, // no health; its walls are `wall` objects
  'spawner-tower': true,
  'buff-tower': true,
  turret: true,
  gate: true,
} as const satisfies Record<MapObjectKind, boolean>;

/** The map-object kinds a Legend's weapon hit treats as a structure (DEC-405). */
export const STRUCTURE_MAP_OBJECT_KINDS: ReadonlySet<MapObjectKind> = new Set(
  (Object.keys(IS_STRUCTURE_MAP_OBJECT) as MapObjectKind[]).filter(
    (kind) => IS_STRUCTURE_MAP_OBJECT[kind],
  ),
);

/** Obstacle definitions reuse the existing entity family; exact polygons are supplied by the map. */
export const MAP_OBJECT_DEFINITIONS = Object.fromEntries(
  Object.entries(MAP_OBJECT_HEALTH).map(([kind, health]) => [
    kind,
    {
      id: `map-object-${kind}`,
      kind: 'obstacle',
      obstacleType: 'rock',
      displayName: kind,
      footprintRadius: 0.5,
      health,
      isBurnable: false,
      weight: 1,
    } satisfies ObstacleDefinition,
  ]),
) as Readonly<Record<MapObjectKind, ObstacleDefinition>>;

/**
 * The part of a wall's own health (`wall` above) that each standing wall of a lane tower's fort
 * keeps when its tower falls (DEC-217 (12), DEC-219 (a), DEC-227 (Q-B); owner: "the fort walls
 * have half-health unless that wall was what was attacked to destroy the tower").
 */
const RUINED_FORT_WALL_HEALTH_FRACTION = 0.5; // TUNE: DEC-217 (12), DEC-219 (a), DEC-227 (Q-B)

/**
 * What a standing wall of a lane tower's fort becomes when its tower falls: scenery that blocks
 * until it is destroyed on its own, with `RUINED_FORT_WALL_HEALTH_FRACTION` of a wall's health.
 */
export const RUINED_FORT_WALL_DEFINITION: ObstacleDefinition = {
  ...MAP_OBJECT_DEFINITIONS.wall,
  id: 'map-object-ruined-fort-wall',
  displayName: 'ruined fort wall',
  health: MAP_OBJECT_HEALTH.wall * RUINED_FORT_WALL_HEALTH_FRACTION,
};
