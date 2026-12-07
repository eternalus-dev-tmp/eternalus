import { describe, expect, it } from 'vitest';

import { persistenceSlice } from './persistenceSlice';

describe('persistenceSlice', () => {
  it('starts at ready', () => {
    const state = persistenceSlice.reducer(undefined, { type: 'unknown' });
    expect(persistenceSlice.selectors.selectPersistenceStatus({ persistence: state })).toBe(
      'ready',
    );
  });

  it('takes the status and the detail of each persistence-status event (DEC-471)', () => {
    const { statusChanged } = persistenceSlice.actions;
    const degraded = persistenceSlice.reducer(
      undefined,
      statusChanged({ status: 'degraded', detail: 'blocked' }),
    );
    const ready = persistenceSlice.reducer(
      degraded,
      statusChanged({ status: 'ready', detail: null }),
    );
    expect(degraded).toEqual({ status: 'degraded', detail: 'blocked' });
    expect(persistenceSlice.selectors.selectPersistenceDetail({ persistence: degraded })).toBe(
      'blocked',
    );
    expect(ready).toEqual({ status: 'ready', detail: null });
  });
});
