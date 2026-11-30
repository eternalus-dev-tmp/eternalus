import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { PersistenceStatus } from '../events';

/** The persistence status the UI reads. */
type PersistenceSliceState = {
  readonly status: PersistenceStatus;
};

const initialState: PersistenceSliceState = { status: 'ready' };

/**
 * Mirror of the `persistence-status` event. `degraded` means storage fell back to memory, so
 * nothing is saved past the session.
 */
export const persistenceSlice = createSlice({
  name: 'persistence',
  initialState,
  reducers: {
    statusChanged: (_state, action: PayloadAction<PersistenceStatus>): PersistenceSliceState => ({
      status: action.payload,
    }),
  },
  selectors: {
    selectPersistenceStatus: (state) => state.status,
  },
});
