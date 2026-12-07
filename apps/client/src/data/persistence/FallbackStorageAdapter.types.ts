import type { UNKNOWN_ERROR_KIND } from './FallbackStorageAdapter.constants';
import type { StorageAdapter } from './StorageAdapter.types';
import type { StorageErrorKind } from './StorageError.types';

/** The attributes of the switch's ERROR record (architecture 14 §10). */
type FallbackReport = {
  /**
   * The open failure's `StorageError` kind, or `unknown` for any other failure. Typed, so
   * `PersistenceFailureKind` must list a new kind before the caller compiles (DEC-485).
   */
  readonly kind: StorageErrorKind | typeof UNKNOWN_ERROR_KIND;
  /** The failure as text. */
  readonly error: string;
};

/** What happens when the primary adapter does not open (architecture 14 §10). */
export type StorageFallback = {
  /** Builds the adapter the session goes on with: `MemoryStorageAdapter`, so nothing survives it. */
  readonly build: () => StorageAdapter;
  /**
   * Reports the switch at ERROR (14 §10): an ERROR record becomes an error report, so a
   * player's lost progress does not stay hidden. The caller routes it to the `Logger` port.
   */
  readonly reportError: (body: string, attributes: FallbackReport) => void;
};
