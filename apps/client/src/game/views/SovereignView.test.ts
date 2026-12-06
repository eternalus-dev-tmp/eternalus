import type { EntitySnapshot } from '@eternalus/core';
import { describe, expect, it } from 'vitest';

import { RecordingRenderer } from '../engine/render/RecordingRenderer';
import {
  SOVEREIGN_PALETTE,
  SOVEREIGN_SHIELD_COLOR,
  SOVEREIGN_VISUAL_TOP,
} from './entityViews.constants';
import { SOVEREIGN_PARTS } from './SovereignView.constants';
import { SovereignView } from './SovereignView';

const KING: EntitySnapshot = {
  id: 'king-1',
  kind: 'light-king',
  family: 'sovereign',
  definitionId: 'light-king',
  team: 'light',
  transform: { facing: { x: 1, y: 0 }, x: 10, y: 20, radius: 1 },
  health: { current: 500, max: 500 },
  elevation: null,
  progression: null,
  aether: null,
  area: null,
  capture: null,
  gem: null,
  aura: null,
};

const AT = { x: 10, y: 20 };

const drawKing = (
  entity: EntitySnapshot,
  isVisible: (point: { x: number; y: number }) => boolean = () => true,
): RecordingRenderer => {
  const renderer = new RecordingRenderer();
  new SovereignView(isVisible).draw(
    { facing: { x: 1, y: 0 }, entity, position: AT, isFocused: false, frameTick: 0, time: 0 },
    renderer,
  );
  return renderer;
};

const shieldDrawn = (renderer: RecordingRenderer): boolean =>
  renderer.calls.some(
    (call) =>
      (call.op === 'drawWorldGlyph' || call.op === 'fillPolygon') &&
      call.args[call.op === 'drawWorldGlyph' ? 2 : 1] === SOVEREIGN_SHIELD_COLOR,
  );

describe('SovereignView', () => {
  it('draws every part of the King through the renderer, in his team colours', () => {
    const renderer = drawKing(KING);

    const fills = renderer.calls.filter((call) => call.op === 'fillPolygon');
    expect(fills.map((call) => call.args[1])).toEqual(
      SOVEREIGN_PARTS.map((part) => SOVEREIGN_PALETTE.light[part.color]),
    );
    expect(
      renderer.calls.every((call) => call.op === 'fillPolygon' || call.op === 'strokePath'),
    ).toBe(true);
    const dark = drawKing({ ...KING, team: 'dark' });
    expect(
      dark.calls.some(
        (call) => call.op === 'fillPolygon' && call.args[1] === SOVEREIGN_PALETTE.dark.cloth,
      ),
    ).toBe(true);
  });

  it('stands the figure on his feet: the shapes lie above the position and not below it', () => {
    const renderer = drawKing(KING);

    const ground = renderer.calls.find((call) => call.op === 'fillPolygon');
    const ys = renderer.calls.flatMap((call) =>
      call.op === 'fillPolygon' ? call.args[0].map((point) => point.y) : [],
    );
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(AT.y - SOVEREIGN_VISUAL_TOP - 1);
    expect(Math.max(...ys)).toBeLessThan(AT.y + 1);
    expect(ground).toBeDefined();
  });

  it('draws the shield mark only while isProtected is true', () => {
    expect(shieldDrawn(drawKing({ ...KING, isProtected: true }))).toBe(true);
    expect(shieldDrawn(drawKing({ ...KING, isProtected: false }))).toBe(false);
    expect(shieldDrawn(drawKing(KING))).toBe(false);
  });

  it('draws nothing for a dead King or one hidden behind a roof', () => {
    expect(drawKing({ ...KING, health: { current: 0, max: 500 } }).calls).toEqual([]);
    expect(drawKing(KING, () => false).calls).toEqual([]);
  });

  it('reports the top of the drawing for the health bar, and has no mini map marker', () => {
    const view = new SovereignView();
    const renderer = new RecordingRenderer();
    view.drawMinimap(
      {
        facing: { x: 1, y: 0 },
        entity: KING,
        position: AT,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(view.visualTopOf()).toBe(SOVEREIGN_VISUAL_TOP);
    expect(renderer.calls).toEqual([]);
  });
});
