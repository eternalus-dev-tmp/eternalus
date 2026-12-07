import { TickRate } from '../../utils/TickRate';
import type { BossMoveDefinition } from './ai.types';
import { BOSS_PROFILES } from './bosses/bossProfiles';
import { SOVEREIGN_PROFILES } from './sovereigns/sovereignProfiles';

/**
 * Every AI profile whose unit starts boss moves, with its moves: each boss profile, and each
 * Sovereign profile with its snipe (DEC-72). It lives beside both families, so boss content never
 * imports Sovereign content (DEC-480 (2)).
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
