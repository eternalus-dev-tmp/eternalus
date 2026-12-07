import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { PersistenceFailureKind, PersistenceStatus } from '../events';

/** The persistence status the UI reads (the `persistence-status` event). */
type PersistenceSliceState = {
  readonly status: PersistenceStatus;
  /** The failure kind (DEC-485); `null` while `ready`, or when the kind is not known. */
  readonly detail: PersistenceFailureKind | null;
};

const initialState: PersistenceSliceState = { status: 'ready', detail: null };

/**
 * Mirror of the `persistence-status` event. `degraded` means storage fell back to memory, so
 * nothing is saved past the session; `detail` picks the notice line (DEC-471).
 */
export const persistenceSlice = createSlice({
  name: 'persistence',
  initialState,
  reducers: {
    statusChanged: (_state, action: PayloadAction<PersistenceSliceState>): PersistenceSliceState =>
      action.payload,
  },
  selectors: {
    selectPersistenceStatus: (state) => state.status,
    selectPersistenceDetail: (state) => state.detail,
  },
});
