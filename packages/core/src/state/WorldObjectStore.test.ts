import { describe, expect, it } from 'vitest';
import { WorldObjectStore } from './WorldObjectStore';
import { EntityStore } from './EntityStore';
import { EntityFactory } from '../entities/EntityFactory';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import {
  MAP_OBJECT_DEFINITIONS,
  RUINED_FORT_WALL_DEFINITION,
} from '../content/maps/mapObjectDefinitions';
import { fixtureFactory, fortFixture } from './__fixtures__/fortTower';
import { StructureRuins } from './StructureRuins';
import type { MapObject } from '../content/maps/mapObjects.types';
import { Collider } from '../components/Collider';
import { Health } from '../components/Health';
import type { Vec2 } from '../utils/geometry.types';
import { BLOCKING_CELL_SIZE } from './WorldObjectStore.constants';
import type { WorldObjectRecord } from './WorldObjectStore.types';

describe('WorldObjectStore', () => {
  it('retires a carried map object with its carrier, which then blocks nothing (12 §3)', () => {
    const plinth: MapObject = {
      id: 'plinth',
      kind: 'cathedral',
      isBlocking: true,
      footprints: [
        [
          { x: 0, y: 0 },
          { x: 4, y: 0 },
          { x: 4, y: 4 },
          { x: 0, y: 4 },
        ],
      ],
    };
    const world = new WorldObjectStore({
      objects: [plinth],
      factory: fixtureFactory(),
      entities: new EntityStore(),
      definitions: MAP_OBJECT_DEFINITIONS,
      carriers: new Map([['plinth', 'gem']]),
    });
    expect(world.blockingAt({ x: 2, y: 2 }, 1)).toBe('plinth');
    expect(world.objectFor('gem')).toBe(plinth);

    world.removed('gem');

    expect(world.blockingAt({ x: 2, y: 2 }, 1)).toBeNull();
    expect([...world.destroyedIds]).toEqual(['plinth']);
    expect(world.snapshot()[0]?.condition).toBe('destroyed');
  });

  it('uses injected content policy instead of global map-object defaults', () => {
    const definitions = {
      ...MAP_OBJECT_DEFINITIONS,
      house: { ...MAP_OBJECT_DEFINITIONS.house, id: 'fixture-house', health: 275 },
    };
    const byId = new Map(
      Object.values(definitions).map((definition) => [definition.id, definition]),
    );
    const factory = new EntityFactory(createDefaultEntityRegistry(), {
      has: (id) => byId.has(id),
      get: (id) => {
        const definition = byId.get(id);
        if (definition === undefined) throw new Error('Unknown injected definition');
        return definition;
      },
    });
    const world = new WorldObjectStore({
      objects: [{ id: 'house', kind: 'house', isBlocking: true, footprints: [[{ x: 0, y: 0 }]] }],
      factory,
      entities: new EntityStore(),
      definitions,
    });
    expect(world.snapshot()[0]?.health).toEqual({ current: 275, max: 275 });
  });

  it('keeps health on obstacle entities and retains destroyed state after retirement', () => {
    const factory = fixtureFactory();
    const entities = new EntityStore();
    const object: MapObject = {
      id: 'house',
      kind: 'house',
      isBlocking: true,
      buildingId: 'palace',
      footprints: [
        [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
          { x: 2, y: 2 },
        ],
      ],
    };
    const world = new WorldObjectStore({
      objects: [object, { ...object, id: 'mountain', kind: 'terrain' }],
      factory,
      entities,
      definitions: MAP_OBJECT_DEFINITIONS,
    });
    const house = world.snapshot()[0];
    expect(house?.health).toEqual({ current: 100, max: 100 });
    expect(world.snapshot()[1]?.health).toBeNull();
    expect(entities.size).toBe(1);
    const entity = entities.get(house?.entityId ?? '');
    if (entity === undefined) throw new Error('No house');
    expect(world.contentsOf('palace')).toEqual([entity.id]);
    expect(world.objectFor(entity.id)).toBe(object);
    entity.getComponent(Health).applyDamage(100);
    entities.remove(entity.id, 'died');
    world.removed(entity.id);
    world.removed('unknown');
    expect(world.snapshot()[0]).toMatchObject({
      condition: 'destroyed',
      health: { current: 0, max: 100 },
    });
  });

  it('makes a lane tower and its fort walls one health pool while the tower stands (DEC-185 B)', () => {
    const { world, entities, tower } = fortFixture();

    // No entity of its own for any of them: hits on the walls are hits on the tower.
    expect(entities.size).toBe(1);
    tower.getComponent(Health).applyDamage(40);
    expect(world.snapshot()).toEqual([
      { id: 'fort', entityId: tower.id, health: { current: 60, max: 100 }, condition: 'standing' },
      // A wall shows no pool of its own; the tower's object carries the one bar.
      { id: 'fort-wall-top', entityId: tower.id, health: null, condition: 'standing' },
      { id: 'fort-wall-bottom', entityId: tower.id, health: null, condition: 'standing' },
    ]);
    expect(world.objectFor(tower.id)).toBeUndefined();
    // The tower dies: until its body is retired, its fort still blocks.
    tower.getComponent(Health).applyDamage(60);
    expect(world.blockingAt({ x: 5, y: 0.5 }, 0.5)).toBe('fort-wall-top');
    expect(world.blockingAt({ x: 5, y: 5 }, 0.5)).toBe('fort');
    // Retiring the tower entity alone changes nothing: its body is the caller's to retire.
    world.removed(tower.id);
    expect(world.destroyedIds.size).toBe(0);
    expect(world.blockingAt({ x: 5, y: 5 }, 0.5)).toBe('fort');
  });

  it('lists the objects of a structure body in record order, and none for any other id', () => {
    const { world, tower, objects } = fortFixture();

    expect(world.bodyOf(tower.id)).toEqual(objects);
    expect(world.bodyOf('unknown')).toEqual([]);
  });

  it("builds a fort's interior (the court inside its wall band, DEC-324 (2)) once, and keeps it when a wall falls", () => {
    const { world, objects } = fortFixture();
    const court = [
      { x: 0, y: 1 },
      { x: 10, y: 1 },
      { x: 10, y: 9 },
      { x: 0, y: 9 },
    ];
    const first = world.interiorOf('fort');
    const top = objects[1];
    if (top === undefined) throw new Error('No fixture wall');

    world.destroy(top);

    expect(first).toEqual([court]);
    expect(world.interiorOf('fort')).toBe(first);
    expect(world.interiorOf('unknown')).toEqual([]);
  });

  it('destroys one object of a body for good, leaving the others standing', () => {
    const { world, tower, objects } = fortFixture();
    const [keep, top] = objects;
    if (keep === undefined || top === undefined) throw new Error('No fixture objects');

    world.destroy(top);

    expect(world.snapshot()[1]).toEqual({
      id: 'fort-wall-top',
      entityId: null,
      health: null,
      condition: 'destroyed',
    });
    expect(world.destroyedIds).toEqual(new Set(['fort-wall-top']));
    expect(world.snapshot()[0]).toMatchObject({ id: 'fort', entityId: tower.id });
    tower.getComponent(Health).applyDamage(100);
    expect(world.blockingAt({ x: 5, y: 0.5 }, 0.4)).toBeNull();
    expect(world.blockingAt({ x: 5, y: 5 }, 0.5)).toBe('fort');
  });

  it('stands one object of a body alone as an obstacle of the given definition', () => {
    const { world, entities, tower, objects } = fortFixture();
    const bottom = objects[2];
    if (bottom === undefined) throw new Error('No fixture wall');

    world.standAlone(bottom, RUINED_FORT_WALL_DEFINITION);

    const record = world.snapshot()[2];
    expect(record).toMatchObject({ id: 'fort-wall-bottom', health: { current: 1000, max: 1000 } });
    expect(record?.entityId).not.toBe(tower.id);
    expect(entities.get(record?.entityId ?? '')?.definitionId).toBe(RUINED_FORT_WALL_DEFINITION.id);
    expect(world.objectFor(record?.entityId ?? '')).toBe(bottom);
    // Its own pool now: it blocks until it is retired itself.
    tower.getComponent(Health).applyDamage(100);
    expect(world.blockingAt({ x: 5, y: 9.5 }, 0.4)).toBe('fort-wall-bottom');
    world.removed(record?.entityId ?? '');
    expect(world.destroyedIds.has('fort-wall-bottom')).toBe(true);
  });

  it("gives an object a structure is mounted on (a wall turret's pylon) its own entity, health and the structure's breakability, and leaves it standing with them, as a ruin, once the structure is gone (DEC-388)", () => {
    const factory = fixtureFactory();
    const entities = new EntityStore();
    const turret = factory.create('obstacle', MAP_OBJECT_DEFINITIONS.rock.id, {
      position: { x: 5, y: 5 },
    });
    turret.getComponent(Collider).setUnbreakable(true);
    entities.add(turret);
    const pylon: MapObject = {
      id: 'pylon',
      kind: 'turret',
      isBlocking: true,
      footprints: [
        [
          { x: 0, y: 0 },
          { x: 10, y: 0 },
          { x: 10, y: 10 },
        ],
      ],
    };
    const world = new WorldObjectStore({
      objects: [pylon],
      factory,
      entities,
      definitions: MAP_OBJECT_DEFINITIONS,
      mounted: new Map([['pylon', turret.id]]),
    });
    const pylonId = world.snapshot()[0]?.entityId ?? '';
    const pylonHealth = entities.get(pylonId)?.getComponent(Health);

    // Its own entity and pool; a hit on one pool leaves the other as it was.
    expect(entities.size).toBe(2);
    expect(pylonId).not.toBe(turret.id);
    turret.getComponent(Health).applyDamage(40);
    pylonHealth?.applyDamage(100);
    expect(world.snapshot()[0]).toEqual({
      id: 'pylon',
      entityId: pylonId,
      health: { current: 1900, max: 2000 },
      condition: 'standing',
      mountedHealth: { current: 60, max: 100 },
    });
    expect(world.mountOf(turret.id)).toBe(pylonId);
    expect(world.contentsOf('pylon')).toEqual([turret.id]);
    expect(entities.takesNoDamage(pylonId)).toBe(true);

    // The turret goes: the pylon stands as a ruin that blocks, with its own health.
    turret.getComponent(Health).applyDamage(60);
    entities.remove(turret.id, 'died');
    world.removed(turret.id);
    expect(world.snapshot()[0]).toEqual({
      id: 'pylon',
      entityId: pylonId,
      health: { current: 1900, max: 2000 },
      condition: 'ruin',
    });
    expect(world.contentsOf('pylon')).toEqual([]);
    expect(world.mountOf(turret.id)).toBeUndefined();
    expect(world.blockingAt({ x: 7, y: 2 }, 0.5)).toBe('pylon');

    // The pylon falls later on its own: it is destroyed and blocks no more.
    pylonHealth?.applyDamage(1900);
    entities.remove(pylonId, 'died');
    world.removed(pylonId);
    // A ruin first, then destroyed: destroyed wins (DEC-389).
    expect(world.snapshot()[0]).toMatchObject({ condition: 'destroyed' });
    expect(world.blockingAt({ x: 7, y: 2 }, 0.5)).toBeNull();
  });

  it("makes every body object of one structure share its health, keeps them out of a building's contents, and stands each one alone as a ruin by the fort rule once the structure is gone (DEC-386 (1), DEC-408)", () => {
    const factory = fixtureFactory();
    const entities = new EntityStore();
    const stronghold = factory.create('obstacle', MAP_OBJECT_DEFINITIONS.rock.id, {
      position: { x: 5, y: 5 },
    });
    entities.add(stronghold);
    const square = (x: number): MapObject['footprints'] => [
      [
        { x, y: 0 },
        { x: x + 2, y: 0 },
        { x: x + 2, y: 2 },
        { x, y: 2 },
      ],
    ];
    const piece = (id: string, x: number, kind: MapObject['kind'], partOf?: string): MapObject => ({
      id,
      kind,
      isBlocking: true,
      footprints: square(x),
      buildingId: 'palace',
      ...(partOf === undefined ? {} : { partOf }),
    });
    const world = new WorldObjectStore({
      objects: [
        piece('outer-wall', 0, 'wall', 'stronghold'),
        piece('throne', 10, 'furniture', 'stronghold'),
        piece('room-wall', 20, 'wall'),
      ],
      factory,
      entities,
      definitions: MAP_OBJECT_DEFINITIONS,
      owners: new Map([
        ['outer-wall', stronghold.id],
        ['throne', stronghold.id],
      ]),
    });
    const roomWall = world.snapshot()[2]?.entityId;

    // One entity of its own: the room wall. The wall and the throne are the Stronghold's pool.
    expect(entities.size).toBe(2);
    stronghold.getComponent(Health).applyDamage(30);
    expect(world.snapshot().slice(0, 2)).toEqual([
      {
        id: 'outer-wall',
        entityId: stronghold.id,
        health: { current: 70, max: 100 },
        condition: 'standing',
      },
      {
        id: 'throne',
        entityId: stronghold.id,
        health: { current: 70, max: 100 },
        condition: 'standing',
      },
    ]);
    // A collapse of the palace breaks the room wall, not the Stronghold's body.
    expect(world.contentsOf('palace')).toEqual([roomWall]);
    entities.remove(stronghold.id, 'died');
    world.removed(stronghold.id);
    // The fort rule (DEC-408): no piece took the killing hit, so each stands alone as a ruin with
    // health of its own and still blocks.
    new StructureRuins(world, entities, RUINED_FORT_WALL_DEFINITION).removed(stronghold.id);
    const ruinHealth = { current: 1000, max: 1000 };
    expect(world.snapshot().slice(0, 2)).toMatchObject([
      { id: 'outer-wall', health: ruinHealth, condition: 'ruin' },
      { id: 'throne', health: ruinHealth, condition: 'ruin' },
    ]);
    expect(world.snapshot()[0]?.entityId).not.toBe(stronghold.id);
    expect(world.blockingAt({ x: 1, y: 1 }, 0.5)).toBe('outer-wall');
    expect(world.blockingAt({ x: 11, y: 1 }, 0.5)).toBe('throne');
  });

  it('skips an object whose footprint box misses the circle, without testing its shape', () => {
    let reads = 0;
    const corner = (x: number, y: number): Vec2 => ({
      get x() {
        reads += 1;
        return x;
      },
      get y() {
        reads += 1;
        return y;
      },
    });
    const world = new WorldObjectStore({
      objects: [
        {
          id: 'rock',
          kind: 'terrain',
          isBlocking: true,
          footprints: [[corner(0, 0), corner(4, 0), corner(4, 4)]],
        },
      ],
      factory: fixtureFactory(),
      entities: new EntityStore(),
      definitions: MAP_OBJECT_DEFINITIONS,
    });
    expect(world.blockingAt({ x: 2.5, y: 1 }, 0.5)).toBe('rock');
    // Centre outside the box, circle across its edge: the box test counts the radius.
    expect(world.blockingAt({ x: 2, y: -0.4 }, 0.5)).toBe('rock');

    reads = 0;
    expect(world.blockingAt({ x: 50, y: 50 }, 1)).toBeNull();
    expect(reads).toBe(0);
  });

  describe('its search grid', () => {
    const square = (id: string, x: number, y: number, side: number): MapObject => ({
      id,
      kind: 'terrain',
      isBlocking: true,
      footprints: [
        [
          { x, y },
          { x: x + side, y },
          { x: x + side, y: y + side },
          { x, y: y + side },
        ],
      ],
    });
    const worldOf = (...objects: MapObject[]) =>
      new WorldObjectStore({
        objects,
        factory: fixtureFactory(),
        entities: new EntityStore(),
        definitions: MAP_OBJECT_DEFINITIONS,
      });
    const edge = BLOCKING_CELL_SIZE;

    it('returns the earliest-placed blocker, though a later one is in a cell it reads first', () => {
      // The circle crosses the line between two cells. The later object is in the first cell.
      const world = worldOf(square('earlier', edge, 0, 8), square('later', edge - 8, 0, 7.5));

      expect(world.blockingAt({ x: edge - 0.2, y: 4 }, 1)).toBe('earlier');
    });

    it('finds an object from every cell its box touches, at negative coordinates too', () => {
      const world = worldOf(square('wide', -3 * edge, -3 * edge, 6 * edge));

      expect(world.blockingAt({ x: -2.5 * edge, y: -2.5 * edge }, 0.5)).toBe('wide');
      expect(world.blockingAt({ x: 2.5 * edge, y: 2.5 * edge }, 0.5)).toBe('wide');
      expect(world.blockingAt({ x: 4 * edge, y: 0 }, 0.5)).toBeNull();
    });

    it('checks every record for a circle wider than the grid or at a broken position', () => {
      const world = worldOf(square('rock', 0, 0, 4));

      expect(world.blockingAt({ x: 2, y: 2 }, 1e9)).toBe('rock');
      expect(world.blockingAt({ x: Number.NaN, y: 2 }, 1)).toBeNull();
      expect(world.blockingAt({ x: Number.POSITIVE_INFINITY, y: 2 }, 1)).toBeNull();
      expect(world.blockingAt({ x: 2, y: 2 }, Number.POSITIVE_INFINITY)).toBe('rock');
    });

    it('indexes records again when the record count changes', () => {
      const world = worldOf(square('rock', 0, 0, 4));
      expect(world.blockingAt({ x: 2, y: 2 }, 1)).toBe('rock');
      // A path that adds a record after the first search (such as `WorldObjectStore.add` for
      // ability walls, PR #134) is covered.
      (world as unknown as { records: WorldObjectRecord[] }).records.push({
        object: square('late', 3 * edge, 0, 4),
        entityId: null,
        health: null,
        bounds: { x: 3 * edge, y: 0, width: 4, height: 4 },
      });

      expect(world.blockingAt({ x: 3 * edge + 2, y: 2 }, 1)).toBe('late');
    });
  });
});
