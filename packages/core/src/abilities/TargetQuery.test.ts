import { describe, expect, it } from 'vitest';

import { loadTurrets } from '../content/structures/loadTurrets';
import { Collider } from '../components/Collider';
import { Footprint } from '../components/Footprint';
import { Health } from '../components/Health';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import type { EffectShape } from '../content/abilities/AbilityDefinition.types';
import { MAP_OBJECT_DEFINITIONS } from '../content/maps/mapObjectDefinitions';
import type { MapObject } from '../content/maps/mapObjects.types';
import { loadWeapons } from '../content/weapons/loadWeapons';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { UNIT_FAMILIES } from '../entities/unitFamilies';
import type { AreaAim } from '../state/AreaHitQuery.types';
import { GameState } from '../state/GameState';
import { WorldObjectStore } from '../state/WorldObjectStore';
import type { Team } from '../teams/teams.types';
import type { Polygon, Vec2 } from '../utils/geometry.types';
import { casterState, unitsWithWarriorKit } from './__fixtures__/casterState';
import { testAbilityRegistry } from './__fixtures__/fakeAbilities';
import { TargetQuery } from './TargetQuery';
import { AreaHitQuery } from '../state/AreaHitQuery';

const DISC = { kind: 'circle', radius: 5 } as const;
const ON_CASTER = { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } };

const square = (x: number, y: number, size: number): Polygon => [
  { x, y },
  { x: x + size, y },
  { x: x + size, y: y + size },
  { x, y: y + size },
];

const setUp = () => {
  const { state, factory, caster } = casterState();
  const add = (kind: string, definitionId: string, team: Team, position: Vec2) => {
    const entity = factory.create(kind, definitionId, { position, team });
    state.entities.add(entity);
    return entity;
  };
  const query = new TargetQuery(testAbilityRegistry([]), new AreaHitQuery());
  return { state, caster, add, query };
};

/** A village house, 14 m by 18 m (`MapVillageBuilder`), its west wall `gap` metres east of the origin. */
const houseEastOf = (gap: number): MapObject => ({
  id: 'house-1',
  kind: 'house',
  isBlocking: true,
  footprints: [
    [
      { x: gap, y: -9 },
      { x: gap + 14, y: -9 },
      { x: gap + 14, y: 9 },
      { x: gap, y: 9 },
    ],
  ],
});

/**
 * A light Warrior at the origin and `house`, placed as a match places map objects
 * (`WorldObjectStore`: an obstacle entity at the footprint's centre, with a `MapObjectBody`).
 */
const withHouse = (house: MapObject) => {
  const units = unitsWithWarriorKit();
  const { house: houseDefinition } = MAP_OBJECT_DEFINITIONS;
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    {
      has: (id) => id === houseDefinition.id || units.has(id),
      get: (id) => (id === houseDefinition.id ? houseDefinition : units.get(id)),
    },
    undefined,
    loadWeapons(30),
    null,
    loadTurrets(30).ammo,
  );
  const state = new GameState(createDefaultGameConfig(), 1);
  const caster = factory.create('warrior', 'warrior', { position: { x: 0, y: 0 }, team: 'light' });
  state.entities.add(caster);
  const world = new WorldObjectStore({
    objects: [house],
    factory,
    entities: state.entities,
    definitions: MAP_OBJECT_DEFINITIONS,
  });
  const houseId = world.snapshot()[0]?.entityId;
  const query = new TargetQuery(testAbilityRegistry([]), new AreaHitQuery());
  const hits = (shape: EffectShape, from: Vec2, to: Vec2, targetId?: string) =>
    query.find(
      state,
      caster.id,
      shape,
      targetId === undefined ? { from, to } : { from, to, targetId },
      { team: 'enemies' },
    );
  const addEnemyAt = (position: Vec2) => {
    const enemy = factory.create('warrior', 'warrior', { position, team: 'dark' });
    state.entities.add(enemy);
    return enemy.id;
  };
  return { houseId, hits, addEnemyAt };
};

describe('TargetQuery', () => {
  it('finds the live entities in the shape, enemies or allies of the caster, sorted by id', () => {
    const { state, caster, add, query } = setUp();
    const enemies = Array.from({ length: 10 }, () =>
      add('light-mob', 'training-dummy', 'dark', { x: 1, y: 0 }),
    ).map(({ id }) => id); // entity-2 .. entity-11
    const ally = add('warrior', 'warrior', 'light', { x: 0, y: 1 });
    add('light-mob', 'training-dummy', 'dark', { x: 20, y: 0 }); // out of reach
    const tower = add('buff-tower', 'buff-tower', 'dark', { x: 2, y: 2 });
    add('light-mob', 'training-dummy', 'dark', { x: 2, y: 0 })
      .getComponent(Health)
      .applyDamage(1e9);

    const foes = query.find(state, caster.id, DISC, ON_CASTER, { team: 'enemies' });
    const friends = query.find(state, caster.id, DISC, ON_CASTER, { team: 'allies' });
    const everyone = query.find(state, caster.id, DISC, ON_CASTER, {
      team: 'all',
      includeSelf: true,
    });

    // String order: entity-10 and entity-11 sort before entity-2.
    expect(foes).toEqual([...enemies, tower.id].sort());
    expect(foes[0]).toBe('entity-10');
    expect(friends).toEqual([ally.id]);
    expect(everyone).toContain(caster.id);
    expect(everyone).toHaveLength(foes.length + 2);
  });

  it('keeps only the bodies whose health, read now, meets the filter’s health condition (DEC-204)', () => {
    const { state, caster, add, query } = setUp();
    const at = (left: number) => {
      const dummy = add('light-mob', 'training-dummy', 'dark', { x: 1, y: 0 });
      dummy.getComponent(Health).applyDamage(100 - left); // a dummy has 100 health
      return dummy.id;
    };
    const [low, edge, high] = [at(29), at(30), at(100)];
    const find = (health: { below?: number; atOrAbove?: number }) =>
      query.find(state, caster.id, DISC, ON_CASTER, { team: 'enemies', health });

    expect(find({ below: 0.3 })).toEqual([low]);
    expect(find({ atOrAbove: 0.3 })).toEqual([edge, high]);
    expect(find({ atOrAbove: 0.3, below: 1 })).toEqual([edge]);
    expect(find({})).toEqual([low, edge, high]);
  });

  it('keeps only the bodies of the filter’s families, when it names any', () => {
    const { state, caster, add, query } = setUp();
    const dummy = add('light-mob', 'training-dummy', 'dark', { x: 1, y: 0 });
    const tower = add('buff-tower', 'buff-tower', 'dark', { x: 2, y: 2 });
    const find = (families?: readonly string[]) =>
      query.find(state, caster.id, DISC, ON_CASTER, { team: 'enemies', families });

    expect(find(UNIT_FAMILIES)).toEqual([dummy.id]);
    expect(find(['structure'])).toEqual([tower.id]);
    expect(find()).toEqual([dummy.id, tower.id]);
  });

  it('leaves the caster out unless the filter includes it', () => {
    const { state, caster, query } = setUp();

    expect(query.find(state, caster.id, DISC, ON_CASTER, { team: 'all' })).toEqual([]);
    expect(
      query.find(state, caster.id, DISC, ON_CASTER, { team: 'allies', includeSelf: true }),
    ).toEqual([caster.id]);
  });

  it('hits a house by its walls, not its centre: a 4 m circle 1.5 m outside the west wall', () => {
    const near = withHouse(houseEastOf(1.5));
    const far = withHouse(houseEastOf(4.5));
    const origin = { x: 0, y: 0 };

    expect(near.houseId).toBeDefined();
    expect(near.hits({ kind: 'circle', radius: 4 }, origin, origin)).toEqual([near.houseId]);
    expect(far.hits({ kind: 'circle', radius: 4 }, origin, origin)).toEqual([]);
  });

  it('hits a house a path passes beside or crosses, measured to its walls', () => {
    const { houseId, hits } = withHouse(houseEastOf(1.5));
    const path = (width: number): EffectShape => ({ kind: 'path', width });

    // 2 m south of the south wall, the house's centre 11 m away.
    expect(hits(path(5), { x: 0, y: -11 }, { x: 20, y: -11 })).toEqual([houseId]);
    expect(hits(path(3), { x: 0, y: -11 }, { x: 20, y: -11 })).toEqual([]);
    // Straight through the house, both ends and every corner far from the line.
    expect(hits(path(1), { x: 5, y: -30 }, { x: 5, y: 30 })).toEqual([houseId]);
  });

  it('finds only the struck body with `hit`, by its id: a house whatever its walls, not a unit on its position', () => {
    const { houseId, hits, addEnemyAt } = withHouse(houseEastOf(1.5));
    const westWall = { x: 1.5, y: 0 };
    const housePosition = { x: 8.5, y: 0 }; // its corners' average, on none of its walls
    const enemyId = addEnemyAt(housePosition);

    expect(hits({ kind: 'hit' }, westWall, housePosition, houseId ?? '')).toEqual([houseId]);
    expect(hits({ kind: 'hit' }, westWall, housePosition, enemyId)).toEqual([enemyId]);
    expect(hits({ kind: 'hit' }, westWall, housePosition)).toEqual([]);
  });

  it('tests a structure footprint by its outline, not its circle (one outline rule, DEC-322 (3))', () => {
    const { state, caster, add, query } = setUp();
    const fort = add('light-mob', 'training-dummy', 'dark', { x: 30, y: 30 });
    fort.addComponent(new Footprint([square(3, -1, 2)]));

    expect(query.find(state, caster.id, DISC, ON_CASTER, { team: 'enemies' })).toEqual([fort.id]);
  });

  it('hits a walk-on floor only when the cast aims at it, and never a body that takes no damage now (DEC-322)', () => {
    const { state, caster, add, query } = setUp();
    const floor = add('light-mob', 'training-dummy', 'dark', { x: 30, y: 30 });
    floor.addComponent(new Footprint([square(2, -4, 8)], { isWalkOn: true }));
    const gate = add('light-mob', 'training-dummy', 'dark', { x: -1, y: 0 });
    gate.getComponent(Collider).setUnbreakable(true);
    const find = (aim?: AreaAim) =>
      query.find(state, caster.id, DISC, ON_CASTER, { team: 'enemies' }, aim);

    expect(find()).toEqual([]);
    expect(find({ targetId: null, point: { x: 6, y: 0 } })).toEqual([floor.id]);
    expect(find({ targetId: floor.id, point: null })).toEqual([floor.id]);
    expect(find({ targetId: gate.id, point: null })).toEqual([]);
  });
});
