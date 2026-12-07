import { describe, expect, it } from 'vitest';

import { distance, pointRect } from '../utils/geometry';
import { leashReachFrom, pastHomeEdge } from './guardLeashArea';

/** A circle home: radius 3 round (10, 20), leash 8. */
const CIRCLE = { homeBox: pointRect({ x: 10, y: 20 }), homeRadius: 3, leashRadius: 8 };
/** A throne-room post: the room's box is the leash (home radius 0, leash 0, DEC-461). */
const ROOM = { homeBox: { x: 0, y: 0, width: 25, height: 42 }, homeRadius: 0, leashRadius: 0 };

describe('guardLeashArea (DEC-461)', () => {
  it('measures a circle home exactly as the distance past its circle, as before', () => {
    const home = { x: 10, y: 20 };
    for (const point of [
      { x: 10, y: 20 },
      { x: 13.7, y: 21.1 },
      { x: -1e3 / 7, y: 55.5 },
    ]) {
      expect(pastHomeEdge(CIRCLE, point)).toBe(distance(point, home) - 3);
      expect(leashReachFrom(CIRCLE, point)).toBe(distance(point, home) + 3 + 8);
    }
  });

  it('measures a box home as the distance past its edge: 0 inside, and 0.1 m just outside', () => {
    expect(pastHomeEdge(ROOM, { x: 12, y: 21 })).toBe(0);
    expect(pastHomeEdge(ROOM, { x: 24.9, y: 0.1 })).toBe(0);
    expect(pastHomeEdge(ROOM, { x: 25.1, y: 21 })).toBeCloseTo(0.1, 9);
    expect(pastHomeEdge(ROOM, { x: 12, y: -0.1 })).toBeCloseTo(0.1, 9);
    expect(pastHomeEdge(ROOM, { x: 28, y: 46 })).toBeCloseTo(5, 9);
  });

  it('reaches from a point to the farthest corner of the box, plus the home radius and the leash', () => {
    expect(leashReachFrom(ROOM, { x: 0, y: 0 })).toBeCloseTo(Math.hypot(25, 42), 9);
    expect(
      leashReachFrom({ ...ROOM, homeRadius: 1, leashRadius: 2 }, { x: 20, y: 21 }),
    ).toBeCloseTo(Math.hypot(20, 21) + 3, 9);
  });
});
