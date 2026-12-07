import { TickRate } from '../../../utils/TickRate';
import type { BossMoveDefinition, BossProfileDefinition } from '../ai.types';
import { SOVEREIGN_PROFILES } from '../sovereigns/sovereignProfiles';
import { GREATER_BOSS_PROFILE } from './greaterBoss';

/** Every boss profile by id (architecture 11 §2); a boss names one with `aiProfile`. */
export const BOSS_PROFILES: Readonly<Record<string, BossProfileDefinition>> = {
  [GREATER_BOSS_PROFILE.id]: GREATER_BOSS_PROFILE,
};

/**
 * Every AI profile whose unit starts boss moves, with its moves: each boss profile, and each
 * Sovereign profile with its snipe (DEC-72).
 */
const MOVE_CASTERS: readonly {
  readonly id: string;
  readonly moves: readonly BossMoveDefinition[];
}[] = [
  ...Object.values(BOSS_PROFILES),
  ...Object.values(SOVEREIGN_PROFILES).map(({ id, snipe }) => ({ id, moves: [snipe] })),
];

/** Every boss move by id, the Sovereigns' snipes included, for the system that lands it. */
export const BOSS_MOVES: Readonly<Record<string, BossMoveDefinition>> = Object.fromEntries(
  MOVE_CASTERS.flatMap(({ moves }) => moves.map((move) => [move.id, move])),
);

/**
 * Each boss or Sovereign profile's moves with their telegraph in ticks at `tickRate`, by profile id
 * and move id: the moves a unit with that profile may start, and when each lands (`boss-move`).
 */
export const loadBossTelegraphTicks = (
  tickRate: number,
): Readonly<Record<string, Readonly<Record<string, number>>>> => {
  const rate = new TickRate(tickRate);
  return Object.fromEntries(
    MOVE_CASTERS.map(({ id, moves }) => [
      id,
      Object.fromEntries(moves.map((move) => [move.id, rate.toTicks(move.telegraphSeconds)])),
    ]),
  );
};
