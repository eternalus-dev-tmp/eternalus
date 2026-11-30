import { describe, expect, it } from 'vitest';
import { Footprint } from '../components/Footprint';
import { MapObjectBody } from '../components/MapObjectBody';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { HORDE_STEERING } from '../content/ai/hordeSteering';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { MAP_FEATURE_DEFINITIONS } from '../content/maps/mapFeatureDefinitions';
import { BLOCKED_LANE_MAP } from '../map/__fixtures__/blockedLaneMap';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { LaneFlowFields } from '../map/LaneFlowFields';
import { WorldMap } from '../map/WorldMap';
import { SpaceIndex } from '../physics/SpaceIndex';
import { GameState } from '../state/GameState';
import { ReachQuery } from '../state/ReachQuery';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { PathingSystem } from './PathingSystem';
import { FORMATIONS, logger, STRATEGIES } from './__fixtures__/pathingSystemSetup';
import { Entity } from '../entities/Entity';
import { Fort } from './__fixtures__/Fort';

/** A breakable map object stand-in (a house): a 0.5 m collider circle and its `MapObjectBody`. */
class House extends Entity {
  public readonly kind = 'obstacle';
  public readonly family = 'obstacle';
  protected installComponents(context: unknown): void {
    const { at, polygon } = context as {
      at: { x: number; y: number };
      polygon: readonly { x: number; y: number }[];
    };
    this.addComponent(new Transform(at, 0.5));
    this.addComponent(
      new MapObjectBody({ id: 'house', kind: 'house', isBlocking: true, footprints: [polygon] }),
    );
  }
}

/** The square with corners `(x0, y0)` and `(x1, y1)`. */
const box = (x0: number, y0: number, x1: number, y1: number) => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];

describe('PathingSystem', () => {
  it('chases a member’s attack target instead of its slot, and stops at attack reach', () => {
    const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), {
      space,
    });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const minion = factory.create('light-mob', 'light-minion', {
      team: 'light',
      position: { x: 60, y: 20 },
    });
    const enemy = factory.create('light-mob', 'light-minion', {
      team: 'dark',
      position: { x: 60, y: 30 },
    });
    state.entities.add(minion);
    state.entities.add(enemy);
    // The anchor (60, 20) is where the minion stands, so without a target it would not move.
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [minion.id],
      progress: 40,
    });
    state.entities.setAttackTarget(minion.id, enemy.id);
    const system = new PathingSystem(
      STRATEGIES,
      FORMATIONS,
      HORDE_STEERING.slotArrivalRadius,
      new ReachQuery(),
    );
    const index = () => {
      space.begin(state.entities.size);
      state.entities.forEach((entity) => {
        const { x, y } = entity.getComponent(Transform).position;
        space.add(entity.id, x, y);
      });
      space.commit();
    };

    index();
    system.update({ state, logger });
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 1 });

    // Edge to edge 1.2 m apart: inside the 1.5 m reach, so it stops.
    enemy.getComponent(Transform).moveTo({ x: 60, y: 22 });
    index();
    system.update({ state, logger });
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });
  });

  it('does not chase a target that turns untargetable (Veil, DEC-266); chases it again after', () => {
    const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
    const config = createDefaultGameConfig();
    const state = new GameState(config, 1, matchWorldOf(TWO_LANE_MAP), { space });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const minion = factory.create('light-mob', 'light-minion', {
      team: 'light',
      position: { x: 60, y: 20 },
    });
    const enemy = factory.create('light-mob', 'light-minion', {
      team: 'dark',
      position: { x: 60, y: 30 },
    });
    state.entities.add(minion);
    state.entities.add(enemy);
    // The anchor (60, 20) is where the minion stands, so without a chase it holds.
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [minion.id],
      progress: 40,
    });
    state.entities.setAttackTarget(minion.id, enemy.id);
    const veil = loadStatusEffects(config.tickRate, 2).get('invisible');
    const system = new PathingSystem(
      STRATEGIES,
      FORMATIONS,
      HORDE_STEERING.slotArrivalRadius,
      new ReachQuery(),
    );
    const step = () => {
      space.begin(state.entities.size);
      state.entities.forEach((entity) => {
        const { x, y } = entity.getComponent(Transform).position;
        space.add(entity.id, x, y);
      });
      space.commit();
      system.update({ state, logger });
    };

    enemy.getComponent(StatusEffects).apply(veil, null, state.tick);
    step();
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });

    enemy.getComponent(StatusEffects).remove('invisible');
    step();
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 1 });
  });

  it('chases a tower to its fort outline and stops in reach of it, not of its collider circle (DEC-185)', () => {
    const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), {
      space,
    });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const minion = factory.create('light-mob', 'light-minion', {
      team: 'light',
      position: { x: 70, y: 22 },
    });
    // The fort's west wall runs x 84..87.2, 16 m from the tower's centre at (100, 20).
    const tower = new Fort('tower', 'spawner-tower');
    tower.spawn({ at: { x: 100, y: 20 }, polygons: [box(84, 4, 87.2, 36)] });
    state.entities.add(minion);
    state.entities.add(tower);
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [minion.id],
      progress: 40,
    });
    state.entities.setAttackTarget(minion.id, tower.id);
    const system = new PathingSystem(
      STRATEGIES,
      FORMATIONS,
      HORDE_STEERING.slotArrivalRadius,
      new ReachQuery(),
    );
    const update = () => {
      space.begin(state.entities.size);
      space.add(minion.id, minion.getComponent(Transform).position.x, 22);
      space.commit();
      system.update({ state, logger });
    };

    // Straight at the wall's nearest point (84, 22), not at the centre (100, 20).
    update();
    expect(minion.getComponent(Movement).heading).toEqual({ x: 1, y: 0 });

    // 0.8 m from the wall: within the 0.4 m radius + 1.5 m reach, though 15.8 m from the centre.
    minion.getComponent(Transform).moveTo({ x: 83.2, y: 22 });
    update();
    expect(new ReachQuery().isInReach(state.entities, minion.id, tower.id)).toBe(true);
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });
  });

  it('chases a map object to the outline point reach is measured to, not its centre (one aim rule)', () => {
    const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), {
      space,
    });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const minion = factory.create('light-mob', 'light-minion', {
      team: 'light',
      position: { x: 70, y: 22 },
    });
    // The house's west wall runs along x 84, 1.6 m from its centre at (85.6, 20).
    const house = new House('house', 'map-object-house');
    house.spawn({ at: { x: 85.6, y: 20 }, polygon: box(84, 4, 87.2, 36) });
    state.entities.add(minion);
    state.entities.add(house);
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [minion.id],
      progress: 40,
    });
    state.entities.setAttackTarget(minion.id, house.id);
    const system = new PathingSystem(
      STRATEGIES,
      FORMATIONS,
      HORDE_STEERING.slotArrivalRadius,
      new ReachQuery(),
    );
    const update = () => {
      space.begin(state.entities.size);
      space.add(minion.id, minion.getComponent(Transform).position.x, 22);
      space.commit();
      system.update({ state, logger });
    };

    // Straight at the wall's nearest point (84, 22), not at the centre (85.6, 20).
    update();
    expect(minion.getComponent(Movement).heading).toEqual({ x: 1, y: 0 });

    // 0.8 m from the wall, 2.4 m from the centre: in reach (0.4 m radius + 1.5 m reach to the
    // outline), so it holds, where a chase of the centre would still close in.
    minion.getComponent(Transform).moveTo({ x: 83.2, y: 22 });
    update();
    expect(new ReachQuery().isInReach(state.entities, minion.id, house.id)).toBe(true);
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });
  });

  it('holds a chaser that stands inside its target’s outline, where combat counts it in reach', () => {
    const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), {
      space,
    });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    // 11 m inside the west wall (x 84) of a palace-sized outline: far past the 0.4 m radius +
    // 1.5 m reach from its edge, but inside it, so in reach (05 §10).
    const minion = factory.create('light-mob', 'light-minion', {
      team: 'light',
      position: { x: 95, y: 22 },
    });
    const house = new House('house', 'map-object-house');
    house.spawn({ at: { x: 102, y: 20 }, polygon: box(84, 4, 120, 36) });
    state.entities.add(minion);
    state.entities.add(house);
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [minion.id],
      progress: 40,
    });
    state.entities.setAttackTarget(minion.id, house.id);
    space.begin(1);
    space.add(minion.id, 95, 22);
    space.commit();

    new PathingSystem(
      STRATEGIES,
      FORMATIONS,
      HORDE_STEERING.slotArrivalRadius,
      new ReachQuery(),
    ).update({
      state,
      logger,
    });

    expect(new ReachQuery().isInReach(state.entities, minion.id, house.id)).toBe(true);
    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });
  });

  it.each([
    ['standing', false],
    ['whose tower fell before the first chase', true],
  ])(
    'follows a unit into a fort %s over the ground the grid blocks there (owner 2026-11-04)',
    (_, isFallen) => {
      const config = createDefaultGameConfig();
      const grid = WorldMap.fromDefinition(
        BLOCKED_LANE_MAP,
        config.map.navCellSize,
        (definitionId) => MAP_FEATURE_DEFINITIONS[definitionId]?.isBlocking ?? false,
      );
      const fields = new LaneFlowFields(
        grid,
        BLOCKED_LANE_MAP,
        config.map.flowFieldCorridorHalfWidth,
      );
      const space = new SpaceIndex(BLOCKED_LANE_MAP.width, BLOCKED_LANE_MAP.height, 2);
      const state = new GameState(config, 1, matchWorldOf(BLOCKED_LANE_MAP), { space });
      const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
      // The rift block (x 50..70, y 10..30) stands in for a fort's court, which the grid blocks;
      // two walls give the fort's box. The chaser at x 45 sees that ground 5 m ahead.
      const fort = new Fort('fort', 'spawner-tower');
      fort.spawn({ at: { x: 60, y: 20 }, polygons: [box(50, 10, 52, 30), box(68, 10, 70, 30)] });
      const minion = factory.create('light-mob', 'light-minion', {
        team: 'light',
        position: { x: 45, y: 20 },
      });
      const enemy = factory.create('light-mob', 'light-minion', {
        team: 'dark',
        position: { x: 58, y: 20 },
      });
      state.entities.add(fort);
      state.entities.add(minion);
      state.entities.add(enemy);
      state.hordes.add({
        id: 'horde-1',
        team: 'light',
        weightClass: 'light',
        lane: 'lane-0',
        formationId: 'ranks',
        memberIds: [minion.id],
        progress: 45,
      });
      state.entities.setAttackTarget(minion.id, enemy.id);
      // The fort boxes are read when the match is built, so a tower that falls before the first
      // chase keeps its fort's box (no history dependence).
      const forts = [fort.getComponent(Footprint).bounds];
      if (isFallen) state.entities.remove(fort.id, 'died');
      space.begin(2);
      space.add(minion.id, 45, 20);
      space.add(enemy.id, 58, 20);
      space.commit();

      new PathingSystem(
        STRATEGIES,
        FORMATIONS,
        HORDE_STEERING.slotArrivalRadius,
        new ReachQuery(),
        {
          flowFields: fields,
          forts,
        },
      ).update({
        state,
        logger,
      });

      expect(minion.getComponent(Movement).heading).toEqual({ x: 1, y: 0 });
    },
  );

  it('holds a chase at blocked ground, neither following the lane field nor entering it', () => {
    const config = createDefaultGameConfig();
    const grid = WorldMap.fromDefinition(
      BLOCKED_LANE_MAP,
      config.map.navCellSize,
      (definitionId) => MAP_FEATURE_DEFINITIONS[definitionId]?.isBlocking ?? false,
    );
    const fields = new LaneFlowFields(
      grid,
      BLOCKED_LANE_MAP,
      config.map.flowFieldCorridorHalfWidth,
    );
    const space = new SpaceIndex(BLOCKED_LANE_MAP.width, BLOCKED_LANE_MAP.height, 2);
    const state = new GameState(config, 1, matchWorldOf(BLOCKED_LANE_MAP), { space });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    // Light marches +x; the minion is just past the rift (x 50..70) and its target is upstream,
    // behind it, so the lane field points away from the target and the straight line is blocked.
    const minion = factory.create('light-mob', 'light-minion', {
      team: 'light',
      position: { x: 75, y: 20 },
    });
    const enemy = factory.create('light-mob', 'light-minion', {
      team: 'dark',
      position: { x: 45, y: 20 },
    });
    state.entities.add(minion);
    state.entities.add(enemy);
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [minion.id],
      progress: 65,
    });
    state.entities.setAttackTarget(minion.id, enemy.id);
    space.begin(state.entities.size);
    state.entities.forEach((entity) => {
      const { x, y } = entity.getComponent(Transform).position;
      space.add(entity.id, x, y);
    });
    space.commit();

    new PathingSystem(STRATEGIES, FORMATIONS, HORDE_STEERING.slotArrivalRadius, new ReachQuery(), {
      flowFields: fields,
    }).update({
      state,
      logger,
    });

    expect(minion.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });
  });
});
