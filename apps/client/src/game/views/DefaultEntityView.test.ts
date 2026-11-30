import type { EntitySnapshot } from '@eternalus/core';
import { describe, expect, it } from 'vitest';

import { RecordingRenderer } from '../engine/render/RecordingRenderer';
import { DefaultEntityView } from './DefaultEntityView';
import {
  BODY_OUTLINE_EDGE_COLOR,
  BODY_OUTLINE_EDGE_WIDTH,
  FOCUS_RING_COLOR,
  NEUTRAL_ENTITY_COLOR,
} from './entityViews.constants';
import { TEAM_COLORS } from './MapView.constants';

const dummy = (team: EntitySnapshot['team']): EntitySnapshot => ({
  id: 'entity-1',
  kind: 'light-mob',
  family: 'mob',
  definitionId: 'training-dummy',
  team,
  transform: { x: 10, y: 20, radius: 0.4, facing: { x: 1, y: 0 } },
  health: { current: 100, max: 100 },
  elevation: null,
  progression: null,
  aether: null,
  area: null,
  capture: null,
  statuses: null,
  projectile: null,
  aura: null,
  gem: null,
  swing: null,
});

const AT = { x: 10, y: 20 };

const EAST = { x: 1, y: 0 };

describe('DefaultEntityView', () => {
  it('draws a disc of its footprint in its team colour', () => {
    const renderer = new RecordingRenderer();

    new DefaultEntityView().draw(
      {
        entity: dummy('dark'),
        position: AT,
        facing: EAST,
        tick: 0,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(renderer.calls).toEqual([
      { op: 'drawWorldGlyph', args: [{ shape: 'dot', size: 0.8 }, AT, TEAM_COLORS.dark] },
    ]);
  });

  it('adds a ring when the player controls it', () => {
    const renderer = new RecordingRenderer();

    new DefaultEntityView().draw(
      {
        entity: dummy('light'),
        position: AT,
        facing: EAST,
        tick: 0,
        isFocused: true,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(renderer.calls.map((call) => call.op)).toEqual(['drawWorldGlyph', 'drawWorldGlyph']);
    expect(renderer.calls[1]).toMatchObject({ args: [{ shape: 'ring' }, AT, FOCUS_RING_COLOR] });
  });

  it('uses the neutral colour for neutral and team-less entities', () => {
    const renderer = new RecordingRenderer();
    const view = new DefaultEntityView();

    view.draw(
      {
        entity: dummy('neutral'),
        position: AT,
        facing: EAST,
        tick: 0,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );
    view.draw(
      {
        entity: dummy(null),
        position: AT,
        facing: EAST,
        tick: 0,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(renderer.calls).toEqual([
      { op: 'drawWorldGlyph', args: [{ shape: 'dot', size: 0.8 }, AT, NEUTRAL_ENTITY_COLOR] },
      { op: 'drawWorldGlyph', args: [{ shape: 'dot', size: 0.8 }, AT, NEUTRAL_ENTITY_COLOR] },
    ]);
  });

  it('puts nothing on the minimap: only Legends and mobs have markers (DEC-187)', () => {
    const renderer = new RecordingRenderer();

    new DefaultEntityView().drawMinimap(
      {
        entity: dummy('dark'),
        position: AT,
        facing: EAST,
        tick: 0,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(renderer.calls).toEqual([]);
  });

  it('draws a body with an outline (a Shield Wall) as that outline, filled and edged, not a disc', () => {
    const wall = [
      { x: 12.5, y: 8 },
      { x: 13.5, y: 8 },
      { x: 13.5, y: 12 },
      { x: 12.5, y: 12 },
    ];
    const renderer = new RecordingRenderer();

    new DefaultEntityView().draw(
      {
        entity: { ...dummy(null), kind: 'obstacle', family: 'obstacle', outline: [wall] },
        position: AT,
        facing: EAST,
        tick: 0,
        isFocused: false,
        frameTick: 0,
        time: 0,
      },
      renderer,
    );

    expect(renderer.calls).toEqual([
      { op: 'fillPolygon', args: [wall, NEUTRAL_ENTITY_COLOR] },
      {
        op: 'strokePath',
        args: [[...wall, wall[0]], BODY_OUTLINE_EDGE_COLOR, BODY_OUTLINE_EDGE_WIDTH],
      },
    ]);
  });
});
