import { createSlice } from '@reduxjs/toolkit';

/**
 * Whether the player's progress is being saved (architecture 14 §10, column "Status shown by
 * `persistenceSlice`"). Only the two statuses that exist today are built: `ready` and `degraded`.
 */
type PersistenceStatus = 'ready' | 'degraded';

/** The persistence status the UI reads. */
type PersistenceSliceState = {
  readonly status: PersistenceStatus;
};

const initialState: PersistenceSliceState = { status: 'ready' };

/**
 * Mirror of the `persistence-degraded` event. `degraded` means storage fell back to memory, so
 * nothing is saved past the session. It never goes back to `ready` in one page load.
 */
export const persistenceSlice = createSlice({
  name: 'persistence',
  initialState,
  reducers: {
    degraded: (): PersistenceSliceState => ({ status: 'degraded' }),
  },
  selectors: {
    selectPersistenceStatus: (state) => state.status,
  },
});
