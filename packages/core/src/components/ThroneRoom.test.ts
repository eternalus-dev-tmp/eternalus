import { describe, expect, it } from 'vitest';

import { ThroneRoom } from './ThroneRoom';

const BOUNDS = { x: 80, y: 430, width: 25, height: 42 };
const THRONE = { x: 103.5, y: 451 };

describe('ThroneRoom (DEC-461, HC-B77 (1))', () => {
  it('keeps copies of the throne point and the box it was given', () => {
    const throne = { ...THRONE };
    const bounds = { ...BOUNDS };
    const room = new ThroneRoom(throne, bounds);
    throne.x = 0;
    bounds.width = 1;

    expect(room.throne).toEqual(THRONE);
    expect(room.bounds).toEqual(BOUNDS);
  });

  it('takes a throne point on the edge of its box', () => {
    expect(new ThroneRoom({ x: 105, y: 472 }, BOUNDS).throne).toEqual({ x: 105, y: 472 });
  });

  it('rejects a value that is not finite, a side of no length and a throne point outside the box', () => {
    expect(() => new ThroneRoom({ x: Number.NaN, y: 451 }, BOUNDS)).toThrow(/finite/);
    expect(() => new ThroneRoom(THRONE, { ...BOUNDS, height: Number.POSITIVE_INFINITY })).toThrow(
      /finite/,
    );
    expect(() => new ThroneRoom(THRONE, { ...BOUNDS, width: 0 })).toThrow(/sides > 0/);
    expect(() => new ThroneRoom(THRONE, { ...BOUNDS, height: -1 })).toThrow(/sides > 0/);
    expect(() => new ThroneRoom({ x: 105.1, y: 451 }, BOUNDS)).toThrow(/inside its box/);
  });
});
