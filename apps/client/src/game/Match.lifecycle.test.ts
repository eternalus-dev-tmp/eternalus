import {
  createDefaultGameConfig,
  type GameConfig,
  type InputIntent,
  type Logger,
  MemoryLogger,
  NullLogger,
  type RosterSlot,
  Simulation,
} from '@eternalus/core';
import { describe, expect, it, vi } from 'vitest';

import { matchResultFixture } from '../bridge/__fixtures__/matchResultFixtures';
import type { BridgeEventMap, MatchClock } from '../bridge/events';
import { TypedEventBus } from '../bridge/TypedEventBus';
import { shapesOf } from './__fixtures__/sheetShapes';
import { sheetsFor } from './__fixtures__/sheetsFor';
import { SHIPPED_SPRITE_WIDTHS } from './__fixtures__/spriteWidths';
import { type PlayerChoice, withPlayer } from './__fixtures__/withPlayer';
import { Camera } from './engine/Camera';
import { FakeFrameScheduler } from './engine/loop/FakeFrameScheduler';
import { RecordingRenderer } from './engine/render/RecordingRenderer';
import { Match } from './Match';
import { FOLLOW_VIEW_HEIGHT, FOLLOW_VIEW_WIDTH, MS_PER_SECOND } from './Match.constants';
import type { MatchObserver, PreparedWorld } from './Match.types';
import { HUD_PUBLISH_EVERY_TICKS } from './MatchBridge.constants';
import { prepareMatchWorld } from './prepareMatchWorld';

const CONFIG = createDefaultGameConfig();
const TICK_MS = MS_PER_SECOND / CONFIG.tickRate;
const STILL: InputIntent = { move: { x: 0, y: 0 }, aim: null, triggered: [] };
const PLAYER: PlayerChoice = { legend: 'magus', team: 'dark' };
const WARRIOR: PlayerChoice = { legend: 'warrior', team: 'light' };

/** Freezes `value` and everything inside it, so any write to the world throws. */
function deepFreeze<T>(value: T): T {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

/**
 * What a test match on `world` is built from. Its `match-clock` publishes go to `clocks`, `on`
 * watches its simulation subscriptions and `dropped` lists the event type of each one it dropped.
 */
function matchDeps(
  world: PreparedWorld = prepareMatchWorld(CONFIG, 1),
  player: PlayerChoice = PLAYER,
  simulationLogger: Logger = new NullLogger(),
  bots: readonly RosterSlot[] = [],
) {
  const bus = new TypedEventBus<BridgeEventMap>();
  const clocks: MatchClock[] = [];
  bus.on('match-clock', (clock) => clocks.push(clock));
  const simulation = new Simulation({
    ...withPlayer(CONFIG, player, bots),
    seed: 1,
    logger: simulationLogger,
    map: world.map,
  });
  const dropped: string[] = [];
  const subscribe = simulation.on.bind(simulation);
  const on = vi.spyOn(simulation, 'on').mockImplementation((type, handler) => {
    const unsubscribe = subscribe(type, handler);
    return () => {
      dropped.push(type);
      unsubscribe();
    };
  });
  const deps = {
    simulation,
    world,
    tickRate: CONFIG.tickRate,
    scheduler: new FakeFrameScheduler(),
    renderer: new RecordingRenderer(),
    camera: new Camera({ x: 0, y: 0 }, FOLLOW_VIEW_WIDTH, FOLLOW_VIEW_HEIGHT),
    input: { read: () => STILL },
    logger: new NullLogger(),
    abilities: [],
    observer: {
      crashed: vi.fn<MatchObserver['crashed']>(),
      ended: vi.fn<MatchObserver['ended']>(),
    },
    bridge: { bus, publishEveryTicks: HUD_PUBLISH_EVERY_TICKS, captureKinds: [] },
  };
  return { deps, clocks, on, dropped };
}

/** A match on `world`, sized to a 1280 × 720 canvas. */
function build(world?: PreparedWorld) {
  const { deps, clocks, dropped, on } = matchDeps(world);
  const match = new Match(deps);
  match.resize(1280, 720, 1);
  return {
    match,
    simulation: deps.simulation,
    scheduler: deps.scheduler,
    bus: deps.bridge.bus,
    renderer: deps.renderer,
    clocks,
    dropped,
    on,
  };
}

describe('Match lifecycle', () => {
  it('cannot be built on a map without a Stronghold for the player team: its simulation throws first', () => {
    const world = prepareMatchWorld(CONFIG, 1);
    const { map } = world;
    const withoutLight = {
      ...map,
      features: map.features.filter((feature) => feature.team !== 'light'),
    };

    // Core spawns the human slot, a Rover, at its team's Stronghold, so no simulation exists to build on.
    expect(() => matchDeps({ ...world, map: withoutLight }, WARRIOR)).toThrow(
      "The map has no light Stronghold for the human's Legend.",
    );
  });

  it('logs ERROR core.match naming the class id and the reason when the human slot cannot spawn, and has no player', () => {
    const logger = new MemoryLogger();
    const stale: PlayerChoice = { legend: 'stale-class', team: 'dark' };
    const world = prepareMatchWorld(CONFIG, 1);
    const { deps } = matchDeps(world, stale, logger);
    const match = new Match(deps);
    const { map } = world;
    const view = deps.camera.visibleArea(map.width, map.height);

    match.tick();

    const errors = logger.records.filter((record) => record.severityText === 'ERROR');
    expect(errors.map(({ scope, attributes }) => [scope, attributes])).toEqual([
      ['core.match', { definitionId: 'stale-class', reason: 'unknown-definition' }],
    ]);
    expect(errors[0]?.body).toContain('"stale-class"');
    expect(errors[0]?.body).toContain('unknown-definition');
    expect(match.playerEntityId).toBeNull();
    // With no Legend to follow, the camera starts on the middle of the map.
    expect(view.x + view.width / 2).toBeCloseTo(map.width / 2);
    expect(view.y + view.height / 2).toBeCloseTo(map.height / 2);
  });

  it('logs no error when the human slot spawns, nor for a rejected command that is not the human slot', () => {
    const logger = new MemoryLogger();
    const { deps } = matchDeps(undefined, PLAYER, logger);
    const match = new Match(deps);
    deps.simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'stale-class',
      definitionId: 'stale-class',
      team: 'dark',
      at: { x: 0, y: 0 },
      count: 1,
    });

    match.tick();

    expect(match.playerEntityId).not.toBeNull();
    expect(logger.records.filter((record) => record.severityText === 'ERROR')).toEqual([]);
  });

  // DEC-149 (7): the player's Legend is the one core spawns from the roster's human slot, never a
  // bot of the same class and team. Core reports its id, so `Match` knows it before any tick.
  it('adopts its own spawn, never a roster bot of the same class and team (DEC-149)', () => {
    const world = prepareMatchWorld(CONFIG, 1);
    const bot: RosterSlot = {
      pilot: 'bot',
      team: PLAYER.team,
      definitionId: PLAYER.legend,
      role: 'laner',
      difficulty: 'normal',
    };
    const { map, mapObjects } = world;
    const simulationOf = (options: { config: GameConfig; roster: readonly RosterSlot[] }) =>
      new Simulation({ ...options, seed: 1, logger: new NullLogger(), map, mapObjects });
    const twinIds = (simulation: Simulation) =>
      simulation
        .snapshot()
        .entities.filter(({ kind, team }) => kind === PLAYER.legend && team === PLAYER.team)
        .map(({ id }) => id);
    // The same build without the human slot spawns the roster bot alone, so this is the bot's id.
    const bots = twinIds(simulationOf({ config: CONFIG, roster: [bot] }));
    const simulation = simulationOf(withPlayer(CONFIG, PLAYER, [bot]));
    const match = new Match({ ...matchDeps(world).deps, simulation });
    const twins = twinIds(simulation);

    expect(bots).toHaveLength(1);
    expect(twins).toHaveLength(2);
    expect(twins.filter((id) => id !== match.playerEntityId)).toEqual(bots);
  });

  it('hands a throw from a tick to the observer with the tick, and its loop stops (DEC-106)', () => {
    const { deps } = matchDeps();
    const match = new Match(deps);
    const error = new Error('step failed');
    match.start();
    deps.scheduler.advance(0);
    deps.scheduler.advance(TICK_MS);
    vi.spyOn(deps.simulation, 'step').mockImplementation(() => {
      throw error;
    });

    deps.scheduler.advance(TICK_MS);

    expect(deps.observer.crashed.mock.calls).toEqual([[{ error, tick: 1 }]]);
    expect(deps.scheduler.hasPendingFrame).toBe(false);
  });

  it('tells its owner once, after the tick whose step ended the match, and runs on (DEC-92)', () => {
    const { deps, on } = matchDeps();
    const match = new Match(deps);
    const ended = on.mock.calls.find(([type]) => type === 'match-ended')?.[1];
    match.start();
    deps.scheduler.advance(0);
    deps.scheduler.advance(TICK_MS);
    expect(deps.observer.ended).not.toHaveBeenCalled();

    // Core emits `match-ended` inside the step; the bridge publishes it after that tick.
    ended?.({ result: matchResultFixture() });
    expect(deps.observer.ended).not.toHaveBeenCalled();
    deps.scheduler.runFrames(3, TICK_MS);

    expect(deps.observer.ended).toHaveBeenCalledTimes(1);
    expect(deps.simulation.tick).toBe(4);
    expect(deps.scheduler.hasPendingFrame).toBe(true);
  });

  it('never tells its owner once destroyed, even when the end came on its last tick', () => {
    const { deps, on } = matchDeps();
    const match = new Match(deps);
    const ended = on.mock.calls.find(([type]) => type === 'match-ended')?.[1];
    match.start();
    deps.scheduler.advance(0);

    ended?.({ result: matchResultFixture() });
    match.destroy();
    deps.scheduler.runFrames(3, TICK_MS);

    expect(deps.observer.ended).not.toHaveBeenCalled();
  });

  it('runs whole ticks from the loop: 100 ms of frames is 3 ticks', () => {
    const { match, simulation, scheduler } = build();
    match.start();
    scheduler.advance(0);

    scheduler.runFrames(5, 20);

    expect(simulation.tick).toBe(3);
  });

  it('publishes once before the first frame, then on the bridge cadence', () => {
    const { match, simulation, scheduler, clocks } = build();
    match.start();
    expect(clocks).toEqual([{ tick: 0, seconds: 0, countdown: 10 }]);

    scheduler.advance(0);
    scheduler.runFrames(30, TICK_MS);

    expect(simulation.tick).toBe(30);
    expect(clocks.map((clock) => clock.tick)).toEqual([0, 6, 12, 18, 24, 30]);
  });

  it("shows each structure tile with its real structure's health from the start (DEC-212)", () => {
    const { deps } = matchDeps();
    const published: BridgeEventMap['structure-state'][] = [];
    deps.bridge.bus.on('structure-state', (event) => published.push(event));
    new Match(deps).start();
    const live = new Map(
      deps.simulation
        .snapshot()
        .entities.flatMap(({ mapFeatureId, health }) =>
          mapFeatureId === undefined || health === null ? [] : [[mapFeatureId, health] as const],
        ),
    );
    const shown = published[0]?.structures ?? [];

    expect(shown.filter(({ health }) => health !== null).length).toBeGreaterThan(0);
    for (const { structureId, health } of shown) {
      expect(health).toEqual(live.get(structureId) ?? null);
    }
  });

  it('plays the same way twice for the same seed and intents (deterministic)', () => {
    const play = (): number => {
      let move = { x: 1, y: 0 };
      const input = { read: (): InputIntent => ({ move, aim: null, triggered: [] }) };
      const match = new Match({ ...matchDeps().deps, input });
      match.resize(1280, 720, 1);
      for (let tick = 0; tick < 300; tick += 1) {
        move = tick < 150 ? { x: 1, y: 0 } : { x: 0, y: 1 };
        match.tick();
      }
      const player = match.snapshot.entities.find((entity) => entity.id === match.playerEntityId);
      return player?.transform?.x ?? Number.NaN;
    };

    expect(play()).toBe(play());
  });

  it('runs two matches on one frozen world, each with its own player Legend', () => {
    const world = deepFreeze(prepareMatchWorld(CONFIG, 1));
    for (const { match, scheduler } of [build(world), build(world)]) {
      match.start();
      scheduler.advance(0);
      scheduler.runFrames(10, TICK_MS);
      const legends = match.snapshot.entities.filter(
        (entity) => entity.family === 'legend' && entity.team === 'dark',
      );
      expect(legends.map((entity) => entity.kind)).toEqual(['magus']);
      match.destroy();
    }
  });

  it('pauses without simulating the paused time, then ticks again', () => {
    const { match, simulation, scheduler } = build();
    match.start();
    scheduler.advance(0);
    scheduler.runFrames(3, TICK_MS);
    expect(simulation.tick).toBe(3);

    match.setPaused(true);
    expect(scheduler.hasPendingFrame).toBe(false);
    scheduler.runFrames(30, TICK_MS);
    expect(simulation.tick).toBe(3);

    match.setPaused(false);
    expect(scheduler.hasPendingFrame).toBe(true);
    scheduler.advance(5 * MS_PER_SECOND);
    expect(simulation.tick).toBe(3);
    scheduler.runFrames(3, TICK_MS);
    expect(simulation.tick).toBe(6);
  });

  it("publishes the minimap as shown on start, so a new match resets the last one's hidden state", () => {
    const { match, bus } = build();
    const shown: boolean[] = [];
    bus.on('minimap-visibility', ({ isShown }) => shown.push(isShown));

    match.start();

    expect(shown).toEqual([true]);
  });

  it('repaints the canvas when the minimap is toggled while paused, without ticking', () => {
    const { match, simulation, scheduler, renderer } = build();
    match.start();
    scheduler.advance(0);
    scheduler.runFrames(3, TICK_MS);
    match.setPaused(true);
    const drawn = (): number => renderer.calls.filter((call) => call.op === 'clear').length;
    const before = drawn();

    match.controls.toggleMiniMap();

    expect(drawn()).toBe(before + 1);
    expect(simulation.tick).toBe(3);
  });

  it('stops the loop and its subscriptions on destroy: 0 scheduled frames, 0 listeners', () => {
    const { match, scheduler, simulation, dropped, on } = build();
    match.start();

    match.destroy();
    scheduler.advance(1000);

    expect(scheduler.hasPendingFrame).toBe(false);
    expect(simulation.tick).toBe(0);
    // The health bars' two subscriptions (DEC-195), the Legend bodies' `entity-removed` (DEC-295),
    // the damage numbers' `damage-applied` (DEC-410), the cut-scene's `greater-boss-summoned` and
    // the bridge's `match-ended`; each is dropped once, the cut-scene's before the Legend bodies'.
    expect(on.mock.calls.map(([type]) => type)).toEqual([
      'damage-applied',
      'entity-removed',
      'entity-removed',
      'damage-applied',
      'greater-boss-summoned',
      'match-ended',
    ]);
    expect(dropped).toEqual([
      'damage-applied',
      'entity-removed',
      'greater-boss-summoned',
      'entity-removed',
      'damage-applied',
      'match-ended',
    ]);
  });

  it("drops the sprites' listener too on destroy, when the player has a sprite sheet", () => {
    const { deps, dropped, on } = matchDeps();
    const match = new Match({
      ...deps,
      legendSheets: sheetsFor('knight'),
      legendSpriteWidths: SHIPPED_SPRITE_WIDTHS,
      renderer: new RecordingRenderer(shapesOf('knight-sprites')),
    });
    match.start();

    match.destroy();

    // The sprites' `damage-applied` listener (DEC-378) joins the health bars' two, the Legend
    // bodies' `entity-removed`, the damage numbers' `damage-applied` (DEC-410), the cut-scene's
    // `greater-boss-summoned` and the bridge's `match-ended`; each is dropped once, the
    // cut-scene's before the Legend bodies'.
    const added = [
      'damage-applied',
      'damage-applied',
      'entity-removed',
      'entity-removed',
      'damage-applied',
      'greater-boss-summoned',
      'match-ended',
    ];
    const removed = [
      'damage-applied',
      'damage-applied',
      'entity-removed',
      'greater-boss-summoned',
      'entity-removed',
      'damage-applied',
      'match-ended',
    ];
    expect(on.mock.calls.map(([type]) => type)).toEqual(added);
    expect(dropped).toEqual(removed);
  });

  it('adds one sprite listener for all the Legends in the match, and drops it on destroy', () => {
    const bots: readonly RosterSlot[] = [
      {
        pilot: 'bot',
        team: 'dark',
        definitionId: 'warrior',
        role: 'laner',
        difficulty: 'normal',
        specId: 'knight',
      },
      {
        pilot: 'bot',
        team: 'light',
        definitionId: 'sentinel',
        role: 'rover',
        difficulty: 'rover',
        specId: 'juggernaut',
      },
    ];
    const oracle: PlayerChoice = { ...PLAYER, specId: 'oracle' };
    const { deps, dropped, on } = matchDeps(undefined, oracle, new NullLogger(), bots);
    const match = new Match({
      ...deps,
      legendSheets: sheetsFor('oracle', 'knight', 'juggernaut'),
      legendSpriteWidths: SHIPPED_SPRITE_WIDTHS,
      renderer: new RecordingRenderer(
        shapesOf('oracle-sprites', 'knight-sprites', 'juggernaut-sprites'),
      ),
    });
    match.start();
    deps.scheduler.advance(0);
    deps.scheduler.runFrames(3, TICK_MS);

    match.destroy();

    // Three Legends with sprites, one sprites' `damage-applied` listener (DEC-378), next to the
    // damage numbers' own (DEC-410) and the cut-scene's; each listener is dropped once.
    const added = [
      'damage-applied',
      'damage-applied',
      'entity-removed',
      'entity-removed',
      'damage-applied',
      'greater-boss-summoned',
      'match-ended',
    ];
    const removed = [
      'damage-applied',
      'damage-applied',
      'entity-removed',
      'greater-boss-summoned',
      'entity-removed',
      'damage-applied',
      'match-ended',
    ];
    expect(match.snapshot.entities.filter(({ specId }) => specId !== undefined)).toHaveLength(3);
    expect(on.mock.calls.map(([type]) => type)).toEqual(added);
    expect(dropped).toEqual(removed);
  });
});
