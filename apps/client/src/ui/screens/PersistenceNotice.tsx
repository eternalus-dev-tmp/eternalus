import type { ReactElement } from 'react';
import { createPortal } from 'react-dom';

import { useAppSelector } from '../../bridge/hooks';
import { persistenceSlice } from '../../bridge/slices/persistenceSlice';
import { useLiveRegion } from '../components/useLiveRegion';
import { STRINGS } from '../strings';
import styles from './PersistenceNotice.module.css';

const { persistence: text } = STRINGS;

/**
 * A line saying "Your progress will not be saved this session" (DEC-447), or the line of 14 §10
 * for the failure kind in `detail`: a newer save version or an old open tab (DEC-471). It shows
 * only while the persistence status is `degraded`, that is, after storage fell back to memory
 * (architecture 14 §10). It is not a dialog, so the player can go on. The notice appears already
 * holding its line, so a screen reader gets the line through the app's one live region
 * (`useLiveRegion`, DEC-286 (4)), not through a region of its own. This works when storage falls
 * back after the region mounted. When storage fails before the first render, the region and the
 * line can mount in one task, and a screen reader may then not read the line (architecture 13 §7).
 */
export function PersistenceNotice(): ReactElement | null {
  const status = useAppSelector(persistenceSlice.selectors.selectPersistenceStatus);
  const detail = useAppSelector(persistenceSlice.selectors.selectPersistenceDetail);
  const region = useLiveRegion();
  if (status !== 'degraded') return null;
  const line = (detail === null ? undefined : text.byCause[detail]) ?? text.degraded;
  return (
    <>
      <p className={styles.notice}>{line}</p>
      {region !== null ? createPortal(line, region) : null}
    </>
  );
}
