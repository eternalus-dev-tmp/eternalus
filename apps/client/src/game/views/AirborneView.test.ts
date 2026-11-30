import type { EntitySnapshot } from '@eternalus/core';
import { describe, expect, it } from 'vitest';

import { RecordingRenderer } from '../engine/render/RecordingRenderer';
import type { WorldPoint } from '../engine/render/Renderer.types';
import { AirborneView } from './AirborneView';
import { AIRBORNE_SHADOW_COLOR } from './AirborneView.constants';
import type { EntityDrawState, EntityView } from './EntityView.types';

const legend = (height: number | null): EntitySnapshot => ({
  id: 'entity-1',
  kind: 'warrior',
  family: 'legend',
  definitionId: 'warrior',
  team: 'light',
  transform: { x: 4, y: 10, radius: 0.5, facing: { x: 1, y: 0 } },
  health: { current: 600, max: 600 },
  elevation: height === null ? null : { height },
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

/** The Legend's draw state at (4, 10); `height` is the interpolated one `EntityLayer` gives. */
const stateOf = (entity: EntitySnapshot): EntityDrawState => ({
  entity,
  position: { x: 4, y: 10 },
  facing: { x: 1, y: 0 },
  tick: 0,
  height: entity.elevation?.height ?? 0,
  isFocused: false,
  frameTick: 0,
  time: 0,
});

/** Records where it was asked to draw; gives `top` as its artwork top, or no top. */
class StubView implements EntityView {
  public readonly drawnAt: WorldPoint[] = [];

  public readonly minimapLayer = 3;

  public readonly visualTopOf?: () => number;

  public constructor(top: number | undefined) {
    if (top !== undefined) this.visualTopOf = () => top;
  }

  public draw(state: EntityDrawState): void {
    this.drawnAt.push(state.position);
  }

  public drawMinimap(state: EntityDrawState): void {
    this.drawnAt.push(state.position);
  }

  public visualRadiusOf(): number {
    return 2.6;
  }
}

describe('AirborneView', () => {
  it.each([null, 0, -1])(
    'draws a Legend with jump %s like the wrapped view, with no shadow',
    (h) => {
      const inner = new StubView(7);
      const renderer = new RecordingRenderer();
      const view = new AirborneView(inner);

      view.draw(stateOf(legend(h)), renderer);

      expect(view.visualTopOf(stateOf(legend(h)))).toBe(7);
      expect(inner.drawnAt).toEqual([{ x: 4, y: 10 }]);
      expect(renderer.calls).toEqual([]);
    },
  );

  it('draws a ground shadow, then the Legend raised by its height (DEC-390)', () => {
    const inner = new StubView(7);
    const renderer = new RecordingRenderer();
    const view = new AirborneView(inner);

    view.draw(stateOf(legend(1.5)), renderer);

    expect(renderer.calls).toEqual([
      {
        op: 'drawWorldGlyph',
        args: [{ shape: 'dot', size: 5.2 }, { x: 4, y: 10 }, AIRBORNE_SHADOW_COLOR],
      },
    ]);
    expect(inner.drawnAt).toEqual([{ x: 4, y: 8.5 }]);
    expect(view.visualTopOf(stateOf(legend(1.5)))).toBe(8.5);
  });

  it('lifts by the interpolated height of the draw state, not the snapshot height', () => {
    const inner = new StubView(7);
    const view = new AirborneView(inner);
    const state = { ...stateOf(legend(1.5)), height: 0.5 };

    view.draw(state, new RecordingRenderer());

    expect(inner.drawnAt).toEqual([{ x: 4, y: 9.5 }]);
    expect(view.visualTopOf(state)).toBe(7.5);
  });

  it('lifts the health bar from the artwork radius when the wrapped view reports no top', () => {
    const top = new AirborneView(new StubView(undefined)).visualTopOf(stateOf(legend(1.5)));

    expect(top).toBe(2.6 + 1.5);
  });

  it('keeps the wrapped view on the mini map, at the ground position', () => {
    const inner = new StubView(7);
    const view = new AirborneView(inner);

    view.drawMinimap(stateOf(legend(1.5)), new RecordingRenderer());

    expect(inner.drawnAt).toEqual([{ x: 4, y: 10 }]);
    expect(view.minimapLayer).toBe(3);
    expect(view.visualRadiusOf(legend(1.5))).toBe(2.6);
  });
});
