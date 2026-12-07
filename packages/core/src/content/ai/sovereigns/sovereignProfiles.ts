import { MONARCH } from '../../sovereigns/monarch';
import type { SovereignProfileDefinition } from '../ai.types';

/**
 * The Monarch's `SovereignController` profile (DEC-72): it holds the throne room, fights every
 * enemy and neutral unit in it with its cleave, and snipes an enemy that attacks it from out of
 * its reach.
 */
export const MONARCH_PROFILE = {
  id: 'monarch',
  controller: 'sovereign',
  // TUNE: provisional, DEC-432. One decision's walk plus the wait at the unit cap: (3 + 6) ticks ×
  // 2.8 m/s / 30 ≈ 0.84 m (as the guards' leash tolerance, DEC-181).
  roomMargin: 1,
  // TUNE: provisional, DEC-486: the same walk, (3 + 6) ticks × 2.8 m/s / 30 ≈ 0.84 m, rounded up
  // (sovereignProfiles.test.ts checks the sum).
  roomTolerance: 1,
  arrivalRadius: 0.5, // TUNE: provisional, DEC-432
  // TUNE: provisional, DEC-432, kept by DEC-455: "keep hitting it" read as 3 s
  snipePatienceSeconds: 3,
  snipe: {
    id: 'monarch-snipe',
    effect: 'line',
    // TUNE: the Greater Boss's beam: the Magus's Death Ray (balancing.md, 30 m × 1.5 m), the only
    // beam in the docs
    length: 30,
    width: 1.5,
    range: 30, // TUNE: snipes an attacker within the beam's length
    damage: MONARCH.attack.damage, // TUNE: DEC-74, its hit: the mini-boss anchor in balancing.md
    telegraphSeconds: 1, // TUNE: provisional, DEC-432, kept by DEC-455: as the Greater Boss's beam
    recoverSeconds: 1, // TUNE: provisional, DEC-432: as the Greater Boss's beam
    // TUNE: provisional, DEC-432, kept by DEC-455: balancing.md's boss heavy-move interval
    cooldownSeconds: 2.5,
  },
} as const satisfies SovereignProfileDefinition;

/** Every Sovereign profile by id (architecture 11 §2); a Sovereign names one with `aiProfile`. */
export const SOVEREIGN_PROFILES: Readonly<Record<string, SovereignProfileDefinition>> = {
  [MONARCH_PROFILE.id]: MONARCH_PROFILE,
};
