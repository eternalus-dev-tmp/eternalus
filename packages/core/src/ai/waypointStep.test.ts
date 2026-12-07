import { describe, expect, it } from 'vitest';

import type { PathQuery } from '../state/PathQuery.types';
import type { Vec2 } from '../utils/geometry.types';
import { waypointStep } from './waypointStep';
import type { WaypointMemory } from './waypointStep.types';

const FROM = { x: 0, y: 0 };
const GOAL = { x: 20, y: 0 };
/** The A* waypoint round the blocked ground between `FROM` and `GOAL`. */
const ROUND = { x: 10, y: 6 };
const NO_CACHE: WaypointMemory = {
  pathGoalX: null,
  pathGoalY: null,
  pathStepX: null,
  pathStepY: null,
  pathVersion: null,
};
/** A cache of the search `FROM` → `GOAL` on map version 3. */
const CACHED: WaypointMemory = {
  pathGoalX: GOAL.x,
  pathGoalY: GOAL.y,
  pathStepX: ROUND.x,
  pathStepY: ROUND.y,
  pathVersion: 3,
};

/**
 * A pathfinder on map version 3: the line to `GOAL` is blocked unless `isClear`; a search gives
 * `ROUND` (or no way with `hasWay` false), or the goal itself on a clear line. It counts searches.
 */
const pathsWith = ({ isClear = false, hasWay = true } = {}) => {
  let searches = 0;
  const paths: PathQuery = {
    version: 3,
    waypoint: (_start, goal, out) => {
      searches += 1;
      const step = isClear ? goal : ROUND;
      out.x = step.x;
      out.y = step.y;
      return hasWay;
    },
    exitWaypoint: () => false,
    isLineClear: (_start, end) => isClear || end.x !== GOAL.x || end.y !== GOAL.y,
  };
  return { paths, searches: () => searches };
};

describe('waypointStep (DEC-486)', () => {
  it('heads straight for the goal on a clear line or with no pathfinder', () => {
    const out = { x: 0, y: 0 };
    expect(waypointStep(pathsWith({ isClear: true }).paths, FROM, GOAL, out)).toBe('goal');
    expect(out).toEqual(GOAL);
    const none = { x: 0, y: 0 };
    expect(waypointStep(null, FROM, GOAL, none)).toBe('goal');
    expect(none).toEqual(GOAL);
  });

  it('gives the searched waypoint round blocked ground, and none when there is no way', () => {
    const out = { x: 0, y: 0 };
    expect(waypointStep(pathsWith().paths, FROM, GOAL, out)).toBe('searched');
    expect(out).toEqual(ROUND);
    expect(waypointStep(pathsWith({ hasWay: false }).paths, FROM, GOAL, out)).toBe('none');
  });

  it('counts a waypoint the walker does not accept as no way', () => {
    const out = { x: 0, y: 0 };
    const isAccepted = (point: Vec2): boolean => point.y <= 5;

    expect(waypointStep(pathsWith().paths, FROM, GOAL, out, { isAccepted })).toBe('none');
    expect(waypointStep(pathsWith({ isClear: true }).paths, FROM, GOAL, out, { isAccepted })).toBe(
      'goal',
    );
  });

  it('reuses a cached waypoint that still serves the goal, with no new search', () => {
    const { paths, searches } = pathsWith();
    const out = { x: 0, y: 0 };

    expect(
      waypointStep(paths, FROM, GOAL, out, { cache: { memory: CACHED, arrivalDistance: 1 } }),
    ).toBe('cached');
    expect(out).toEqual(ROUND);
    expect(searches()).toBe(0);
  });

  it('searches again for a cache of another map version, another goal, or none', () => {
    for (const memory of [
      { ...CACHED, pathVersion: 2 },
      { ...CACHED, pathGoalX: GOAL.x + 5 },
      NO_CACHE,
    ]) {
      const { paths, searches } = pathsWith();
      const out = { x: 0, y: 0 };

      expect(waypointStep(paths, FROM, GOAL, out, { cache: { memory, arrivalDistance: 1 } })).toBe(
        'searched',
      );
      expect(searches()).toBe(1);
    }
  });
});
