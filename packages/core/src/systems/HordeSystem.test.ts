import { describe, expect, it } from 'vitest';
import { LANE_TOWER_FOOTPRINT_RADIUS } from '../content/maps/buildingGeometry';

import { loadTurrets } from '../content/structures/loadTurrets';
import { Deploying } from '../components/Deploying';
import { Movement } from '../components/Movement';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { NullLogger } from '../diagnostics/NullLogger';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { GameState } from '../state/GameState';
import { STRUCTURE_DEFINITIONS } from '../content/structures/structureCatalogue';
import { IdGenerator } from '../utils/IdGenerator';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { HordeSystem } from './HordeSystem';

const FACTOR = 0.5;
const logger = new NullLogger();

const setUp = (map: typeof TWO_LANE_MAP | null = TWO_LANE_MAP) => {
  const state = new GameState(
    createDefaultGameConfig(),
    1,
    map === null ? null : matchWorldOf(map),
  );
  const system = new HordeSystem(state, { marchSpeedFactor: FACTOR, objectiveHoldGap: 1 });
  const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
  const addHorde = (members: readonly [string, string][], progress = 0) => {
    const memberIds = members.map(([kind, definitionId]) => {
      const entity = factory.create(kind, definitionId, {
        team: 'light',
        position: { x: 20, y: 20 },
      });
      state.entities.add(entity);
      return entity.id;
    });
    const hordeId = state.hordes.nextId();
    state.hordes.add({
      id: hordeId,
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds,
      progress,
    });
    return { hordeId, memberIds };
  };
  return { state, system, addHorde };
};

describe('HordeSystem', () => {
  it('drops removed and re-teamed members on its next pass and dissolves an empty horde', () => {
    const { state, system, addHorde } = setUp();
    const { hordeId, memberIds } = addHorde([
      ['light-mob', 'light-minion'],
      ['light-mob', 'light-minion'],
    ]);
    const dissolved: string[] = [];
    state.events.on('horde-dissolved', ({ hordeId: id }) => dissolved.push(id));
    const [first = '', second = ''] = memberIds;

    state.events.emit('entity-removed', { entityId: first, cause: 'dev-removed' });
    expect(state.hordes.get(hordeId)?.leaderId).toBe(first);
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.leaderId).toBe(second);

    state.events.emit('team-changed', {
      entityId: second,
      from: 'light',
      to: 'dark',
      cause: 'test',
    });
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)).toBeUndefined();
    expect(dissolved).toEqual([hordeId]);

    state.events.emit('entity-removed', { entityId: 'entity-99', cause: 'died' });
    system.update({ state, logger });
    expect(dissolved).toEqual([hordeId]);
  });

  it('ends the walk out of a member that leaves its horde, since nothing else would (DEC-133)', () => {
    const { state, system, addHorde } = setUp();
    const { memberIds } = addHorde([
      ['light-mob', 'light-minion'],
      ['light-mob', 'light-minion'],
    ]);
    const [stays = '', leaves = ''] = memberIds;
    for (const id of memberIds) {
      state.entities.get(id)?.addComponent(new Deploying({ x: 40, y: 20 }));
    }

    state.events.emit('team-changed', {
      entityId: leaves,
      from: 'light',
      to: 'dark',
      cause: 'test',
    });
    system.update({ state, logger });

    expect(state.entities.get(leaves)?.hasComponent(Deploying)).toBe(false);
    expect(state.entities.get(stays)?.hasComponent(Deploying)).toBe(true);
  });

  it('advances the anchor at a fraction of the slowest member’s speed, up to the lane end', () => {
    const { state, system, addHorde } = setUp();
    const { hordeId, memberIds } = addHorde([
      ['light-mob', 'light-minion'],
      ['heavy-mob', 'heavy-minion'],
    ]);
    const heavy = state.entities.get(memberIds[1] ?? '')?.getComponent(Movement).maxSpeed ?? 0;
    const light = state.entities.get(memberIds[0] ?? '')?.getComponent(Movement).maxSpeed ?? 0;
    expect(heavy).toBeLessThan(light);

    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBeCloseTo(heavy * FACTOR);

    state.hordes.setProgress(hordeId, 159.99);
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBe(160);
  });

  it('holds the anchor while the leader has an attack target, and marches again after', () => {
    const { state, system, addHorde } = setUp();
    const { hordeId, memberIds } = addHorde([['light-mob', 'light-minion']], 10);
    const [leader = ''] = memberIds;
    const { memberIds: enemies } = addHorde([['light-mob', 'training-dummy']]);
    state.entities.setAttackTarget(leader, enemies[0] ?? '');

    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBe(10);

    state.entities.clearAttackTarget(leader);
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBeGreaterThan(10);
  });

  it('holds the anchor while any member fights, not only the leader (MS-33)', () => {
    const { state, system, addHorde } = setUp();
    const { hordeId, memberIds } = addHorde(
      [
        ['light-mob', 'light-minion'],
        ['light-mob', 'light-minion'],
      ],
      10,
    );
    const [leader = '', follower = ''] = memberIds;
    expect(state.hordes.get(hordeId)?.leaderId).toBe(leader);
    const { memberIds: enemies } = addHorde([['light-mob', 'training-dummy']]);
    state.entities.setAttackTarget(follower, enemies[0] ?? '');

    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBe(10);

    state.entities.clearAttackTarget(follower);
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBeGreaterThan(10);
  });

  it('holds every anchor while the match holds units idle, and marches again after (DEC-88)', () => {
    const { state, system, addHorde } = setUp();
    const { hordeId } = addHorde([['light-mob', 'light-minion']], 10);
    state.match.holdIdle(true);

    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBe(10);

    state.match.holdIdle(false);
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBeGreaterThan(10);
  });

  it('leaves the anchor where it is without a map', () => {
    const { state, system, addHorde } = setUp(null);
    const { hordeId } = addHorde([['light-mob', 'light-minion']], 10);

    system.update({ state, logger });

    expect(state.hordes.get(hordeId)?.progress).toBe(10);
  });

  it('holds the anchor in front of a standing objective and advances once it falls', () => {
    const { state, system, addHorde } = setUp();
    const structures = new EntityFactory(
      createDefaultEntityRegistry(),
      STRUCTURE_DEFINITIONS,
      new IdGenerator(1000),
      null,
      null,
      loadTurrets(30).ammo,
    );
    // The dark SpawnerTower on lane-0 stands 120 along it from the light gate; its radius follows
    // its fort (DEC-315).
    const tower = structures.create('spawner-tower', 'spawner-tower', {
      team: 'dark',
      position: { x: 140, y: 20 },
      laneId: 'lane-0',
    });
    state.entities.add(tower);
    state.indexStructures();
    const held = 120 - LANE_TOWER_FOOTPRINT_RADIUS - 1;
    // Starts 5 m short of where it holds.
    const { hordeId } = addHorde([['light-mob', 'light-minion']], held - 5);

    for (let tick = 0; tick < 200; tick += 1) {
      system.update({ state, logger });
    }
    expect(state.hordes.get(hordeId)?.progress).toBeCloseTo(held);

    state.entities.remove(tower.id, 'died');
    system.update({ state, logger });
    expect(state.hordes.get(hordeId)?.progress).toBeGreaterThan(held);
  });
});
