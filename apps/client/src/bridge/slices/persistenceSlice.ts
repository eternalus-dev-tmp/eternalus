import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/**
 * Whether the player's progress is being saved (architecture 13 §5, 14 §2 and §10, column
 * "Status shown by `persistenceSlice`"). Only `ready` and `degraded` are built; `opening` waits for
 * the full `PersistenceController.status` (plan phase 5).
 */
export type PersistenceStatus = 'ready' | 'degraded';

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
