import { createDefaultGameConfig, NullLogger, Simulation } from '@eternalus/core';
import { describe, expect, it, vi } from 'vitest';

import type { BridgeEventMap } from '../bridge/events';
import { TypedEventBus } from '../bridge/TypedEventBus';
import { withPlayer } from './__fixtures__/withPlayer';
import { createBrowserDuelMatch } from './createBrowserDuelMatch';
import { FakeDuelLink } from './duel/FakeDuelLink';
import { NEUTRAL_INTENT } from './duel/RemoteIntentSender.constants';
import { FakeSessionClock } from './engine/time/FakeSessionClock';
import { FakeBrowserTarget } from './FakeBrowserTarget';
import { FakeViewportCanvas } from './FakeViewportCanvas';
import { MS_PER_SECOND } from './Match.constants';
import type { MatchObserver } from './Match.types';
import type { MatchViewport } from './MatchViewport.types';
import { prepareMatchWorld } from './prepareMatchWorld';
import type { DuelMatchRequest } from './SessionController.types';
import { SHIPPED_SPRITE_WIDTHS } from './__fixtures__/spriteWidths';

const CONFIG = createDefaultGameConfig();

function setUp(canvas = new FakeViewportCanvas()) {
  /** How often the match asked the system for reduced motion. */
  const motion = { reads: 0 };
  const window = new FakeBrowserTarget();
  const document = new FakeBrowserTarget();
  const factory = createBrowserDuelMatch({
    window,
    document,
    gameConfig: CONFIG,
    legendSpriteWidths: SHIPPED_SPRITE_WIDTHS,
    bus: new TypedEventBus<BridgeEventMap>(),
    settings: { bindings: null, castMode: null, current: null },
    prefersReducedMotion: () => {
      motion.reads += 1;
      return false;
    },
    clock: new FakeSessionClock(),
    sinks: [],
  });
  const viewport: MatchViewport = {
    canvas,
    chrome: {
      onDeveloperRoofsChanged: () => undefined,
      onExplorerChanged: () => undefined,
      setOverview: () => undefined,
    },
    isExplorerShown: false,
  };
  const world = prepareMatchWorld(CONFIG, 1);
  const snapshot = new Simulation({
    seed: 1,
    logger: new NullLogger(),
    ...withPlayer(CONFIG, { legend: 'warrior', team: 'light' }),
    map: world.map,
    mapObjects: world.mapObjects,
  }).snapshot();
  const link = new FakeDuelLink(snapshot.match.humanLegendId ?? 'none', snapshot);
  const request: DuelMatchRequest = {
    world,
    captureKinds: ['capture-point', 'cathedral'],
    link,
    observer: { crashed: () => undefined, ended: () => undefined },
  };
  const listeners = (): number =>
    window.listenerCount() + document.listenerCount() + canvas.listenerCount();
  return { window, factory, viewport, request, link, listeners, motion };
}

describe('createBrowserDuelMatch', () => {
  it('sends a neutral intent when the match is paused, since no tick will send the release', () => {
    const { window, factory, viewport, request, link } = setUp();
    const running = factory(request, viewport);
    window.runFrame(0);
    const before = link.intents.length;

    running.setPaused(true);

    expect(link.intents.length).toBe(before + 1);
    expect(link.intents.at(-1)).toEqual(NEUTRAL_INTENT);
  });

  it('throws for a canvas without a 2D context and leaves nothing behind', () => {
    const { window, factory, viewport, request, listeners } = setUp(
      new FakeViewportCanvas(1280, 720, null),
    );

    expect(() => factory(request, viewport)).toThrow('cannot draw on a 2D canvas');

    expect(listeners()).toBe(0);
    expect(window.pendingFrames).toBe(0);
  });

  it("hands a crash of the Duel's loop to the request's observer", () => {
    const { window, factory, viewport, request, link } = setUp();
    const crashed = vi.fn<MatchObserver['crashed']>();
    const error = new Error('no snapshot');
    factory({ ...request, observer: { crashed, ended: () => undefined } }, viewport);
    window.runFrame(0);
    window.runFrame(MS_PER_SECOND / CONFIG.tickRate);
    vi.spyOn(link, 'latestSnapshot').mockImplementation(() => {
      throw error;
    });

    window.runFrame((2 * MS_PER_SECOND) / CONFIG.tickRate);

    expect(crashed).toHaveBeenCalledTimes(1);
    expect(crashed.mock.calls[0]?.[0].error).toBe(error);
    expect(window.pendingFrames).toBe(0);
  });

  it('gives the match the settings readers: the drawn frame asks for reduced motion (DEC-410)', () => {
    const { window, factory, viewport, request, motion } = setUp();
    const running = factory(request, viewport);

    window.runFrame(0);
    window.runFrame(MS_PER_SECOND / CONFIG.tickRate);

    expect(motion.reads).toBeGreaterThan(0);
    running.destroy();
  });

  it('sends an intent per tick on the browser frames, reports no evidence and cleans up', () => {
    const { window, factory, viewport, request, link, listeners } = setUp();

    const running = factory(request, viewport);
    for (let frame = 0; frame <= 3; frame += 1) {
      window.runFrame((frame * MS_PER_SECOND) / CONFIG.tickRate);
    }

    expect(link.intents.length).toBeGreaterThanOrEqual(3);
    expect(running.evidence()).toBeNull();
    running.destroy();
    expect(listeners()).toBe(0);
    expect(window.pendingFrames).toBe(0);
  });
});
