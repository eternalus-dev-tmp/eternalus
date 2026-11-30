import { Collider } from '../components/Collider';
import { Health } from '../components/Health';
import { MapObjectBody } from '../components/MapObjectBody';
import { TeamMembership } from '../components/TeamMembership';
import type {
  MapObject,
  MapObjectCondition,
  MapObjectSnapshot,
} from '../content/maps/mapObjects.types';
import type { ObstacleDefinition } from '../content/obstacles/obstacles.types';
import type { EntityFactory } from '../entities/EntityFactory';
import type { EntityStore } from './EntityStore';
import type { WorldObjectRecord, WorldObjectStoreOptions } from './WorldObjectStore.types';
import type { Polygon, Rect, Vec2 } from '../utils/geometry.types';
import { doesCircleOverlapPolygon, isCircleInsidePolygon } from '../utils/circlePolygon';
import { boundsOf, doesShapeStopShot } from '../utils/geometry';
import { isFortPiece } from '../content/maps/isFortPiece';
import { courtBoxOf } from './courtBoxOf';
import { BLOCKING_CELL_SIZE } from './WorldObjectStore.constants';

/** Owns placed-object identity and persistent destroyed state after DeathSystem retires entities. */
export class WorldObjectStore {
  private readonly records: WorldObjectRecord[] = [];
  private readonly entityObjects = new Map<string, MapObject>();
  private readonly destroyed = new Set<string>();
  /**
   * The ids of the map objects that outlive their structure: they block and draw as ruins (a fort
   * wall that stands alone, DEC-341; a pylon whose turret fell, DEC-388).
   */
  private readonly ruined = new Set<string>();
  private readonly factory: EntityFactory;
  private readonly entities: EntityStore;

  /**
   * A structure's id → the indexes of the records of the map objects that are its body (a lane
   * tower's own object and fort walls; the Stronghold's outer walls and throne, DEC-386 (1)).
   */
  private readonly bodies = new Map<string, readonly number[]>();

  /** A standing structure's id → the index of the record of the map object it is mounted on. */
  private readonly mounts = new Map<string, number>();

  /** Map object id → the index of its record. */
  private readonly indexes = new Map<string, number>();

  /** Building id → its interior (`interiorOf`), built on first use: footprints never change. */
  private readonly interiors = new Map<string, readonly Polygon[]>();

  /**
   * The search grid of `blockingAt`: a cell's key → the indexes of the records whose box touches
   * the cell, in placement order. A search reads only the cells that its circle touches.
   */
  private readonly cells = new Map<string, number[]>();

  /** How many records `cells` indexes. `blockingAt` rebuilds the grid when the count changes. */
  private indexedCount = 0;

  /**
   * Spawns physical objects through the existing registry/factory; terrain has no health entity.
   * An object named in `owners` gets no entity of its own: it is part of its structure's body and
   * shares its one health pool (DEC-185 B: a lane tower's own object and its fort walls, DEC-217
   * (13); the Stronghold's outer walls and throne, DEC-386 (1)), so a hit on it is a hit on the
   * structure. The pool shows on the structure's own object; a part (`MapObject.partOf`) shows
   * none, unless the structure has no own object (the Stronghold), when each part shows it. The body
   * is the caller's to retire (`destroy`, `standAlone`; `StructureRuins`).
   * An object named in `mounted` (a wall turret's pylon, DEC-388) gets its own entity and health,
   * as any object does, and a structure is mounted on it: see `contentsOf` and `removed`.
   * An object with no health named in `carriers` is retired with its carrier (`removed`).
   * An `isUnbreakable` object's collider is unbreakable, so it takes no damage.
   *
   * @param options - The objects, how to spawn them, and the structures some of them are bodies
   *   of, are mounted on or are carried by.
   */
  public constructor({
    objects,
    factory,
    entities,
    definitions,
    owners = new Map(),
    mounted = new Map(),
    carriers = new Map(),
  }: WorldObjectStoreOptions) {
    this.factory = factory;
    this.entities = entities;
    // The structures whose body holds an object of their own (a lane tower's keep): only it shows
    // the pool. A body of parts only (the Stronghold's outer walls and throne) shows it on each
    // (DEC-456: a bar on each part).
    const withOwnObject = new Set<string>();
    for (const { id, partOf } of objects) {
      const ownerId = owners.get(id);
      if (ownerId !== undefined && partOf === undefined) withOwnObject.add(ownerId);
    }
    for (const object of objects) {
      this.indexes.set(object.id, this.records.length);
      const definition = definitions[object.kind];
      const bounds = boundsOf(object.footprints.flat());
      const owner = entities.get(owners.get(object.id) ?? '');
      const health = owner?.findComponent(Health);
      if (owner !== undefined && health !== undefined) {
        this.bodies.set(owner.id, [...(this.bodies.get(owner.id) ?? []), this.records.length]);
        const pool = object.partOf === undefined || !withOwnObject.has(owner.id) ? health : null;
        this.records.push({ object, entityId: owner.id, health: pool, bounds });
        continue;
      }
      if (definition.health === null) {
        const carrierId = carriers.get(object.id);
        // A carried object is retired with its carrier (`removed`), as an obstacle is with its own.
        if (carrierId !== undefined) this.entityObjects.set(carrierId, object);
        this.records.push({ object, entityId: carrierId ?? null, health: null, bounds });
        continue;
      }
      const record = this.spawn(object, definition, bounds);
      const load = this.mount(mounted.get(object.id), record.entityId);
      this.records.push(load === undefined ? record : { ...record, mounted: load });
    }
  }

  /**
   * Links the object entity `bodyId` to the structure `structureId` mounted on it (DEC-388), and
   * gives it that structure's breakability at spawn; `StructureSystem` keeps the two equal from then
   * on. Call it before the body's record is pushed.
   *
   * @returns The mounted structure's id and health, or `undefined` when there is none.
   */
  private mount(
    structureId: string | undefined,
    bodyId: string | null,
  ): WorldObjectRecord['mounted'] {
    const structure = this.entities.get(structureId ?? '');
    const health = structure?.findComponent(Health);
    if (structure === undefined || health === undefined) return undefined;
    this.mounts.set(structure.id, this.records.length);
    this.entities
      .get(bodyId ?? '')
      ?.findComponent(Collider)
      ?.setUnbreakable(structure.findComponent(Collider)?.isUnbreakable === true);
    return { entityId: structure.id, health };
  }

  /**
   * Marks only actual retired entities destroyed; a roof toggle never changes this state. A
   * structure's body is the caller's to retire (`destroy`, `standAlone`, 07 §8): a retired
   * structure id leaves its body as it is (`StructureRuins` holds the fort rule for a lane tower's
   * fort, DEC-219 (a), and for the Stronghold's outer walls and throne, DEC-408). The pylon a
   * retired wall turret was mounted on is a ruin from then on, but keeps its own health (DEC-388).
   * A carried object (the gem's plinth) is destroyed with its carrier.
   */
  public removed(entityId: string): void {
    const object = this.entityObjects.get(entityId);
    if (object !== undefined) this.destroyed.add(object.id);
    const mount = this.mounts.get(entityId);
    const record = mount === undefined ? undefined : this.records[mount];
    if (mount !== undefined && record !== undefined) {
      const { object: body, entityId: id, health, bounds } = record;
      this.ruined.add(body.id);
      this.records[mount] = { object: body, entityId: id, health, bounds };
    }
    this.mounts.delete(entityId);
  }

  /** The map objects of the body of the structure `structureId`, in record order; none for any other id. */
  public bodyOf(structureId: string): readonly MapObject[] {
    return (this.bodies.get(structureId) ?? []).flatMap((index) => {
      const record = this.records[index];
      return record === undefined ? [] : [record.object];
    });
  }

  /** Destroys `object` for good: it has no entity and no health pool afterwards (its record stays). */
  public destroy(object: MapObject): void {
    const index = this.indexes.get(object.id);
    const record = index === undefined ? undefined : this.records[index];
    if (index === undefined || record === undefined) return;
    this.destroyed.add(object.id);
    this.records[index] = { ...record, entityId: null, health: null };
  }

  /**
   * Makes `object` stand on its own: a spawned obstacle entity of `definition`, with a health pool
   * of its own and no team of its own beyond the object's, in place of the structure it was part of.
   * It is a ruin from then on: it blocks and draws as ruins until it is destroyed itself (DEC-341
   * (2), DEC-389).
   */
  public standAlone(object: MapObject, definition: ObstacleDefinition): void {
    const index = this.indexes.get(object.id);
    const record = index === undefined ? undefined : this.records[index];
    if (index === undefined || record === undefined) return;
    this.records[index] = this.spawn(object, definition, record.bounds);
    this.ruined.add(object.id);
  }

  /**
   * The entity id of the map object the standing structure `structureId` is mounted on (a wall
   * turret's pylon, DEC-388), or `undefined` when none does.
   */
  public mountOf(structureId: string): string | undefined {
    const index = this.mounts.get(structureId);
    if (index === undefined) return undefined;
    return this.records[index]?.entityId ?? undefined;
  }

  /** Exact map object for a live or retired entity. */
  public objectFor(entityId: string): MapObject | undefined {
    return this.entityObjects.get(entityId);
  }

  /**
   * What falls with the map object `buildingId`, in deterministic placement order: the physical
   * contents of a building, and the structure mounted on the object (a wall turret on its pylon,
   * DEC-388). A structure's body is not content while the structure stands: it has no health of
   * its own, so a collapse does not break it (the Stronghold's outer walls and throne stand in its
   * palace, DEC-386 (1)).
   */
  public contentsOf(buildingId: string): readonly string[] {
    return this.records.flatMap(({ object, entityId, mounted }) => [
      ...(object.buildingId === buildingId && entityId !== null && !this.bodies.has(entityId)
        ? [entityId]
        : []),
      ...(object.id === buildingId && mounted !== undefined ? [mounted.entityId] : []),
    ]);
  }

  /**
   * The ground inside the building `buildingId`, as polygons: the floor of its walkable map object
   * of that id (the Stronghold, the Cathedral) and the court inside the wall band of its fort pieces
   * (`isFortPiece`: a lane tower's fort, DEC-185 B; `courtBoxOf`, so not its doorways, DEC-324
   * (2)). Empty for an id that is neither. Pure data, no kind
   * test: a building is whatever has a floor or walls under its id. Built once per building, as
   * the damage path asks for it on every wall hit.
   */
  public interiorOf(buildingId: string): readonly Polygon[] {
    const cached = this.interiors.get(buildingId);
    if (cached !== undefined) return cached;
    const interior = this.buildInterior(buildingId);
    this.interiors.set(buildingId, interior);
    return interior;
  }

  private buildInterior(buildingId: string): readonly Polygon[] {
    const floors = this.records.flatMap(({ object }) =>
      object.id === buildingId && !object.isBlocking ? object.footprints : [],
    );
    // Fort pieces only: the Stronghold's outer walls and throne are `partOf` it too, but its inside
    // is its palace floor only (DEC-324 (3)).
    const box = courtBoxOf(
      this.records.flatMap(({ object }) =>
        object.partOf === buildingId && isFortPiece(object) ? [object] : [],
      ),
    );
    if (box === undefined) return floors;
    const { x, y, width, height } = box;
    const court: Polygon = [
      { x, y },
      { x: x + width, y },
      { x: x + width, y: y + height },
      { x, y: y + height },
    ];
    return [...floors, court];
  }

  /** Persistent destroyed identifiers, including walkable rubble left by retired entities. */
  public get destroyedIds(): ReadonlySet<string> {
    return this.destroyed;
  }

  /**
   * Independent diagnostic check against live solids and authored bridge openings: the first
   * surviving blocking object whose footprint a circle of `radius` at `point` overlaps, outside its
   * passages, or `null`.
   *
   * @param launch - A shot's launch point: a footprint that does not stop the shot does not count
   *   (`doesShapeStopShot`, the rule the collision sweep uses): one whose blocking area (inside it
   *   or on its edge, inside none of the object's passages) holds the launch point (DEC-334), or
   *   one of an object shots can cross (`canShotsCross`, DEC-345). Without it (a unit) every
   *   footprint counts.
   */
  public blockingAt(point: Vec2, radius: number, launch?: Vec2): string | null {
    const cells = this.grid();
    const box = { x: point.x - radius, y: point.y - radius, width: 2 * radius, height: 2 * radius };
    const keys = WorldObjectStore.cellKeysOf(box, cells.size);
    if (keys === null)
      return (
        this.records.find((_, index) => this.blocks(index, point, radius, launch))?.object.id ??
        null
      );
    let first = Infinity;
    for (const key of keys) {
      // A cell lists its records in placement order, so its first hit is its earliest one.
      for (const index of cells.get(key) ?? []) {
        if (index >= first) break;
        if (this.blocks(index, point, radius, launch)) {
          first = index;
          break;
        }
      }
    }
    return this.records[first]?.object.id ?? null;
  }

  /**
   * The search grid, built on first use and again whenever the record count changes, so any path
   * that adds records is covered. A record replaced in place keeps its object, so its box holds.
   */
  private grid(): ReadonlyMap<string, readonly number[]> {
    if (this.indexedCount === this.records.length) return this.cells;
    this.cells.clear();
    this.records.forEach(({ bounds }, index) => {
      for (const key of WorldObjectStore.cellKeysOf(bounds) ?? []) {
        const cell = this.cells.get(key);
        if (cell === undefined) this.cells.set(key, [index]);
        else cell.push(index);
      }
    });
    this.indexedCount = this.records.length;
    return this.cells;
  }

  /**
   * The keys of the grid cells that `box` touches, or `null` when it touches more than `limit`
   * cells or a number in it is not finite. A broken position (NaN, ±Infinity; the finite-transforms
   * invariant reports it) or a huge circle must not loop over cells without end.
   */
  private static cellKeysOf(box: Rect, limit = Number.MAX_SAFE_INTEGER): string[] | null {
    const firstColumn = Math.floor(box.x / BLOCKING_CELL_SIZE);
    const firstRow = Math.floor(box.y / BLOCKING_CELL_SIZE);
    const lastColumn = Math.floor((box.x + box.width) / BLOCKING_CELL_SIZE);
    const lastRow = Math.floor((box.y + box.height) / BLOCKING_CELL_SIZE);
    if (!((lastColumn - firstColumn + 1) * (lastRow - firstRow + 1) <= limit)) return null;
    const keys: string[] = [];
    for (let column = firstColumn; column <= lastColumn; column += 1)
      for (let row = firstRow; row <= lastRow; row += 1)
        keys.push(`${String(column)}:${String(row)}`);
    return keys;
  }

  /** Whether record `index` blocks a circle of `radius` at `point`, by the rules of `blockingAt`. */
  private blocks(index: number, point: Vec2, radius: number, launch?: Vec2): boolean {
    const record = this.records[index];
    if (record === undefined) return false;
    const { object, entityId, health, bounds } = record;
    if (
      point.x + radius < bounds.x ||
      point.x - radius > bounds.x + bounds.width ||
      point.y + radius < bounds.y ||
      point.y - radius > bounds.y + bounds.height ||
      !object.isBlocking ||
      this.destroyed.has(object.id) ||
      // A structure's body (a fort, the Stronghold's outer walls and throne) stands until its
      // objects are retired (`destroy`, `standAlone`), which rewrites every body record, so only an
      // object's own death counts.
      (health?.isDead === true && !this.bodies.has(entityId ?? '')) ||
      object.passages?.some((shape) => isCircleInsidePolygon(point, radius, shape)) === true
    )
      return false;
    return object.footprints.some(
      (shape) =>
        doesCircleOverlapPolygon(point, radius, shape) &&
        (launch === undefined || doesShapeStopShot(shape, object, launch)),
    );
  }

  /** Destroyed wins over a ruin: a pylon can be a ruin first and fall later (DEC-388). */
  private conditionOf(id: string): MapObjectCondition {
    if (this.destroyed.has(id)) return 'destroyed';
    return this.ruined.has(id) ? 'ruin' : 'standing';
  }

  /** Snapshot state contains no simulation components or mutable references. */
  public snapshot(): readonly MapObjectSnapshot[] {
    return this.records.map(({ object, entityId, health, mounted }) => ({
      id: object.id,
      entityId,
      health: health === null ? null : { current: health.current, max: health.max },
      condition: this.conditionOf(object.id),
      ...(mounted !== undefined && {
        mountedHealth: { current: mounted.health.current, max: mounted.health.max },
      }),
    }));
  }

  /** Spawns `object` as an obstacle of `definition` at its footprints' centroid. */
  private spawn(
    object: MapObject,
    definition: ObstacleDefinition,
    bounds: Rect,
  ): WorldObjectRecord {
    const points = object.footprints.flat();
    const position = points.reduce(
      (sum, p) => ({ x: sum.x + p.x / points.length, y: sum.y + p.y / points.length }),
      { x: 0, y: 0 },
    );
    const entity = this.factory.create('obstacle', definition.id, { position });
    entity.addComponent(new MapObjectBody(object));
    // Stand-in for the Structure family's Team (07 §1, sprint 2.1): own-side attacks are refused.
    if (object.team !== undefined) entity.addComponent(new TeamMembership(object.team));
    // A Duel's Cathedral wall (DEC-348): `BreakabilityStep` blocks every hit on it.
    if (object.isUnbreakable === true) entity.getComponent(Collider).setUnbreakable(true);
    this.entities.add(entity);
    this.entityObjects.set(entity.id, object);
    return { object, entityId: entity.id, health: entity.getComponent(Health), bounds };
  }
}
