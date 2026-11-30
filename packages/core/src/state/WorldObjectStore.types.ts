import type { Health } from '../components/Health';
import type { MapObject, MapObjectKind } from '../content/maps/mapObjects.types';
import type { ObstacleDefinition } from '../content/obstacles/obstacles.types';
import type { EntityFactory } from '../entities/EntityFactory';
import type { EntityStore } from './EntityStore';
import type { Rect } from '../utils/geometry.types';

/** Runtime record; Health remains the single damageable-state owner. */
export type WorldObjectRecord = {
  readonly object: MapObject;
  readonly entityId: string | null;
  readonly health: Health | null;
  /** The box around every footprint, so `blockingAt` skips objects far from the circle. */
  readonly bounds: Rect;
  /** The structure mounted on it while that stands (a wall turret on its pylon, DEC-388). */
  readonly mounted?: { readonly entityId: string; readonly health: Health };
};

/** What a `WorldObjectStore` is built from. */
export type WorldObjectStoreOptions = {
  /** The map's placed objects, in placement order. */
  readonly objects: readonly MapObject[];
  /** Spawns each object that has health as an obstacle entity. */
  readonly factory: EntityFactory;
  /** Where the spawned entities go, and where `owners` are looked up. */
  readonly entities: EntityStore;
  /** Each map-object kind's obstacle definition (its health; `null` is indestructible). */
  readonly definitions: Readonly<Record<MapObjectKind, ObstacleDefinition>>;
  /**
   * Map object id → the id of the structure in `entities` the object is part of the body of: a
   * lane tower's own object and its fort walls (`MapObject.partOf`).
   */
  readonly owners?: ReadonlyMap<string, string>;
  /**
   * Map object id → the id of the structure in `entities` is mounted on the object (DEC-388): the object
   * keeps its own health and entity, and its fall takes the structure with it.
   */
  readonly mounted?: ReadonlyMap<string, string>;
  /**
   * Map object id → the id of the structure in `entities` that carries it: an object with no
   * health of its own that is destroyed when that structure is removed (the gem's plinth).
   */
  readonly carriers?: ReadonlyMap<string, string>;
};
