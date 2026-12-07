import { describe, expect, it } from 'vitest';

import { createDefaultGameConfig } from '../../../config/defaultGameConfig';
import { loadDefaultContent } from '../../loadDefaultContent';
import { AI_CADENCE } from '../cadence';
import { SOVEREIGN_PROFILES } from './sovereignProfiles';

describe('SOVEREIGN_PROFILES', () => {
  it("gives every Sovereign a room tolerance of one decision's walk, the wait at the unit cap included (DEC-486)", () => {
    const { tickRate, limits } = createDefaultGameConfig();
    // As the guards' tolerance (guardPlans.test.ts, DEC-181): the cap's units on both teams plus
    // up to 48 camp mobs; each brain waits at most floor((brains - 1) / budget) ticks in the queue.
    const brains = 2 * limits.maxUnitsPerTeam + 48;
    const wait = Math.floor((brains - 1) / AI_CADENCE.maxDecisionsPerTick);
    const content = loadDefaultContent(tickRate);
    const sovereigns = content
      .all()
      .filter((definition) => 'controller' in definition && definition.controller === 'sovereign');

    expect(sovereigns.length).toBeGreaterThan(0);
    for (const sovereign of sovereigns) {
      const profileId = 'aiProfile' in sovereign ? sovereign.aiProfile : '';
      const profile = SOVEREIGN_PROFILES[profileId];
      // The loaded top speed is in metres per tick.
      const speed =
        'movementProfile' in sovereign
          ? sovereign.movementProfile.maxSpeed
          : Number.POSITIVE_INFINITY;
      const walk = speed * (AI_CADENCE.everyTicks.sovereign + wait);

      expect({ profileId, covers: (profile?.roomTolerance ?? 0) >= walk }).toEqual({
        profileId,
        covers: true,
      });
    }
  });
});
