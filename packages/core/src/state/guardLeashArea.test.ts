import { describe, expect, it } from 'vitest';

import { distance, isPointInRect } from '../utils/geometry';
import type { Vec2 } from '../utils/geometry.types';
import { SeededRandom } from '../utils/SeededRandom';
import {
  circleLeash,
  clampToLeash,
  isInLeash,
  leashLimit,
  leashCentre,
  leashExitAlong,
  leashReachFrom,
  pastHomeEdge,
  randomPointInLeash,
} from './guardLeashArea';

/** A circle home: radius 3 round (10, 20), leash 8. */
const CIRCLE = circleLeash({ x: 10, y: 20 }, 3, 8);
/** A throne-room post: the room's box is the leash (home radius 0, leash 0, DEC-461). */
const ROOM = { box: { x: 0, y: 0, width: 25, height: 42 }, homeRadius: 0, leashRadius: 0 };
/** A box with a radius past it: a 4 x 4 box grown by 2. */
const ROUNDED = { box: { x: -2, y: -2, width: 4, height: 4 }, homeRadius: 0.5, leashRadius: 1.5 };
const HOME = { x: 10, y: 20 };
/** Points round the circle home, inside and outside its 11 m leash. */
const POINTS: readonly Vec2[] = [
  { x: 10, y: 20 },
  { x: 13.7, y: 21.1 },
  { x: 18.9, y: 26.3 },
  { x: 18.5, y: 20 },
  { x: -1e3 / 7, y: 55.5 },
  { x: 21, y: 20 },
];

/** The old boss zone's circle formulas (BossController and `reachInZone` before DEC-486). */
const OLD = {
  radius: 3 + 8,
  gap: (from: Vec2, to: Vec2): number => Math.sqrt((from.x - to.x) ** 2 + (from.y - to.y) ** 2),
  clamp(point: Vec2, margin: number): Vec2 {
    const reach = Math.max(0, OLD.radius - margin);
    const out = OLD.gap(point, HOME);
    return out <= reach
      ? point
      : {
          x: HOME.x + ((point.x - HOME.x) * reach) / out,
          y: HOME.y + ((point.y - HOME.y) * reach) / out,
        };
  },
  roam(margin: number, rng: SeededRandom): Vec2 {
    const reach = Math.max(0, OLD.radius - margin);
    for (;;) {
      const x = (2 * rng.nextFloat() - 1) * reach;
      const y = (2 * rng.nextFloat() - 1) * reach;
      if (x * x + y * y <= reach * reach) return { x: HOME.x + x, y: HOME.y + y };
    }
  },
  exit(at: Vec2, facing: Vec2): number {
    const ox = at.x - HOME.x;
    const oy = at.y - HOME.y;
    const b = ox * facing.x + oy * facing.y;
    const c = ox * ox + oy * oy - OLD.radius * OLD.radius;
    return -b + Math.sqrt(Math.max(0, b * b - c));
  },
};

describe('guardLeashArea (DEC-461, DEC-486)', () => {
  it('measures a circle home exactly as the distance past its circle, as before', () => {
    for (const point of POINTS) {
      expect(pastHomeEdge(CIRCLE, point)).toBe(distance(point, HOME) - 3);
      expect(leashReachFrom(CIRCLE, point)).toBe(distance(point, HOME) + 3 + 8);
      expect(isInLeash(CIRCLE, point)).toBe(distance(point, HOME) - 3 <= 8);
    }
    expect(leashCentre(CIRCLE)).toEqual(HOME);
  });

  it('measures a box home as the distance past its edge: 0 inside, and 0.1 m just outside', () => {
    expect(pastHomeEdge(ROOM, { x: 12, y: 21 })).toBe(0);
    expect(pastHomeEdge(ROOM, { x: 24.9, y: 0.1 })).toBe(0);
    expect(pastHomeEdge(ROOM, { x: 25.1, y: 21 })).toBeCloseTo(0.1, 9);
    expect(pastHomeEdge(ROOM, { x: 12, y: -0.1 })).toBeCloseTo(0.1, 9);
    expect(pastHomeEdge(ROOM, { x: 28, y: 46 })).toBeCloseTo(5, 9);
    expect(isInLeash(ROOM, { x: 25, y: 42 })).toBe(true);
    expect(isInLeash(ROOM, { x: 25.01, y: 21 })).toBe(false);
  });

  it('widens the leash by a tolerance, as guard-within-leash allows', () => {
    expect(leashLimit(CIRCLE)).toBe(8);
    expect(leashLimit(CIRCLE, 1.5)).toBe(9.5);
    expect(isInLeash(ROOM, { x: 25.01, y: 21 }, 0.02)).toBe(true);
    expect(isInLeash(ROOM, { x: 25.03, y: 21 }, 0.02)).toBe(false);
  });

  it('reaches from a point to the farthest corner of the box, plus the home radius and the leash', () => {
    expect(leashReachFrom(ROOM, { x: 0, y: 0 })).toBeCloseTo(Math.hypot(25, 42), 9);
    expect(
      leashReachFrom({ ...ROOM, homeRadius: 1, leashRadius: 2 }, { x: 20, y: 21 }),
    ).toBeCloseTo(Math.hypot(20, 21) + 3, 9);
  });

  it('clamps, draws and cuts a circle leash exactly as the old boss zone circle did', () => {
    for (const margin of [0, 3, 20]) {
      for (const point of POINTS) {
        expect(clampToLeash(CIRCLE, point, margin)).toEqual(OLD.clamp(point, margin));
      }
      const oldRng = new SeededRandom(9);
      const newRng = new SeededRandom(9);
      for (let draw = 0; draw < 50; draw += 1) {
        expect(randomPointInLeash(CIRCLE, margin, () => newRng.nextFloat())).toEqual(
          OLD.roam(margin, oldRng),
        );
      }
    }
    for (const at of POINTS) {
      for (const facing of [
        { x: 1, y: 0 },
        { x: 0, y: -1 },
        { x: 0.6, y: 0.8 },
        { x: -0.8, y: 0.6 },
      ]) {
        expect(leashExitAlong(CIRCLE, at, facing)).toBe(OLD.exit(at, facing));
      }
    }
  });

  it('clamps a point into a box leash, a margin inside each edge', () => {
    expect(clampToLeash(ROOM, { x: 30, y: 21 }, 1)).toEqual({ x: 24, y: 21 });
    expect(clampToLeash(ROOM, { x: -5, y: -5 }, 1)).toEqual({ x: 1, y: 1 });
    expect(clampToLeash(ROOM, { x: 24.5, y: 21 }, 1)).toEqual({ x: 24, y: 21 });
    expect(clampToLeash(ROOM, { x: 12, y: 21 }, 1)).toEqual({ x: 12, y: 21 });
    // A margin past half a side leaves no room on that axis: the box's centre line.
    expect(clampToLeash(ROOM, { x: 30, y: 30 }, 13)).toEqual({ x: 12.5, y: 29 });
    // A rounded leash pulls toward the nearest point of its box, to the reach left by the margin.
    const pulled = clampToLeash(ROUNDED, { x: 10, y: 10 }, 1);
    expect(pulled.x).toBeCloseTo(2 + Math.SQRT1_2, 9);
    expect(pulled.y).toBeCloseTo(2 + Math.SQRT1_2, 9);
  });

  it('draws random points over the whole of a box or rounded leash less the margin, none outside', () => {
    const rng = new SeededRandom(5);
    const xs: number[] = [];
    for (let draw = 0; draw < 200; draw += 1) {
      const inRoom = randomPointInLeash(ROOM, 2, () => rng.nextFloat());
      expect(isPointInRect(inRoom, { x: 2, y: 2, width: 21, height: 38 })).toBe(true);
      xs.push(inRoom.x);
      const inRounded = randomPointInLeash(ROUNDED, 0.5, () => rng.nextFloat());
      expect(pastHomeEdge(ROUNDED, inRounded)).toBeLessThanOrEqual(1.5 - 0.5 + 1e-9);
    }
    // 200 even draws over the 21 m the margin leaves span most of it.
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(18);
  });

  it("cuts a line where it leaves a box or rounded leash, and measures a miss to the box's centre", () => {
    // From the room's centre east: 12.5 m to the east edge; north: 21 m.
    expect(leashExitAlong(ROOM, { x: 12.5, y: 21 }, { x: 1, y: 0 })).toBeCloseTo(12.5, 9);
    expect(leashExitAlong(ROOM, { x: 12.5, y: 21 }, { x: 0, y: -1 })).toBeCloseTo(21, 9);
    // From the rounded box's centre: 4 m to a side; along the diagonal through a corner arc.
    expect(leashExitAlong(ROUNDED, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(4, 9);
    const diagonal = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
    expect(leashExitAlong(ROUNDED, { x: 0, y: 0 }, diagonal)).toBeCloseTo(2 * Math.SQRT2 + 2, 9);
    // From 10 m east of the room, facing north: the line misses; the nearest point to the
    // centre is 21 m back along it.
    expect(leashExitAlong(ROOM, { x: 35, y: 42 }, { x: 0, y: -1 })).toBeCloseTo(21, 9);
  });
});
