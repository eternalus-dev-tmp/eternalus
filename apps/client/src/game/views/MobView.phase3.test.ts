import type { EntitySnapshot } from '@eternalus/core';
import { describe, expect, it } from 'vitest';

import { RecordingRenderer } from '../engine/render/RecordingRenderer';
import {
  FACING_CHEVRON,
  MINI_MAP_MOB_GLYPH,
  MINI_MAP_OUTLINE_COLORS,
  MINI_MAP_OUTLINE_WIDTH,
  MOB_OUTLINE_COLOR,
  MOB_OUTLINE_SCALE,
  MOB_VISUAL_SCALE,
  NEUTRAL_ENTITY_COLOR,
} from './entityViews.constants';
import { TEAM_COLORS } from './MapView.constants';
import { MobView } from './MobView';

const MINION: EntitySnapshot = {
  id: 'entity-2',
  kind: 'light-mob',
  family: 'mob',
  definitionId: 'light-minion',
  team: 'light',
  transform: { x: 0, y: 0, radius: 0.4, facing: { x: 0, y: 1 } },
  health: { current: 150, max: 150 },
  elevation: null,
  progression: null,
  aether: null,
  area: null,
  capture: null,
  aura: null,
  gem: null,
  statuses: null,
  projectile: null,
  swing: null,
};

const AT = { x: 0, y: 0 };

const SOUTH = { x: 0, y: 1 };

const DIAMETER = (MINION.transform?.radius ?? 0) * 2 * MOB_VISUAL_SCALE;

describe('MobView', () => {
  it('draws a dark outline and the facing chevron under the team disc (DEC-192)', () => {
    const renderer = new RecordingRenderer();

    new MobView().draw(
      {
        entity: MINION,
        position: AT,
        facing: SOUTH,
        tick: 0,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(renderer.calls).toEqual([
      {
        op: 'drawWorldGlyph',
        args: [{ shape: 'dot', size: DIAMETER * MOB_OUTLINE_SCALE }, AT, MOB_OUTLINE_COLOR],
      },
      {
        op: 'strokePath',
        args: [expect.any(Array), FACING_CHEVRON.color, FACING_CHEVRON.lineWidth],
      },
      { op: 'drawWorldGlyph', args: [{ shape: 'dot', size: DIAMETER }, AT, TEAM_COLORS.light] },
    ]);
  });

  it('marks the minimap with a small team dot on a team outline (13 §7: not colour alone)', () => {
    // Only glyphs: the facing chevron is main view only (DEC-192).
    const renderer = new RecordingRenderer();
    const view = new MobView();
    const at = (team: 'light' | 'dark' | 'neutral') => ({
      entity: { ...MINION, team },
      position: AT,
      facing: SOUTH,
      tick: 0,
      isFocused: false,
      frameTick: 0,
      time: 0,
    });

    view.drawMinimap(at('light'), renderer);
    view.drawMinimap(at('dark'), renderer);
    view.drawMinimap(at('neutral'), renderer);

    const outline = { shape: 'dot', size: MINI_MAP_MOB_GLYPH.size + MINI_MAP_OUTLINE_WIDTH * 2 };
    expect(renderer.calls).toEqual([
      { op: 'drawGlyph', args: [outline, AT, MINI_MAP_OUTLINE_COLORS.light] },
      { op: 'drawGlyph', args: [MINI_MAP_MOB_GLYPH, AT, TEAM_COLORS.light] },
      { op: 'drawGlyph', args: [outline, AT, MINI_MAP_OUTLINE_COLORS.dark] },
      { op: 'drawGlyph', args: [MINI_MAP_MOB_GLYPH, AT, TEAM_COLORS.dark] },
      { op: 'drawGlyph', args: [outline, AT, MINI_MAP_OUTLINE_COLORS.neutral] },
      { op: 'drawGlyph', args: [MINI_MAP_MOB_GLYPH, AT, NEUTRAL_ENTITY_COLOR] },
    ]);
    // Each team has its own outline, so the outline alone tells the teams apart.
    expect(new Set(Object.values(MINI_MAP_OUTLINE_COLORS)).size).toBe(3);
  });
});
