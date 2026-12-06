import type { MapObjectTraits } from './mapObjects.types';

/**
 * Whether `object` is a piece of a lane tower's fort: part of the tower's body (`partOf`) with a
 * fort role (`fortWall`). The Stronghold's outer walls and throne are `partOf` it too (DEC-386
 * (1)), but they have no fort role, so the fort's court and the inside bonus skip them (DEC-324
 * (3)). The one rule `InteriorAttackStep` and `WorldObjectStore.interiorOf` read a fort with
 * (DEC-467).
 */
export const isFortPiece = ({ partOf, fortWall }: MapObjectTraits): boolean =>
  partOf !== undefined && fortWall !== undefined;
