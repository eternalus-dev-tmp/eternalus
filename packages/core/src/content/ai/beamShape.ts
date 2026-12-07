import type { BossMoveOf } from './ai.types';

const LENGTH = 30;

// TUNE: length and width are the Magus's Death Ray beam (balancing.md, 30 m × 1.5 m), the only
// beam in the docs.
/**
 * The one beam shape (DEC-480 (5)): the Greater Boss's beam and the King's snipe. Each move keeps
 * its own damage and timings, so each is tuned on its own. A caster starts the beam once its
 * target is within the beam's length.
 */
export const BEAM_SHAPE = {
  effect: 'line',
  length: LENGTH,
  width: 1.5,
  range: LENGTH,
} as const satisfies Pick<BossMoveOf<'line'>, 'effect' | 'length' | 'width' | 'range'>;
