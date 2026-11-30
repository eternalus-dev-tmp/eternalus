import { describe, expect, it } from 'vitest';

import { Movement } from './Movement';

const STATS = { maxSpeed: 3, acceleration: 1, mass: 2 };

describe('Movement heading for one tick', () => {
  it('walks along a heading given for the tick and keeps its own for later (Fear, DEC-203)', () => {
    const movement = new Movement({ maxSpeed: 3, acceleration: 30, mass: 1 });
    movement.steer({ x: 1, y: 0 });

    movement.advance(1, { x: 0, y: -1 });

    expect(movement.velocity.x).toBe(0);
    expect(movement.velocity.y).toBeLessThan(0);
    expect(movement.heading).toEqual({ x: 1, y: 0 });
    movement.advance();
    expect(movement.velocity.y).toBe(0);
    expect(movement.velocity.x).toBeGreaterThan(0);
  });
});

describe('Movement', () => {
  it('adds a push to the next step only, on top of the velocity', () => {
    const movement = new Movement(STATS);
    movement.accelerateToward({ x: 1, y: 0 });

    movement.pushBy({ x: 0, y: 2 });
    movement.pushBy({ x: 0, y: 1 });
    expect(movement.pendingPush).toEqual({ x: 0, y: 3 });
    expect({ ...movement.takeStep() }).toEqual({ x: 1, y: 3 });
    expect(movement.pendingPush).toEqual({ x: 0, y: 0 });
    expect({ ...movement.takeStep() }).toEqual({ x: 1, y: 0 });
    expect(movement.velocity).toEqual({ x: 1, y: 0 });
  });

  it('ends the waiting push with the pushes under way on endPushes (a reset, LegendReset)', () => {
    const movement = new Movement(STATS);
    movement.pushBy({ x: 3, y: -4 });
    movement.push({ x: 2, y: 0 }, 2);

    movement.endPushes();

    expect(movement.pendingPush).toEqual({ x: 0, y: 0 });
    expect({ ...movement.takeForcedStep() }).toEqual({ x: 0, y: 0 });
    expect({ ...movement.takeStep() }).toEqual({ x: 0, y: 0 });
  });

  it('rejects a push that is not finite', () => {
    expect(() => {
      new Movement(STATS).pushBy({ x: Number.NaN, y: 0 });
    }).toThrow('finite');
  });

  it('starts stopped', () => {
    const movement = new Movement(STATS);

    expect(movement.speed).toBe(0);
    expect(movement.velocity).toEqual({ x: 0, y: 0 });
  });

  it('reaches maxSpeed after maxSpeed / acceleration ticks and never exceeds it', () => {
    const movement = new Movement(STATS);

    for (let tick = 0; tick < 3; tick += 1) {
      movement.accelerateToward({ x: 1, y: 0 });
    }
    expect(movement.speed).toBe(3);

    movement.accelerateToward({ x: 1, y: 0 });
    expect(movement.speed).toBe(3);
    expect(movement.velocity).toEqual({ x: 3, y: 0 });
  });

  it('points the velocity along the direction whatever its length', () => {
    const movement = new Movement(STATS);

    movement.accelerateToward({ x: 0, y: -10 });
    expect(movement.velocity).toEqual({ x: 0, y: -1 });
  });

  it('stops on a zero direction or stop()', () => {
    const movement = new Movement(STATS);
    movement.accelerateToward({ x: 1, y: 1 });

    movement.accelerateToward({ x: 0, y: 0 });
    expect(movement.speed).toBe(0);

    movement.accelerateToward({ x: 1, y: 1 });
    movement.stop();
    expect(movement.velocity).toEqual({ x: 0, y: 0 });
  });

  it('rejects stats that are not positive', () => {
    expect(() => new Movement({ ...STATS, mass: 0 })).toThrow('mass must be a positive number');
    expect(() => new Movement({ ...STATS, maxSpeed: -1 })).toThrow('maxSpeed');
  });

  it('steers toward a normalised heading and advances one tick at a time', () => {
    const movement = new Movement(STATS);

    movement.steer({ x: 0, y: 10 });
    expect(movement.heading).toEqual({ x: 0, y: 1 });

    movement.advance();
    movement.advance();
    expect(movement.speed).toBe(2);
    expect(movement.velocity).toEqual({ x: 0, y: 2 });
  });

  it('slows down by one tick of acceleration when the heading is zero, then rests', () => {
    const movement = new Movement(STATS);
    movement.steer({ x: 1, y: 0 });
    movement.advance();
    movement.advance();
    movement.advance();

    movement.steer({ x: 0, y: 0 });
    movement.advance();
    expect(movement.speed).toBe(2);
    expect(movement.velocity).toEqual({ x: 2, y: 0 });

    movement.advance();
    movement.advance();
    movement.advance();
    expect(movement.speed).toBe(0);
    expect(movement.velocity).toEqual({ x: 0, y: 0 });
  });

  it('drops the heading on stop and rejects a non-finite direction', () => {
    const movement = new Movement(STATS);
    movement.steer({ x: 1, y: 1 });

    movement.stop();
    expect(movement.heading).toEqual({ x: 0, y: 0 });
    expect(() => {
      movement.steer({ x: Number.NaN, y: 0 });
    }).toThrow('Movement direction must be finite');
  });

  it('updates velocity in place instead of allocating a new vector each tick', () => {
    const movement = new Movement(STATS);
    const velocity = movement.velocity;
    movement.steer({ x: 1, y: 0 });

    movement.advance();

    expect(movement.velocity).toBe(velocity);
  });
  it('keeps the movement strategy its definition selects', () => {
    expect(new Movement(STATS, 'lane-follow').strategyId).toBe('lane-follow');
    expect(new Movement(STATS).strategyId).toBeUndefined();
  });

  it('caps the speed by speedScale, and holds still at 0 without dropping the heading', () => {
    const movement = new Movement(STATS);
    movement.steer({ x: 1, y: 0 });

    for (let tick = 0; tick < 5; tick += 1) {
      movement.advance(0.5);
    }
    expect(movement.speed).toBe(1.5);

    movement.advance(0);
    expect(movement.speed).toBe(0);
    expect(movement.heading).toEqual({ x: 1, y: 0 });
  });

  it('speeds up by acceleration × accelerationScale toward a heading, slows down by acceleration alone', () => {
    const movement = new Movement({ maxSpeed: 10, acceleration: 1, mass: 1 });
    movement.steer({ x: 1, y: 0 });

    movement.advance(1, undefined, 1.5);
    movement.advance(1, undefined, 1.5);
    expect(movement.speed).toBe(3);

    movement.steer({ x: 0, y: 0 });
    movement.advance(1, undefined, 1.5);
    expect(movement.speed).toBe(2);
  });

  it('reports the top speed the last advance allowed, above maxSpeed for a scale above 1', () => {
    const movement = new Movement(STATS);
    movement.steer({ x: 1, y: 0 });
    expect(movement.topSpeed).toBe(STATS.maxSpeed);

    for (let tick = 0; tick < 5; tick += 1) {
      movement.advance(1.5);
    }
    expect(movement.topSpeed).toBe(STATS.maxSpeed * 1.5);
    expect(movement.speed).toBe(STATS.maxSpeed * 1.5);

    movement.advance();
    expect(movement.topSpeed).toBe(STATS.maxSpeed);
    expect(movement.speed).toBe(STATS.maxSpeed);
  });

  it('spreads a push evenly over its ticks, then stops pushing', () => {
    const movement = new Movement(STATS);
    movement.push({ x: 6, y: -3 }, 3);

    const steps = [1, 2, 3, 4].map(() => {
      const { x, y } = movement.takeForcedStep();
      return { x, y };
    });

    expect(steps).toEqual([
      { x: 2, y: -1 },
      { x: 2, y: -1 },
      { x: 2, y: -1 },
      { x: 0, y: 0 },
    ]);
    expect(movement.isForced).toBe(false);
  });

  it('adds pushes up as vectors, each over its own ticks (DEC-208: never last one wins)', () => {
    const movement = new Movement(STATS);
    movement.push({ x: 4, y: 0 }, 2);
    movement.push({ x: 0, y: 3 }, 3);
    movement.push({ x: -4, y: 0 }, 2);

    expect({ ...movement.takeForcedStep() }).toEqual({ x: 0, y: 1 });
    expect({ ...movement.takeForcedStep() }).toEqual({ x: 0, y: 1 });
    expect({ ...movement.takeForcedStep() }).toEqual({ x: 0, y: 1 });
    expect(movement.isForced).toBe(false);
  });

  it('leaves velocity and heading alone, and keeps a push going through stop()', () => {
    const movement = new Movement(STATS);
    movement.steer({ x: 1, y: 0 });
    movement.advance();
    movement.push({ x: 0, y: 2 }, 2);
    const velocity = { ...movement.velocity };

    expect(movement.velocity).toEqual(velocity);
    expect(movement.heading).toEqual({ x: 1, y: 0 });
    movement.stop();
    expect(movement.isForced).toBe(true);
    expect({ ...movement.takeForcedStep() }).toEqual({ x: 0, y: 1 });
  });

  it('rejects a non-finite push or one that does not last a whole positive number of ticks', () => {
    const movement = new Movement(STATS);

    expect(() => {
      movement.push({ x: Number.NaN, y: 0 }, 2);
    }).toThrow(/finite/);
    expect(() => {
      movement.push({ x: 1, y: 0 }, 0);
    }).toThrow(/whole number/);
    expect(() => {
      movement.push({ x: 1, y: 0 }, 1.5);
    }).toThrow(/whole number/);
    expect(movement.isForced).toBe(false);
  });

  it('caps the speed by the limit the entity sets, and has no limit until one is set', () => {
    const movement = new Movement({ maxSpeed: 3, acceleration: 3, mass: 2 });
    movement.steer({ x: 1, y: 0 });
    expect(movement.speedLimit).toBe(Number.POSITIVE_INFINITY);

    movement.limitSpeed(1.5);
    movement.advance();
    expect(movement.speedLimit).toBe(1.5);
    expect(movement.speed).toBe(1.5);
    expect(movement.topSpeed).toBe(1.5);
  });

  it('slows to the limit when it is lowered, and a limit above the status cap changes nothing', () => {
    const movement = new Movement({ maxSpeed: 3, acceleration: 3, mass: 2 });
    movement.steer({ x: 1, y: 0 });
    movement.advance();

    movement.limitSpeed(1);
    movement.advance();
    expect(movement.speed).toBe(1);

    movement.limitSpeed(10);
    movement.advance(0.5);
    expect(movement.speed).toBe(1.5);
  });

  it('rejects a negative speed limit', () => {
    expect(() => {
      new Movement(STATS).limitSpeed(-1);
    }).toThrow('speed limit');
  });

  describe('with momentum (Wrecking Run, DEC-307)', () => {
    const MOMENTUM = { walkSpeed: 1, rampDuration: 4, grip: 0.5 };
    /** A momentum unit at top speed, heading east: walk speed in 1 tick, then 4 ticks of ramp. */
    const atTopSpeed = (): Movement => {
      const movement = new Movement({ ...STATS, momentum: MOMENTUM });
      movement.steer({ x: 1, y: 0 });
      for (let tick = 0; tick < 5; tick += 1) {
        movement.advance();
      }
      return movement;
    };

    it('slides on a reverse by one tick of grip instead of flipping the velocity', () => {
      const movement = atTopSpeed();
      expect(movement.velocity).toEqual({ x: 3, y: 0 });

      movement.steer({ x: -1, y: 0 });
      movement.advance();

      expect(movement.velocity).toEqual({ x: 2.5, y: 0 });
      expect(movement.speed).toBe(2.5);
    });

    it('passes accelerationScale to its drive: the ramp builds faster, a reverse brakes at the same grip (Berserk, DEC-382 (R5))', () => {
      const movement = new Movement({ ...STATS, momentum: MOMENTUM });
      movement.steer({ x: 1, y: 0 });

      movement.advance(1, undefined, 1.5);
      expect(movement.speed).toBeCloseTo(1, 12); // walk speed: the fast part stops there
      movement.advance(1, undefined, 1.5);
      expect(movement.speed).toBeCloseTo(1.75, 12); // one tick of ramp, 0.5 × 1.5

      movement.steer({ x: -1, y: 0 });
      movement.advance(1, undefined, 1.5);
      expect(movement.speed).toBeCloseTo(1.25, 12); // one tick of grip, 0.5
    });

    it('stops dead when a block takes its move head-on', () => {
      const movement = atTopSpeed();

      movement.hitBlock([{ x: -1, y: 0 }]);

      expect(movement.speed).toBe(0);
      expect(movement.velocity).toEqual({ x: 0, y: 0 });
      expect(movement.wallNormals).toEqual([{ x: -1, y: 0 }]);
    });

    it('slides to a stop at grip when a stun takes away its drive, and keeps its heading (DEC-330, F3)', () => {
      const movement = atTopSpeed();

      movement.advance(0);
      expect(movement.speed).toBeCloseTo(2.5, 12);
      expect(movement.topSpeed).toBe(3);
      for (let tick = 0; tick < 5; tick += 1) movement.advance(0);

      expect(movement.speed).toBeCloseTo(0, 12);
      expect(movement.heading).toEqual({ x: 1, y: 0 });
    });

    it('slides down to the top a slow lowers at grip, then builds up again after it', () => {
      const movement = atTopSpeed();

      movement.advance(0.5);
      expect(movement.speed).toBe(2.5);
      movement.advance(0.5);
      movement.advance(0.5);
      movement.advance(0.5);
      expect(movement.speed).toBe(1.5);
      expect(movement.topSpeed).toBe(1.5);
      movement.advance();
      expect(movement.speed).toBe(2);
    });

    it('slides down to its top at grip when enraged ends, as after a slow (DEC-330 (2))', () => {
      const movement = atTopSpeed();
      for (let tick = 0; tick < 3; tick += 1) movement.advance(1.5);
      expect(movement.speed).toBe(4.5);

      movement.advance();
      expect(movement.speed).toBe(4);
      expect(movement.topSpeed).toBe(4.5);
      movement.advance();
      movement.advance();
      expect(movement.speed).toBe(3);
      movement.advance();
      expect(movement.speed).toBe(3);
    });

    it('stops at once and keeps its heading while the match holds every unit (the countdown)', () => {
      const movement = atTopSpeed();

      movement.hold();

      expect(movement.speed).toBe(0);
      expect(movement.velocity).toEqual({ x: 0, y: 0 });
      expect(movement.topSpeed).toBe(0);
      expect(movement.heading).toEqual({ x: 1, y: 0 });
    });

    it('is still cut at once by the limit it sets itself (DEC-314 (4))', () => {
      const movement = atTopSpeed();

      movement.limitSpeed(1);
      movement.advance();

      expect(movement.speed).toBe(1);
    });

    it('forgets the walls it touched when it stops, as a unit put somewhere new', () => {
      const movement = atTopSpeed();
      movement.hitBlock([{ x: -1, y: 0 }]);

      movement.stop();

      expect(movement.wallNormals).toEqual([]);
    });

    it('rejects a walk speed that is not below maxSpeed and a momentum value that is not positive', () => {
      expect(() => new Movement({ ...STATS, momentum: { ...MOMENTUM, walkSpeed: 3 } })).toThrow(
        /walkSpeed/,
      );
      expect(() => new Movement({ ...STATS, momentum: { ...MOMENTUM, grip: -1 } })).toThrow(/grip/);
    });
  });

  it('keeps its speed on hitBlock without momentum: the heading re-points it every tick', () => {
    const movement = new Movement(STATS);
    movement.steer({ x: 1, y: 0 });
    movement.advance();
    movement.advance();

    movement.hitBlock([{ x: -1, y: 0 }]);

    expect(movement.speed).toBe(2);
    expect(movement.velocity).toEqual({ x: 2, y: 0 });
    expect(movement.wallNormals).toEqual([]);
  });
});
