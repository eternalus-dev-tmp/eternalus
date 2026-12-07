import { describe, expect, it } from 'vitest';
import type { EntityDrawState } from './EntityView.types';
import { withVisualRadius } from './entityVisualState';

describe('withVisualRadius', () => {
  it('changes only the copied display radius, retaining absent transforms', () => {
    const state: EntityDrawState = {
      facing: { x: 1, y: 0 },
      entity: {
        id: 'hero',
        kind: 'warrior',
        family: 'legend',
        definitionId: 'warrior',
        team: 'light',
        transform: { facing: { x: 1, y: 0 }, x: 1, y: 2, radius: 0.5 },
        health: null,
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
      },
      position: { x: 1, y: 2 },
      tick: 0,
      isFocused: true,
      frameTick: 0,
      time: 0,
    };
    const visual = withVisualRadius(state, 3);
    expect(visual.entity.transform).toEqual({ facing: { x: 1, y: 0 }, x: 1, y: 2, radius: 3 });
    expect(state.entity.transform?.radius).toBe(0.5);
    expect(visual.position).toBe(state.position);
    expect(
      withVisualRadius({ ...state, entity: { ...state.entity, transform: null } }, 3).entity
        .transform,
    ).toBeNull();
  });
});
