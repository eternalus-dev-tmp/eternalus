import { describe, expect, it } from 'vitest';

import { persistenceSlice } from './persistenceSlice';

describe('persistenceSlice', () => {
  it('starts at ready', () => {
    const state = persistenceSlice.reducer(undefined, { type: 'unknown' });
    expect(persistenceSlice.selectors.selectPersistenceStatus({ persistence: state })).toBe(
      'ready',
    );
  });

  it('takes the status of each persistence-status event', () => {
    const { statusChanged } = persistenceSlice.actions;
    const degraded = persistenceSlice.reducer(undefined, statusChanged('degraded'));
    const ready = persistenceSlice.reducer(degraded, statusChanged('ready'));
    expect(degraded).toEqual({ status: 'degraded' });
    expect(ready).toEqual({ status: 'ready' });
  });
});
