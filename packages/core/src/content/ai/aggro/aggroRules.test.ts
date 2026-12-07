import { describe, expect, it } from 'vitest';

import { MOB_DEFINITIONS } from '../../mobs/mobCatalogue';
import { GUARD_PLANS } from '../../structures/guardPlans';
import { AGGRO_RULES } from './aggroRules';
import { LANE_MINION_AGGRO } from './laneMinion';

// A plan's boss row is exempt: reference 04 "they fight anyone inside their zone", so a boss
// acquires across its whole court or ring (guardPlans.test.ts and cornerCampRing.test.ts check
// that radius instead). The Greater Boss has no aggro profile at all: `BossController` targets
// anyone inside its zone (11 §4.6).
const BOSS_MOBS: ReadonlySet<string> = new Set([
  'capture-point-boss',
  'corner-boss',
  'greater-boss',
]);

describe('AGGRO_RULES', () => {
  it('gives each guard plan’s ordinary guards an acquisition radius of the plan’s leash less its post gap (AI56-F4)', () => {
    // A Sovereign-anchored plan's leash is the throne room's box, with leash radius 0 (DEC-461),
    // so "leash less post gap" does not apply to it. Its guards keep their mob's aggro profile,
    // which a home-anchored plan checks here, and the box stops them taking a target outside it.
    const plans = Object.values(GUARD_PLANS);
    const isHomeAnchored = (plan: (typeof plans)[number]): boolean =>
      (plan.anchor ?? 'home') === 'home';
    const homeMobs = new Set(
      plans.filter(isHomeAnchored).flatMap(({ table }) => table.map(({ mobId }) => mobId)),
    );
    const unchecked = plans
      .filter((plan) => !isHomeAnchored(plan))
      .flatMap(({ table }) => table.map(({ mobId }) => mobId))
      .filter((mobId) => !homeMobs.has(mobId));

    expect(unchecked).toEqual([]);
    for (const plan of plans.filter(isHomeAnchored)) {
      for (const { mobId } of plan.table.filter((row) => !BOSS_MOBS.has(row.mobId))) {
        const profile = AGGRO_RULES[MOB_DEFINITIONS.get(mobId).aiProfile ?? ''];

        expect({ mobId, radius: profile?.acquisitionRadius }).toEqual({
          mobId,
          radius: plan.leashRadius - plan.postGap,
        });
      }
    }
  });

  it('leashes the lane minion 15 % farther than the 7.5 m it started at, and calls for help as far (DEC-193, DEC-144 D)', () => {
    expect(LANE_MINION_AGGRO.leashRadius).toBeCloseTo(7.5 * 1.15, 9);
    expect(LANE_MINION_AGGRO.callForHelpRadius).toBe(LANE_MINION_AGGRO.leashRadius);
  });
});
