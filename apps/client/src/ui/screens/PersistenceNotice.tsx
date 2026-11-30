import type { ReactElement } from 'react';

import { useAppSelector } from '../../bridge/hooks';
import { persistenceSlice } from '../../bridge/slices/persistenceSlice';
import { STRINGS } from '../strings';
import styles from './PersistenceNotice.module.css';

const { persistence: text } = STRINGS;

/**
 * A status line saying "Your progress will not be saved this session" (DEC-447). It shows only
 * while the persistence status is `degraded`, that is, after storage fell back to memory
 * (architecture 14 §10). It sits above the screen and is not a dialog, so the player can go on.
 */
export function PersistenceNotice(): ReactElement | null {
  const status = useAppSelector(persistenceSlice.selectors.selectPersistenceStatus);
  if (status !== 'degraded') return null;
  return (
    <p role="status" className={styles.notice}>
      {text.degraded}
    </p>
  );
}
