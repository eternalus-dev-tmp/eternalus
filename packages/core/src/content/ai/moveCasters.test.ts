import { describe, expect, it } from 'vitest';

import { BOSS_PROFILES } from './bosses/bossProfiles';
import { BOSS_MOVES, loadBossTelegraphTicks } from './moveCasters';
import { SOVEREIGN_PROFILES } from './sovereigns/sovereignProfiles';

describe('moveCasters', () => {
  // `BossMoveHandler` finds a caster's moves by its AI profile id only, so a boss and a Sovereign
  // must never share a profile id or a move id.
  it('keeps every boss and Sovereign profile id, and every move id, apart', () => {
    const profileIds = [...Object.keys(BOSS_PROFILES), ...Object.keys(SOVEREIGN_PROFILES)];
    const moveIds = [
      ...Object.values(BOSS_PROFILES).flatMap(({ moves }) => moves.map(({ id }) => id)),
      ...Object.values(SOVEREIGN_PROFILES).map(({ snipe }) => snipe.id),
    ];

    expect(Object.keys(loadBossTelegraphTicks(30)).sort()).toEqual([...profileIds].sort());
    expect(new Set(profileIds).size).toBe(profileIds.length);
    expect(Object.keys(BOSS_MOVES).sort()).toEqual([...moveIds].sort());
    expect(new Set(moveIds).size).toBe(moveIds.length);
  });
});
