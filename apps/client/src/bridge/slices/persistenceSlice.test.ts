import { describe, expect, it } from 'vitest';

import { persistenceSlice } from './persistenceSlice';

describe('persistenceSlice', () => {
  it('starts at ready', () => {
    const state = persistenceSlice.reducer(undefined, { type: 'unknown' });
    expect(persistenceSlice.selectors.selectPersistenceStatus({ persistence: state })).toBe(
      'ready',
    );
  });

  it('goes to degraded when storage falls back, and stays there', () => {
    const once = persistenceSlice.reducer(undefined, persistenceSlice.actions.degraded());
    const twice = persistenceSlice.reducer(once, persistenceSlice.actions.degraded());
    expect(twice).toEqual({ status: 'degraded' });
  });
});
