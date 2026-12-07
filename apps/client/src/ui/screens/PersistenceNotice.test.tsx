import { describe, expect, it } from 'vitest';

import type { PersistenceFailureKind } from '../../bridge/events';
import { STRINGS } from '../strings';
import { renderWithStore } from '../testStore';
import { PersistenceNotice } from './PersistenceNotice';

const { persistence: text } = STRINGS;

function noticeFor(detail: PersistenceFailureKind | null): string {
  return renderWithStore(<PersistenceNotice />, { persistence: { status: 'degraded', detail } });
}

describe('PersistenceNotice', () => {
  // DEC-286 (4): no component makes a live region of its own; the line goes to `LiveRegion`.
  it('shows the notice when persistence is degraded, with no live region of its own', () => {
    const html = noticeFor('unavailable');
    expect(html).toContain(text.degraded);
    expect(html).not.toContain('role="status"');
    expect(html).not.toContain('aria-live');
  });

  // DEC-471 (HC-Q164 B): 14 §10's own texts for a newer save version and an old open tab.
  it('shows the line of 14 §10 for a newer save version and for an old open tab', () => {
    expect(text.byCause.version).toBe('Newer data found; update the game');
    expect(text.byCause.blocked).toBe('Close other tabs and reload');
    for (const cause of ['version', 'blocked'] as const) {
      const html = noticeFor(cause);
      expect(html).toContain(text.byCause[cause]);
      expect(html).not.toContain(text.degraded);
    }
  });

  it('shows the DEC-447 line for every other cause', () => {
    for (const cause of ['unavailable', 'unknown', null] as const) {
      expect(noticeFor(cause)).toContain(text.degraded);
    }
  });

  it('shows nothing when persistence is ready', () => {
    const html = renderWithStore(<PersistenceNotice />, {
      persistence: { status: 'ready', detail: null },
    });
    expect(html).toBe('');
  });
});
