import {
  createDefaultGameConfig,
  type EntitySnapshot,
  type GameEventMap,
  type InputIntent,
  NullLogger,
  Simulation,
  type Snapshot,
} from '@eternalus/core';
import { describe, expect, it } from 'vitest';

import type { BridgeEventMap } from '../bridge/events';
import { TypedEventBus } from '../bridge/TypedEventBus';
import { withFirstTickHit } from './__fixtures__/withFirstTickHit';
import { type PlayerChoice, withPlayer } from './__fixtures__/withPlayer';
import { Camera } from './engine/Camera';
import { FakeFrameScheduler } from './engine/loop/FakeFrameScheduler';
import { RecordingRenderer } from './engine/render/RecordingRenderer';
import { Match } from './Match';
import { FOLLOW_VIEW_HEIGHT, FOLLOW_VIEW_WIDTH } from './Match.constants';
import type { IntentSource, MatchSimulation } from './Match.types';
import { HUD_PUBLISH_EVERY_TICKS } from './MatchBridge.constants';
import { prepareMatchWorld } from './prepareMatchWorld';
import { HEALTH_BAR_FILL_COLORS } from './views/HealthBarView.constants';
import type { HealthBarSide } from './views/HealthBarView.types';
import { LEGEND_OUTLINE_COLOR } from './views/entityViews.constants';

const SEED = 1;
const PLAYER: PlayerChoice = { legend: 'warrior', team: 'light' };

/** The most ticks the test waits for the player's first hit to land (10 s). */
const MAX_FIGHT_TICKS = 300;

/** A player who never touches the controls: the test sends its commands to the simulation. */
const IDLE: IntentSource = {
  read: (): InputIntent => ({ move: { x: 0, y: 0 }, aim: null, triggered: [] }),
};

/** A match on seed 1's world, no countdown, whose player is a Light Warrior. */
const setUp = (wrap: (simulation: Simulation) => MatchSimulation = (simulation) => simulation) => {
  const config = createDefaultGameConfig({ match: { countdownSeconds: 0 } });
  const world = prepareMatchWorld(config, SEED);
  const simulation = new Simulation({
    seed: SEED,
    logger: new NullLogger(),
    ...withPlayer(config, PLAYER),
    map: world.map,
  });
  const renderer = new RecordingRenderer();
  const match = new Match({
    simulation: wrap(simulation),
    world,
    tickRate: config.tickRate,
    scheduler: new FakeFrameScheduler(),
    renderer,
    camera: new Camera({ x: 0, y: 0 }, FOLLOW_VIEW_WIDTH, FOLLOW_VIEW_HEIGHT),
    input: IDLE,
    logger: new NullLogger(),
    abilities: [],
    observer: { crashed: () => undefined, ended: () => undefined },
    bridge: {
      bus: new TypedEventBus<BridgeEventMap>(),
      publishEveryTicks: HUD_PUBLISH_EVERY_TICKS,
      captureKinds: [],
    },
  });
  match.resize(1280, 720, 1);
  return { match, simulation, renderer };
};

/** How many health bars of `side` the last frame filled. */
const barsDrawn = (renderer: RecordingRenderer, side: HealthBarSide): number =>
  renderer.calls.filter(
    (call) => call.op === 'fillPolygon' && call.args[1] === HEALTH_BAR_FILL_COLORS[side],
  ).length;

/** After the first step, the first dark Legend hits the player for 1. */
const darkLegendHitsPlayer = ({
  entities,
  match,
}: Snapshot): GameEventMap['damage-applied'] | undefined => {
  const attacker = entities.find(({ team, family }) => team === 'dark' && family === 'legend');
  if (attacker === undefined || match.humanLegendId === null) return undefined;
  return {
    targetId: match.humanLegendId,
    amount: 1,
    absorbed: 0,
    source: { attackerId: attacker.id, kind: 'weapon', definitionId: 'test-weapon' },
  };
};

/**
 * `simulation` whose snapshots mark every Legend but the player hidden, as Veil would (DEC-266).
 * Only the snapshot changes; the simulation plays on as it is.
 */
const withOthersHidden = (simulation: Simulation): MatchSimulation => ({
  get tick() {
    return simulation.tick;
  },
  step: () => {
    simulation.step();
  },
  snapshot: () => {
    const snapshot = simulation.snapshot();
    const hide = (entity: EntitySnapshot): EntitySnapshot =>
      entity.family === 'legend' && entity.id !== snapshot.match.humanLegendId
        ? { ...entity, isHidden: true }
        : entity;
    return { ...snapshot, entities: snapshot.entities.map(hide) };
  },
  enqueueCommand: (command) => {
    simulation.enqueueCommand(command);
  },
  on: (type, handler) => simulation.on(type, handler),
});

describe('Match hidden units: the viewer decides what a hidden unit shows (DEC-266)', () => {
  it("fades the player's hidden ally and leaves the hidden enemy out", () => {
    const { match, simulation, renderer } = setUp(withOthersHidden);
    const at = match.snapshot.entities.find(({ id }) => id === match.playerEntityId)?.transform;
    if (at === null || at === undefined) throw new Error('No player');
    for (const team of ['light', 'dark'] as const) {
      simulation.enqueueCommand({
        type: 'dev-spawn',
        kind: 'warrior',
        definitionId: 'warrior',
        team,
        at: { x: at.x, y: at.y + 3 },
        count: 1,
      });
    }
    match.tick();
    const hidden = match.snapshot.entities.filter(({ isHidden }) => isHidden === true);
    expect(hidden.map(({ team }) => team).sort()).toEqual(['dark', 'light']);

    match.render(0);

    // The light ally fades, body and mini map dot (no cue, no bar yet); the dark one is not drawn:
    // two Legend bodies (the player's and the ally's), not three.
    expect(renderer.calls.filter(({ op }) => op === 'withOpacity')).toHaveLength(2);
    const bodies = renderer.calls.filter(
      (call) => call.op === 'drawWorldGlyph' && call.args[2] === LEGEND_OUTLINE_COLOR,
    );
    expect(bodies).toHaveLength(2);
    match.destroy();
  });
});

describe('Match health bars (DEC-195)', () => {
  it("shows an enemy Legend's bar once the player's attack hurts it, never the player's own", () => {
    // A dark Warrior spawned next to the player (no controller, so it never attacks first).
    const { match, simulation, renderer } = setUp();
    const player = match.snapshot.entities.find(({ id }) => id === match.playerEntityId);
    const at = player?.transform;
    if (player === undefined || at === null || at === undefined) throw new Error('No player');
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'dark',
      at: { x: at.x + at.radius + 0.5, y: at.y },
      count: 1,
    });
    match.tick();
    const enemy = (): EntitySnapshot | undefined =>
      match.snapshot.entities.find(({ team, family }) => team === 'dark' && family === 'legend');
    const enemyId = enemy()?.id;
    if (enemyId === undefined) throw new Error('No enemy spawned');

    match.render(0);
    expect(barsDrawn(renderer, 'enemy')).toBe(0);

    simulation.enqueueCommand({ type: 'attack-target', actorId: player.id, targetId: enemyId });
    let ticks = 0;
    const isHurt = () => (enemy()?.health?.current ?? 0) < (enemy()?.health?.max ?? 0);
    while (!isHurt() && ticks < MAX_FIGHT_TICKS) {
      match.tick();
      ticks += 1;
    }
    expect(isHurt()).toBe(true);

    renderer.calls.length = 0;
    match.render(0);
    expect(barsDrawn(renderer, 'enemy')).toBe(1);
    // The player fought too (its hit landed on a unit), but the HUD shows its health, not a bar.
    expect(barsDrawn(renderer, 'ally')).toBe(0);
    match.destroy();
  });

  it("gives a unit that hits on the very first tick its bar, because the first snapshot's units count", () => {
    const { match, simulation, renderer } = setUp((simulation) =>
      withFirstTickHit(simulation, darkLegendHitsPlayer),
    );
    const at = match.snapshot.entities.find(({ id }) => id === match.playerEntityId)?.transform;
    if (at === null || at === undefined) throw new Error('No player');
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'dark',
      at: { x: at.x + at.radius + 0.5, y: at.y },
      count: 1,
    });

    match.tick();
    match.render(0);

    // The hit's target is the player, whose own bar never shows; the bar is the attacker's.
    expect(barsDrawn(renderer, 'enemy')).toBe(1);
    expect(barsDrawn(renderer, 'ally')).toBe(0);
    match.destroy();
  });
});
