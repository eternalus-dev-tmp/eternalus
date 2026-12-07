import { expect, it } from 'vitest';

import { createDefaultGameConfig } from './config/defaultGameConfig';
import { damageStepsWithoutLaneProgress } from './combat/__fixtures__/damageSteps';
import { DamagePipeline } from './combat/DamagePipeline';
import { Health } from './components/Health';
import { ThroneRoom } from './components/ThroneRoom';
import { Transform } from './components/Transform';
import { MemoryLogger } from './diagnostics/MemoryLogger';
import { NullLogger } from './diagnostics/NullLogger';
import type { Entity } from './entities/Entity';
import { isUnitFamily } from './entities/unitFamilies';
import { runReplay } from './diagnostics/replay';
import { throneRoomBounds, throneStandingPoint } from './map/buildingPlacement';
import { MapGenerator } from './map/MapGenerator';
import { MapObjectBuilder } from './map/MapObjectBuilder';
import { MapPresentationBuilder } from './map/MapPresentationBuilder';
import { MatchPathfinderFactory } from './map/MatchPathfinderFactory';
import { Simulation } from './Simulation';
import type { GameEventMap } from './state/GameEvents.types';
import type { GameState } from './state/GameState';
import { TWO_LANE_MAP } from './state/__fixtures__/twoLaneMap';

const seed = 7;
const config = createDefaultGameConfig();
const map = new MapGenerator().generate(config, seed);
const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
const build = () => new Simulation({ config, seed, map, mapObjects, logger: new NullLogger() });
/** The simulation's state, for direct damage (tests only). */
const stateOf = (simulation: Simulation): GameState =>
  (simulation as unknown as { readonly state: GameState }).state;
/** Deals entity `id` its whole health as environment damage. */
const demolish = (state: GameState, id: string): void => {
  const health = state.entities.get(id)?.getComponent(Health);
  if (health === undefined) throw new Error('Missing test target');
  new DamagePipeline(damageStepsWithoutLaneProgress()).apply(state, id, health.total, {
    attackerId: null,
    kind: 'environment',
    definitionId: 'sovereign-test',
  });
};

it('builds no sovereign in a Duel', () => {
  const simulation = new Simulation({
    config,
    seed,
    map,
    mapObjects,
    logger: new NullLogger(),
    duel: { killTarget: 2 },
  });
  simulation.step();
  expect(simulation.snapshot().entities.some(({ kind }) => kind === 'monarch')).toBe(false);
});

it('ends the match when a spawned Monarch falls after its BuffTowers', () => {
  const simulation = build();
  const results: GameEventMap['match-ended'][] = [];
  simulation.on('match-ended', (event) => {
    results.push(event);
  });
  simulation.step();
  simulation.step();
  const state = stateOf(simulation);
  const enemies = simulation.snapshot().entities.filter(({ team }) => team === 'dark');
  const monarch = enemies.find(({ kind }) => kind === 'monarch');
  if (monarch === undefined) throw new Error('Missing enemy Monarch');
  demolish(state, monarch.id);
  expect(state.entities.isAlive(monarch.id)).toBe(true);
  for (const { id, kind } of enemies) {
    if (kind === 'buff-tower') demolish(state, id);
  }
  demolish(state, monarch.id);
  simulation.step();
  expect(results.map(({ result: { winner, condition } }) => ({ winner, condition }))).toEqual([
    { winner: 'light', condition: 'objective-lost' },
  ]);
});

it('ends the match on the tick the King dies, applies no later command and logs one rejection (FR-002, HC-S9, HC-S10)', () => {
  const logger = new MemoryLogger();
  const simulation = new Simulation({ config, seed, map, mapObjects, logger });
  simulation.step();
  simulation.step();
  const state = stateOf(simulation);
  const enemies = simulation.snapshot().entities.filter(({ team }) => team === 'dark');
  const monarch = enemies.find(({ kind }) => kind === 'monarch');
  const citadel = map.features.find(({ team, kind }) => team === 'light' && kind === 'stronghold');
  if (monarch === undefined || citadel === undefined) throw new Error('Missing test King');
  const deaths: number[] = [];
  const ends: { readonly tick: number; readonly result: GameEventMap['match-ended']['result'] }[] =
    [];
  const rejected: string[] = [];
  simulation.on('entity-died', ({ entityId }) => {
    if (entityId === monarch.id) deaths.push(state.tick);
  });
  simulation.on('match-ended', ({ result }) => {
    ends.push({ tick: state.tick, result });
  });
  simulation.on('command-rejected', ({ command, reason }) => {
    if (command.type === 'dev-spawn') rejected.push(reason);
  });
  for (const { id, kind } of enemies) {
    if (kind === 'buff-tower') demolish(state, id);
  }
  demolish(state, monarch.id);
  simulation.step();
  for (let step = 0; step < 3; step += 1) {
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'light',
      at: citadel.position,
      count: 1,
    });
    simulation.step();
  }

  expect(deaths).toHaveLength(1);
  expect(ends.map(({ tick, result: { winner } }) => ({ tick, winner }))).toEqual([
    { tick: deaths[0], winner: 'light' },
  ]);
  expect(rejected).toEqual(['match-ended', 'match-ended', 'match-ended']);
  expect(simulation.snapshot().entities.some(({ kind }) => kind === 'warrior')).toBe(false);
  // Bots are rejected through the run-on too (DEC-92); only the first rejection is logged.
  expect(logger.records.filter(({ body }) => body.endsWith(': match-ended'))).toHaveLength(1);
});

it('builds both Kings in their Citadels before any other unit (DEC-435)', () => {
  const simulation = build();
  const kings = () => simulation.snapshot().entities.filter(({ kind }) => kind === 'monarch');
  // When the match is built, before the first tick.
  expect(kings().map(({ team }) => team)).toEqual(['light', 'dark']);
  const { grid } = new MatchPathfinderFactory().create(map, config, mapObjects);
  for (const { team, transform } of kings()) {
    const citadel = map.features.find(
      (feature) => feature.team === team && feature.kind === 'stronghold',
    );
    if (citadel === undefined || transform === null) throw new Error('Missing test Citadel');
    expect(transform.y).toBe(citadel.position.y);
    expect((transform.x - citadel.position.x) * (team === 'light' ? -1 : 1)).toBeGreaterThan(0);
    expect(grid.isWalkableAt(transform.x, transform.y)).toBe(true);
  }
  simulation.step();
  const { state } = simulation as unknown as { readonly state: GameState };
  const units: string[] = [];
  state.entities.forEach(({ family }) => {
    if (isUnitFamily(family)) units.push(family);
  });
  expect(units.length).toBeGreaterThan(2);
  expect(units.slice(0, 2)).toEqual(['sovereign', 'sovereign']);
  const replay = simulation.exportReplay();
  const hash = simulation.hash();
  expect(
    runReplay(
      {
        ...replay,
        checkpoints: [...replay.checkpoints, { tick: simulation.tick, hash }],
      },
      build,
    ),
  ).toEqual({ firstDivergence: null, finalHash: hash });
});

it('gives each King his throne room once, at spawn: the throne point is his spawn position, the box the placed art box (DEC-461, HC-B77 (1))', () => {
  const simulation = build();
  const state = stateOf(simulation);
  const kings: Entity[] = [];
  state.entities.forEach((entity) => {
    if (entity.family === 'sovereign') kings.push(entity);
  });

  expect(kings).toHaveLength(2);
  for (const king of kings) {
    const team = state.entities.teamOf(king.id);
    const citadel = map.features.find(
      (feature) => feature.team === team && feature.kind === 'stronghold',
    );
    if (team === undefined || team === 'neutral' || citadel?.wallBoundary === undefined) {
      throw new Error('Missing test Citadel');
    }
    const room = king.getComponent(ThroneRoom);
    expect(room.throne).toEqual(king.getComponent(Transform).position);
    expect(room.throne).toEqual(throneStandingPoint(citadel, team, citadel.wallBoundary));
    expect(room.bounds).toEqual(throneRoomBounds(citadel, team, citadel.wallBoundary));
    expect(state.entities.throneRoomOf(king.id)).toBe(room);
  }
});

it('builds both Kings with custom systems too: the Kings belong to the map, not the pipeline (DEC-480 (4))', () => {
  const simulation = new Simulation({
    config,
    seed,
    map,
    mapObjects,
    logger: new NullLogger(),
    systems: [],
  });

  expect(
    simulation
      .snapshot()
      .entities.filter(({ kind }) => kind === 'monarch')
      .map(({ team }) => team),
  ).toEqual(['light', 'dark']);
});

it('fails to build a match whose Stronghold has no wall ring, unless it has no Sovereigns (DEC-480 (4))', () => {
  const options = { config, seed, map: TWO_LANE_MAP, logger: new NullLogger() };

  expect(() => new Simulation(options)).toThrow('Missing generated wall arc for stronghold-light');
  const simulation = new Simulation({ ...options, hasSovereigns: false });
  expect(simulation.snapshot().entities.some(({ kind }) => kind === 'monarch')).toBe(false);
  // A test option: the replay does not record it (architecture 15 §7).
  expect(simulation.exportReplay()).not.toHaveProperty('hasSovereigns');
});
