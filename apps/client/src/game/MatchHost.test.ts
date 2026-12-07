import { describe, expect, it, vi } from 'vitest';

import type { BridgeEventMap } from '../bridge/events';
import { TypedEventBus } from '../bridge/TypedEventBus';
import { fakeMatchEvidence } from '../data/logging/__fixtures__/errorReports';
import { fakeKeyEvent } from './engine/input/fakeKeyEvent';
import { KeyboardDevice } from './engine/input/KeyboardDevice';
import { MouseDevice } from './engine/input/MouseDevice';
import { DeveloperMenuController } from './DeveloperMenuController';
import { FakeBrowserTarget } from './FakeBrowserTarget';
import { FakeViewportCanvas } from './FakeViewportCanvas';
import { InputMapper } from './input/InputMapper';
import { PRESETS } from './input/keybindings';
import { MatchHost } from './MatchHost';
import { KEY_ZOOM_STEP } from './MatchHost.constants';
import { settingsWithDefaults } from './settings/settingsState';

/** A host over fakes, with a stub match and adapters that log their calls in order. */
function setUp(
  options: { readonly isStartThrowing?: boolean; readonly isDeveloperMenuEnabled?: boolean } = {},
) {
  const window = new FakeBrowserTarget();
  window.devicePixelRatio = 2;
  const document = new FakeBrowserTarget();
  const canvas = new FakeViewportCanvas(640, 360);
  const bus = new TypedEventBus<BridgeEventMap>();
  const log: string[] = [];
  // The real controller over the real bus: the key's effect is what the UI would receive.
  const developerMenu = new DeveloperMenuController({
    isEnabled: options.isDeveloperMenuEnabled === true,
    humanLegendId: () => null,
    simulation: { enqueueCommand: vi.fn() },
    bus,
    map: { features: [] },
  });
  const menuStates: BridgeEventMap['developer-menu'][] = [];
  bus.on('developer-menu', (state) => menuStates.push(state));
  const atStart = { windowListeners: 0, canvasListeners: 0, busListeners: 0 };
  const match = {
    start: vi.fn(() => {
      log.push('match.start');
      atStart.windowListeners = window.listenerCount();
      atStart.canvasListeners = canvas.listenerCount();
      atStart.busListeners = bus.listenerCount();
      if (options.isStartThrowing === true) throw new Error('start failed');
    }),
    destroy: vi.fn(() => log.push('match.destroy')),
    resize: vi.fn(),
    setPaused: vi.fn(),
    setCastMode: vi.fn(),
    cancelAim: vi.fn(),
    developerMenu,
    controls: {
      lookAtMinimapPoint: vi.fn(() => false),
      panBy: vi.fn(),
      zoomBy: vi.fn(),
      toggleMiniMap: vi.fn(),
      clickAt: vi.fn(() => false),
      hasDeveloperRoofs: false,
      overview: vi.fn(),
      leaveExplorer: vi.fn(),
      setPointerClaimed: vi.fn(),
    },
  };
  const input = { releaseAll: vi.fn() };
  // The real key lookup over the default bindings, so DEC-105's hotkey is the shipped chord.
  const defaults = new InputMapper(PRESETS.wasd);
  const mapper = { setBindings: vi.fn(), isActionKey: defaults.isActionKey.bind(defaults) };
  const adapters = ['renderer', 'camera'].map((name) => ({
    destroy: vi.fn(() => log.push(`${name}.destroy`)),
  }));
  const evidence = fakeMatchEvidence();
  const chrome = {
    onDeveloperRoofsChanged: vi.fn(),
    onExplorerChanged: vi.fn(),
    setOverview: vi.fn(),
  };
  const host = new MatchHost({
    match,
    viewport: { canvas, chrome, isExplorerShown: false },
    window,
    document,
    keyboard: new KeyboardDevice(() => true),
    mouse: new MouseDevice(),
    input,
    bus,
    mapper,
    adapters,
    evidence: () => evidence,
    currentTick: () => 17,
  });
  const listeners = (): number =>
    window.listenerCount() + document.listenerCount() + canvas.listenerCount();
  return {
    host,
    evidence,
    window,
    document,
    canvas,
    bus,
    log,
    atStart,
    match,
    input,
    mapper,
    chrome,
    listeners,
    menuStates,
  };
}

describe('MatchHost', () => {
  it('sizes the canvas in device pixels, attaches everything, then starts the match', () => {
    const { host, canvas, bus, match, atStart } = setUp();
    const busBefore = bus.listenerCount();
    host.start();

    expect([canvas.width, canvas.height]).toEqual([1280, 720]);
    expect(match.resize).toHaveBeenCalledWith(1280, 720, 2);
    expect(match.start).toHaveBeenCalledTimes(1);
    expect(atStart.windowListeners).toBeGreaterThan(0);
    expect(atStart.canvasListeners).toBeGreaterThan(0);
    // The settings follower and the `cancel-aim` intent follower.
    expect(atStart.busListeners).toBe(busBefore + 2);
  });

  it('attaches the keyboard and the developer hotkey to the window and the mouse to the canvas', () => {
    const { host, window, canvas } = setUp();
    host.start();
    expect(window.listenerCount('keydown')).toBe(2);
    expect(canvas.listenerCount('pointermove')).toBe(1);
  });

  it('resizes again when the window resizes', () => {
    const { host, window, canvas, match } = setUp();
    host.start();
    window.devicePixelRatio = 1;
    window.dispatchEvent(new Event('resize'));
    expect([canvas.width, canvas.height]).toEqual([640, 360]);
    expect(match.resize).toHaveBeenLastCalledWith(640, 360, 1);
  });

  it('releases held input on blur and on a hidden tab, not on a visible one', () => {
    const { host, window, document, input } = setUp();
    host.start();
    window.dispatchEvent(new Event('blur'));
    expect(input.releaseAll).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(input.releaseAll).toHaveBeenCalledTimes(1);
    document.hidden = true;
    document.dispatchEvent(new Event('visibilitychange'));
    expect(input.releaseAll).toHaveBeenCalledTimes(2);
  });

  it("follows the player's bindings from the settings event", () => {
    const { host, bus, mapper } = setUp();
    host.start();
    const settings = { ...settingsWithDefaults(null), bindings: PRESETS.arrows };
    bus.emit('settings', settings);
    expect(mapper.setBindings).toHaveBeenCalledWith(PRESETS.arrows);
  });

  it('sets the cast mode from the settings event and cancels the aim on cancel-aim', () => {
    const { host, bus, match } = setUp();
    host.start();

    bus.emit('settings', {
      ...settingsWithDefaults(null),
      gameplay: { castMode: 'aim-then-click' },
    });
    bus.emit('ui-intent', { kind: 'close-overlay' });
    expect(match.cancelAim).not.toHaveBeenCalled();
    bus.emit('ui-intent', { kind: 'cancel-aim' });

    expect(match.setCastMode.mock.calls).toEqual([['aim-then-click']]);
    expect(match.cancelAim).toHaveBeenCalledTimes(1);
  });

  it('stops following cancel-aim once destroyed', () => {
    const { host, bus, match } = setUp();
    host.start();
    host.destroy();

    bus.emit('ui-intent', { kind: 'cancel-aim' });

    expect(match.cancelAim).not.toHaveBeenCalled();
  });

  it('shows, then hides the developer explorer on Ctrl+Shift+F3 and Cmd+Shift+F3 (DEC-105)', () => {
    const { host, window, canvas, chrome } = setUp();
    host.start();
    const ctrlShiftF3 = fakeKeyEvent('keydown', 'F3', { ctrlKey: true, shiftKey: true });

    window.dispatchEvent(ctrlShiftF3);
    expect(canvas.listenerCount('wheel')).toBe(1);
    window.dispatchEvent(fakeKeyEvent('keydown', 'F3', { metaKey: true, shiftKey: true }));

    expect(ctrlShiftF3.defaultPrevented).toBe(true);
    expect(chrome.onExplorerChanged.mock.calls).toEqual([[true], [false]]);
    expect(canvas.listenerCount('wheel')).toBe(0);
  });

  it('zooms one step in on =, and one step out on -, through the match controls', () => {
    const { host, window, match } = setUp();
    host.start();

    const zoomIn = fakeKeyEvent('keydown', 'Equal');
    window.dispatchEvent(zoomIn);
    window.dispatchEvent(fakeKeyEvent('keydown', 'Minus'));
    window.dispatchEvent(fakeKeyEvent('keydown', 'Equal', { repeat: true }));

    expect(zoomIn.defaultPrevented).toBe(true);
    expect(match.controls.zoomBy.mock.calls).toEqual([[KEY_ZOOM_STEP], [1 / KEY_ZOOM_STEP]]);
  });

  it('runs no one-shot action for a key typed into a text field', () => {
    const { host, window, match } = setUp();
    host.start();
    const typed = fakeKeyEvent('keydown', 'Minus', { target: { tagName: 'INPUT' } });

    window.dispatchEvent(typed);
    window.dispatchEvent(fakeKeyEvent('keydown', 'KeyM', { target: { tagName: 'TEXTAREA' } }));

    expect(typed.defaultPrevented).toBe(false);
    expect(match.controls.zoomBy).not.toHaveBeenCalled();
    expect(match.controls.toggleMiniMap).not.toHaveBeenCalled();
  });

  it('toggles the minimap on M, not on a held repeat', () => {
    const { host, window, match } = setUp();
    host.start();

    window.dispatchEvent(fakeKeyEvent('keydown', 'KeyM'));
    window.dispatchEvent(fakeKeyEvent('keydown', 'KeyM', { repeat: true }));

    expect(match.controls.toggleMiniMap).toHaveBeenCalledTimes(1);
  });

  it('opens and closes the developer menu on F1 when it is enabled, not on a held repeat', () => {
    const { host, window, menuStates } = setUp({ isDeveloperMenuEnabled: true });
    host.start();

    const press = fakeKeyEvent('keydown', 'F1');
    window.dispatchEvent(press);
    window.dispatchEvent(fakeKeyEvent('keydown', 'F1', { repeat: true }));
    window.dispatchEvent(fakeKeyEvent('keydown', 'F1'));

    expect(press.defaultPrevented).toBe(true);
    expect(menuStates.map(({ isOpen }) => isOpen)).toEqual([true, false]);
  });

  it('ignores F1 while the developer menu is not enabled', () => {
    const { host, window, menuStates } = setUp();
    host.start();
    window.dispatchEvent(fakeKeyEvent('keydown', 'F1'));
    expect(menuStates).toEqual([]);
  });

  it('ignores F3 without both modifiers, with an extra one, and a held repeat (DEC-105)', () => {
    const { host, window, chrome } = setUp();
    host.start();
    for (const options of [
      {},
      { ctrlKey: true },
      { shiftKey: true },
      { ctrlKey: true, shiftKey: true, altKey: true },
      { ctrlKey: true, shiftKey: true, repeat: true },
    ]) {
      window.dispatchEvent(fakeKeyEvent('keydown', 'F3', options));
    }
    expect(chrome.onExplorerChanged).not.toHaveBeenCalled();
  });

  it('pauses the match and releases held input; resuming releases nothing', () => {
    const { host, match, input } = setUp();
    host.start();
    host.setPaused(true);
    expect(match.setPaused).toHaveBeenLastCalledWith(true);
    expect(input.releaseAll).toHaveBeenCalledTimes(1);
    host.setPaused(false);
    expect(match.setPaused).toHaveBeenLastCalledWith(false);
    expect(input.releaseAll).toHaveBeenCalledTimes(1);
  });

  it('leaves 0 listeners and destroys the match before its adapters, once', () => {
    const { host, bus, log, listeners } = setUp();
    const busBefore = bus.listenerCount();
    host.start();

    host.destroy();
    host.destroy();

    expect(listeners()).toBe(0);
    expect(bus.listenerCount()).toBe(busBefore);
    expect(log).toEqual(['match.start', 'match.destroy', 'renderer.destroy', 'camera.destroy']);
  });

  it('undoes everything and rethrows when the match cannot start', () => {
    const { host, log, listeners } = setUp({ isStartThrowing: true });
    expect(() => {
      host.start();
    }).toThrow('start failed');
    expect(listeners()).toBe(0);
    expect(log).toEqual(['match.start', 'match.destroy', 'renderer.destroy', 'camera.destroy']);
  });

  it('answers currentTick() with the simulation tick', () => {
    const { host } = setUp();

    expect(host.currentTick()).toBe(17);
  });

  it("answers evidence() with its match's evidence, also once destroyed (ADR 0025 §3)", () => {
    const { host, evidence } = setUp();
    host.start();
    expect(host.evidence()).toBe(evidence);

    host.destroy();

    expect(host.evidence()).toBe(evidence);
  });
});
