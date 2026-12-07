// @vitest-environment happy-dom
// A page for this file only (DEC-111): the line reaches the region through a portal and a store
// update, which only a mounted tree shows.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it } from 'vitest';

import { persistenceSlice } from '../../bridge/slices/persistenceSlice';
import { createAppStore } from '../../bridge/store';
import { LiveRegion } from '../components/LiveRegion';
import { STRINGS } from '../strings';
import { TEST_CONTENT } from '../testStore';
import { PersistenceNotice } from './PersistenceNotice';

/** React's `act` expects this flag in a test page (react.dev, "act"). */
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;

afterEach(() => {
  act(() => {
    root?.unmount();
  });
  document.body.replaceChildren();
});

// DEC-286 (4), DEC-447: storage can fall back late (open rejects after the first screen), so the
// notice appears already holding its line; the line must go into the region that was there first.
// DEC-471: the region says the same line as the notice, here an old open tab's.
describe('PersistenceNotice screen-reader line', () => {
  it('says the line in the app region when storage falls back after the region mounted', () => {
    const store = createAppStore({ content: TEST_CONTENT });
    const container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
    act(() => {
      root?.render(
        <Provider store={store}>
          <LiveRegion>
            <PersistenceNotice />
          </LiveRegion>
        </Provider>,
      );
    });
    const region = container.querySelector('[aria-live="polite"]');
    const before = region?.textContent;

    act(() => {
      store.dispatch(
        persistenceSlice.actions.statusChanged({ status: 'degraded', detail: 'blocked' }),
      );
    });

    expect(region).not.toBeNull();
    expect(before).toBe('');
    expect(container.querySelectorAll('[aria-live]')).toHaveLength(1);
    expect(container.querySelector('[aria-live="polite"]')).toBe(region);
    expect(region?.textContent).toBe(STRINGS.persistence.byCause.blocked);
  });
});
