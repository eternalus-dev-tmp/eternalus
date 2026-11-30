import { describe, expect, it } from 'vitest';

import { STRINGS } from '../strings';
import { renderWithStore } from '../testStore';
import { PersistenceNotice } from './PersistenceNotice';

describe('PersistenceNotice', () => {
  it('shows the notice, as a status, when persistence is degraded', () => {
    const html = renderWithStore(<PersistenceNotice />, { persistence: { status: 'degraded' } });
    expect(html).toContain('role="status"');
    expect(html).toContain(STRINGS.persistence.degraded);
  });

  it('shows nothing when persistence is ready', () => {
    const html = renderWithStore(<PersistenceNotice />, { persistence: { status: 'ready' } });
    expect(html).toBe('');
  });
});
