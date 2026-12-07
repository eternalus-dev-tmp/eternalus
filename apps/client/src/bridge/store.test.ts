import { describe, expect, it } from 'vitest';

import { sessionSlice } from './slices/sessionSlice';
import { createAppStore, store } from './store';

describe('store', () => {
  it('registers every contract slice', () => {
    expect(Object.keys(store.getState()).sort()).toEqual(
      [
        'assets',
        'content',
        'developerMenu',
        'hud',
        'loading',
        'loadouts',
        'match',
        'matchSetup',
        'persistence',
        'session',
        'settings',
        'view',
      ].sort(),
    );
  });

  it('builds isolated stores from a preloaded fixture', () => {
    const fixture = createAppStore({
      session: { ...sessionSlice.getInitialState(), phase: 'results' },
    });
    expect(fixture.getState().session.phase).toBe('results');
    expect(store.getState().session.phase).toBe('boot');
  });
});
