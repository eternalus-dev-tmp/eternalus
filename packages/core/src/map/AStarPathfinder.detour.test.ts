import { describe, expect, it } from 'vitest';

import { BLOCKED_LANE_MAP } from './__fixtures__/blockedLaneMap';
import { AStarPathfinder } from './AStarPathfinder';
import { WorldMap } from './WorldMap';

/** 10000 cells of 2 m; a blocked end snaps up to 4 cells. */
const LIMITS = { maxSearchArea: 40_000, snapCells: 4 };
/** The middle of the pocket (cell 12, 7). */
const INSIDE = { x: 25, y: 15 };
/** Open ground east of the pocket. */
const OUTSIDE = { x: 60, y: 15 };

/**
 * The blocked-lane map without its rift, on 2 m cells, with four thin walls round (25, 15): x
 * 20..30 and y 10..20. The grid blocks every cell a wall touches, so the 3 x 3 cells inside are a
 * pocket with no way out on the grid.
 */
const pocketGrid = () => {
  const grid = WorldMap.fromDefinition({ ...BLOCKED_LANE_MAP, terrain: [] }, 2, () => false);
  const walls = [
    [20, 10, 20.5, 20],
    [29.5, 10, 30, 20],
    [20, 10, 30, 10.5],
    [20, 19.5, 30, 20],
  ];
  for (const [left = 0, top = 0, right = 0, bottom = 0] of walls) {
    grid.stampFootprint([
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ]);
  }
  return grid;
};

describe('AStarPathfinder.detourWaypoint (a stuck unit’s detour, DEC-436)', () => {
  it('answers as waypoint does when there is a way', () => {
    const finder = new AStarPathfinder(pocketGrid(), LIMITS);
    const out = { x: 0, y: 0 };

    expect(finder.detourWaypoint(OUTSIDE, { x: 100, y: 15 }, out)).toBe(true);
    expect(out).toEqual({ x: 100, y: 15 });
  });

  it('leads a walker in a pocket the grid closed to the nearest open cell outside it', () => {
    const finder = new AStarPathfinder(pocketGrid(), LIMITS);
    const out = { x: 0, y: 0 };
    expect(finder.waypoint(INSIDE, OUTSIDE, out)).toBe(false);

    expect(finder.detourWaypoint(INSIDE, OUTSIDE, out)).toBe(true);
    // Cell (12, 4), just north of the top wall: the first of the nearest cells outside, by index.
    expect(out).toEqual({ x: 25, y: 9 });
  });

  it('finds no way out when no open cell outside the pocket lies within snapCells', () => {
    const finder = new AStarPathfinder(pocketGrid(), { ...LIMITS, snapCells: 2 });

    expect(finder.detourWaypoint(INSIDE, OUTSIDE, { x: 0, y: 0 })).toBe(false);
  });

  it('gives a walker far outside no detour to a goal sealed in the pocket', () => {
    const finder = new AStarPathfinder(pocketGrid(), LIMITS);

    // The whole map outside the pocket is searched and none of it is a way in. No open cell
    // outside that ground lies within snapCells of the walker, so there is no exit cell.
    expect(finder.detourWaypoint(OUTSIDE, INSIDE, { x: 0, y: 0 })).toBe(false);
  });

  it('gives a search that runs out of budget no detour, even beside the pocket', () => {
    const tight = new AStarPathfinder(pocketGrid(), { ...LIMITS, maxSearchArea: 400 });
    // Open ground west of the pocket: cell (8, 7), 3 cells from the open cell (11, 7) inside it
    // across the thin wall that blocks column 10.
    const beside = { x: 17, y: 15 };

    // From far outside the pocket, a search that runs out of budget gives no detour either.
    expect(tight.detourWaypoint(OUTSIDE, INSIDE, { x: 0, y: 0 })).toBe(false);
    // The walker's start ground is not a pocket; its search only ran out of budget (100 cells,
    // fewer than the map outside the pocket), so there is no detour through the wall.
    expect(tight.detourWaypoint(beside, INSIDE, { x: 0, y: 0 })).toBe(false);
  });
});
