import { describe, expect, it, vi } from 'vitest';
import { ChaseWatch } from '../components/ChaseWatch';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { HORDE_STEERING } from '../content/ai/hordeSteering';
import { loadStuckDetection } from '../content/ai/loadStuckDetection';
import { STUCK_DETECTION } from '../content/ai/stuckDetection';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { BLOCKED_LANE_MAP } from '../map/__fixtures__/blockedLaneMap';
import { AStarPathfinder } from '../map/AStarPathfinder';
import { LaneFlowFields } from '../map/LaneFlowFields';
import { SpaceIndex } from '../physics/SpaceIndex';
import { GameState } from '../state/GameState';
import { ReachQuery } from '../state/ReachQuery';
import { StateHasher } from '../state/StateHasher';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { MovementSystem } from './MovementSystem';
import { PathingSystem } from './PathingSystem';
import { SpaceSystem } from './SpaceSystem';
import { StuckSystem } from './StuckSystem';
import type { System } from './System.types';
import { FORMATIONS, logger, STRATEGIES } from './__fixtures__/pathingSystemSetup';

const config = createDefaultGameConfig();
const TICKS = 30 * config.tickRate;
/** The shipped stuck-detection rule, loaded at the default tick rate. */
const RULE = loadStuckDetection(config.tickRate);

/**
 * The blocked-lane map's rift (x 50..70, y 10..30) between a light minion at (40, 20) and a dark
 * one at (80, 20) it chases: the straight line crosses the rift, so a chase holds in front of it.
 * Movement, the neighbour index, `systems` (stuck detection unless left out) and steering run each
 * tick, with the lane's flow field and A\* over the map's nav grid.
 */
const riftChase = (systems: (state: GameState) => readonly System[]) => {
  const world = matchWorldOf(BLOCKED_LANE_MAP);
  const space = new SpaceIndex(BLOCKED_LANE_MAP.width, BLOCKED_LANE_MAP.height, 2);
  const state = new GameState(config, 1, world, {
    space,
    paths: new AStarPathfinder(world.grid, {
      maxSearchArea: config.map.pathMaxSearchArea,
      snapCells: config.map.pathSnapCells,
    }),
  });
  const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
  const chaser = factory.create('light-mob', 'light-minion', {
    team: 'light',
    position: { x: 40, y: 20 },
  });
  const target = factory.create('light-mob', 'light-minion', {
    team: 'dark',
    position: { x: 80, y: 20 },
  });
  state.entities.add(chaser);
  state.entities.add(target);
  state.hordes.add({
    id: 'horde-1',
    team: 'light',
    weightClass: 'light',
    lane: 'lane-0',
    formationId: 'ranks',
    memberIds: [chaser.id],
    progress: 30,
  });
  state.entities.setAttackTarget(chaser.id, target.id);
  const pipeline: readonly System[] = [
    new MovementSystem(),
    new SpaceSystem(space),
    ...systems(state),
    new PathingSystem(STRATEGIES, FORMATIONS, HORDE_STEERING.slotArrivalRadius, new ReachQuery(), {
      flowFields: new LaneFlowFields(
        world.grid,
        BLOCKED_LANE_MAP,
        config.map.flowFieldCorridorHalfWidth,
      ),
    }),
  ];
  let detours = 0;
  const run = (ticks: number) => {
    for (let tick = 0; tick < ticks; tick += 1) {
      for (const system of pipeline) system.update({ state, logger });
      state.advanceTick();
      if (chaser.findComponent(ChaseWatch)?.waypoint != null) detours += 1;
    }
  };
  return {
    state,
    factory,
    chaser,
    target,
    run,
    detours: () => detours,
    isInReach: () => new ReachQuery().isInReach(state.entities, chaser.id, target.id),
  };
};

describe('StuckSystem', () => {
  it('sends a chase held in front of terrain round it along A* to its target (DEC-193)', () => {
    const chase = riftChase(() => [new StuckSystem(RULE, new ReachQuery())]);

    chase.run(TICKS);

    expect(chase.detours()).toBeGreaterThan(0);
    expect(chase.isInReach()).toBe(true);
  });

  it('leaves the chase held in front of the terrain without it (the shortcut it replaces)', () => {
    const chase = riftChase(() => []);

    chase.run(TICKS);

    expect(chase.isInReach()).toBe(false);
    expect(chase.chaser.getComponent(Transform).position.x).toBeLessThan(50);
  });

  it.each([
    [3, 0],
    [30, 1],
  ])(
    'gives a stuck guard with a %i m leash %i waypoints: none outside its leash circle, so it never leaves it to go round',
    (leashRadius, waypoints) => {
      const chase = riftChase(() => []);
      // A post at (40, 20) on a home of radius 1 at (38, 20).
      chase.state.guards.add({
        id: 'post-1',
        homeId: 'home',
        team: 'light',
        mobId: 'light-minion',
        row: 0,
        indexInRow: 0,
        postX: 40,
        postY: 20,
        homeX: 38,
        homeY: 20,
        homeRadius: 1,
        leashRadius,
        leashTolerance: 2,
        respawnTicks: 1,
        canLevel: false,
      });
      chase.state.guards.fill(0, chase.chaser.id);
      const system = new StuckSystem(RULE, new ReachQuery());
      let seen = 0;
      // It stands still in front of the rift: stuck once the window has passed.
      for (let tick = 0; tick <= 3 * config.tickRate; tick += 1) {
        system.update({ state: chase.state, logger });
        chase.state.advanceTick();
        seen += chase.chaser.getComponent(ChaseWatch).waypoint === null ? 0 : 1;
      }

      expect(Math.min(seen, 1)).toBe(waypoints);
    },
  );

  it('drops its watch once the unit has no target, and watches no unit without a brain', () => {
    const chase = riftChase(() => [new StuckSystem(RULE, new ReachQuery())]);
    chase.run(1);
    expect(chase.chaser.hasComponent(ChaseWatch)).toBe(true);
    expect(chase.target.hasComponent(ChaseWatch)).toBe(false);

    chase.state.entities.clearAttackTarget(chase.chaser.id);
    chase.run(1);

    expect(chase.chaser.hasComponent(ChaseWatch)).toBe(false);
  });

  it('drops its watch while the target is untargetable (Veil, DEC-266)', () => {
    const chase = riftChase(() => [new StuckSystem(RULE, new ReachQuery())]);
    chase.run(1);
    expect(chase.chaser.hasComponent(ChaseWatch)).toBe(true);

    const veil = loadStatusEffects(config.tickRate, 2).get('invisible');
    chase.target.getComponent(StatusEffects).apply(veil, null, chase.state.tick);
    chase.run(1);

    expect(chase.chaser.hasComponent(ChaseWatch)).toBe(false);
  });

  it('judges the chase of a new target by the gap to it, not to the old detour waypoint', () => {
    const chase = riftChase(() => []);
    const system = new StuckSystem(RULE, new ReachQuery());
    const window = STUCK_DETECTION.windowSeconds * config.tickRate;
    const tick = () => {
      system.update({ state: chase.state, logger });
      chase.state.advanceTick();
    };
    // Held in front of the rift for a window: stuck, so it detours round it.
    for (let step = 0; step <= window; step += 1) tick();
    expect(chase.chaser.getComponent(ChaseWatch).waypoint).not.toBeNull();
    // A new target in the open, 35 m behind it (the waypoint is far closer); the unit closes in
    // steadily, 3 m a window.
    const behind = chase.factory.create('light-mob', 'light-minion', {
      team: 'dark',
      position: { x: 5, y: 20 },
    });
    chase.state.entities.add(behind);
    chase.state.entities.setAttackTarget(chase.chaser.id, behind.id);
    const { paths } = chase.state;
    if (paths === null) throw new Error('The rift chase has no A* paths.');
    const plans = vi.spyOn(paths, 'waypoint');

    for (let step = 0; step < 2 * window; step += 1) {
      chase.chaser.getComponent(Transform).moveBy({ x: -0.05, y: 0 });
      tick();
    }

    // Closing in is progress: it never counts as stuck, so it plans nothing.
    expect(plans).not.toHaveBeenCalled();
  });

  it('plans a detour again at once when the map changes, so a unit turns as soon as a wall opens (owner, DEC-392)', () => {
    const chase = riftChase(() => []);
    const grid = chase.state.world?.grid;
    if (grid === undefined) throw new Error('The rift chase has no nav grid.');
    // A wall across the open lane between the chaser (moved to (12, 20)) and its target (moved to
    // (40, 20)), west of the rift. It blocks nav rows y 10..30, so the 2.5 m grid keeps four open
    // rows above it and four below it (a footprint blocks every cell it overlaps).
    const wall = [
      { x: 24, y: 10 },
      { x: 28, y: 10 },
      { x: 28, y: 30 },
      { x: 24, y: 30 },
    ];
    grid.stampFootprint(wall);
    chase.chaser.getComponent(Transform).moveBy({ x: -28, y: 0 });
    chase.target.getComponent(Transform).moveBy({ x: -40, y: 0 });
    const system = new StuckSystem(RULE, new ReachQuery());
    const window = STUCK_DETECTION.windowSeconds * config.tickRate;
    const tick = () => {
      system.update({ state: chase.state, logger });
      chase.state.advanceTick();
    };
    // It stands still in front of the wall: stuck, so it detours round it.
    for (let step = 0; step <= window; step += 1) tick();
    const watch = chase.chaser.getComponent(ChaseWatch);
    expect(watch.waypoint).not.toBeNull();
    // Nothing changed: it keeps its detour.
    tick();
    expect(watch.waypoint).not.toBeNull();

    grid.clearFootprint(wall);
    tick();

    // The wall is open: the next plan finds the straight line clear, so it chases straight now.
    expect(watch.waypoint).toBeNull();
  });

  it('sends a stuck unit in a pocket the nav grid closed round it out of the pocket first (DEC-436)', () => {
    const chase = riftChase(() => []);
    const grid = chase.state.world?.grid;
    if (grid === undefined) throw new Error('The rift chase has no nav grid.');
    // Four thin walls round the chaser at (40, 20), x 36..44 and y 16..24. The grid blocks every
    // cell a wall touches, so the 2 x 2 cells inside are a pocket with no way out on the grid.
    const walls = [
      [36, 16, 36.5, 24],
      [43.5, 16, 44, 24],
      [36, 16, 44, 16.5],
      [36, 23.5, 44, 24],
    ].map(([left = 0, top = 0, right = 0, bottom = 0]) => [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ]);
    for (const wall of walls) grid.stampFootprint(wall);
    const system = new StuckSystem(RULE, new ReachQuery());
    const window = STUCK_DETECTION.windowSeconds * config.tickRate;
    // It stands still in the pocket: stuck once the window has passed.
    for (let step = 0; step <= window; step += 1) {
      system.update({ state: chase.state, logger });
      chase.state.advanceTick();
    }

    const way = chase.chaser.getComponent(ChaseWatch).waypoint;
    // The nearest open cell outside the walls, on the target's side: (46.25, 21.25).
    expect(way).toEqual({ x: 46.25, y: 21.25 });
  });

  it('is deterministic: the same chase hashes the same at every second, detours included', () => {
    const hashes = () => {
      const chase = riftChase(() => [new StuckSystem(RULE, new ReachQuery())]);
      const hasher = new StateHasher();
      const seen: number[] = [];
      for (let second = 0; second < 30; second += 1) {
        chase.run(config.tickRate);
        seen.push(hasher.hash(chase.state));
      }
      expect(chase.detours()).toBeGreaterThan(0);
      return seen;
    };

    expect(hashes()).toEqual(hashes());
  });

  it('plans at most maxPlansPerTick a tick; a unit past the budget stays due and plans on a later tick (11 §6)', () => {
    const chase = riftChase(() => []);
    // Two more chasers beside the first, all standing still in front of the rift.
    const others = [18, 22].map((y) => {
      const unit = chase.factory.create('light-mob', 'light-minion', {
        team: 'light',
        position: { x: 40, y },
      });
      chase.state.entities.add(unit);
      chase.state.entities.setAttackTarget(unit.id, chase.target.id);
      return unit;
    });
    const chasers = [chase.chaser, ...others];
    const system = new StuckSystem({ ...RULE, maxPlansPerTick: 1 }, new ReachQuery());
    const window = STUCK_DETECTION.windowSeconds * config.tickRate;
    const detouring: number[] = [];
    const due: number[] = [];
    for (let tick = 0; tick <= window + 3; tick += 1) {
      system.update({ state: chase.state, logger });
      chase.state.advanceTick();
      detouring.push(chasers.filter((unit) => unit.getComponent(ChaseWatch).waypoint).length);
      due.push(chasers.filter((unit) => unit.getComponent(ChaseWatch).isPlanDue).length);
    }

    // All three are stuck on the same tick; one plan a tick serves them over three ticks.
    expect(detouring.slice(window - 1, window + 3)).toEqual([0, 1, 2, 3]);
    expect(due.slice(window - 1, window + 3)).toEqual([0, 2, 1, 0]);
  });
});
