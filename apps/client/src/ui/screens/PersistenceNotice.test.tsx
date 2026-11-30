import { describe, expect, it } from 'vitest';

import { STRINGS } from '../strings';
import { renderWithStore } from '../testStore';
import { PersistenceNotice } from './PersistenceNotice';

describe('PersistenceNotice', () => {
  // DEC-286 (4): no component makes a live region of its own; the line goes to `LiveRegion`.
  it('shows the notice when persistence is degraded, with no live region of its own', () => {
    const html = renderWithStore(<PersistenceNotice />, { persistence: { status: 'degraded' } });
    expect(html).toContain(STRINGS.persistence.degraded);
    expect(html).not.toContain('role="status"');
    expect(html).not.toContain('aria-live');
  });

  it('shows nothing when persistence is ready', () => {
    const html = renderWithStore(<PersistenceNotice />, { persistence: { status: 'ready' } });
    expect(html).toBe('');
  });
});
