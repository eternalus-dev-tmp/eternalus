import { type Logger, makeLogRecord } from '@eternalus/core';

import type { BridgeEventMap, PersistenceFailureKind } from '../bridge/events';
import type { TypedEventBus } from '../bridge/TypedEventBus';
import { MemoryStorageAdapter } from '../data/persistence/MemoryStorageAdapter';
import { PersistenceController } from '../data/persistence/PersistenceController';
import type { PersistenceControllerDeps } from '../data/persistence/PersistenceController.types';

/** What the page's `PersistenceController` is built from; `main.tsx` passes the page singletons. */
export type PersistenceDeps = Pick<
  PersistenceControllerDeps,
  'adapter' | 'knownActions' | 'now'
> & {
  /** Gets the WARN record of each quarantined record and the ERROR record of a fallback. */
  readonly logger: Logger;
  /**
   * Gets `persistence-status` `degraded` when storage falls back to memory, so the UI can tell the
   * player.
   */
  readonly bus: Pick<TypedEventBus<BridgeEventMap>, 'emit'>;
};

/** Every failure kind (DEC-485): a kind missing here, or one not in the type, is a compile error. */
const FAILURE_KINDS: Readonly<Record<PersistenceFailureKind, true>> = {
  unavailable: true,
  version: true,
  blocked: true,
  unknown: true,
};

/** Whether the logged `kind` attribute is a `PersistenceFailureKind`. */
function isFailureKind(kind: unknown): kind is PersistenceFailureKind {
  return typeof kind === 'string' && Object.hasOwn(FAILURE_KINDS, kind);
}

/**
 * Builds the page's `PersistenceController` over `deps.adapter` (architecture 14 §2, §10). A
 * quarantined record is logged at WARN `client.persistence`. When the adapter does not open,
 * storage continues on a `MemoryStorageAdapter` and the switch is logged at ERROR
 * `client.persistence`, so it becomes an error report: the session runs, but nothing is saved past
 * it. The switch also emits `persistence-status` `degraded` on `bus`, with the failure's `kind` as
 * `detail` (`null` if the kind is not a `PersistenceFailureKind`), so the player sees a notice
 * (DEC-447, DEC-485). The records are built here because `data/` imports core types only (14 §1).
 */
export function createPersistence({
  logger,
  bus,
  ...deps
}: PersistenceDeps): PersistenceController {
  return new PersistenceController({
    ...deps,
    warn: (body, attributes) => {
      logger.log(makeLogRecord('WARN', 'client.persistence', body, { attributes }));
    },
    fallback: {
      build: () => new MemoryStorageAdapter(),
      reportError: (body, attributes) => {
        logger.log(makeLogRecord('ERROR', 'client.persistence', body, { attributes }));
        const { kind } = attributes;
        bus.emit('persistence-status', {
          status: 'degraded',
          detail: isFailureKind(kind) ? kind : null,
        });
      },
    },
  });
}
