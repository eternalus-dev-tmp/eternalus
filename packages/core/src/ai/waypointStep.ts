import type { PathQuery } from '../state/PathQuery.types';
import type { Vec2 } from '../utils/geometry.types';
import type { MutableVec2 } from '../utils/vec2.types';
import type { WaypointCache, WaypointRules, WaypointStep } from './waypointStep.types';

/** The squared distance between `(ax, ay)` and `(bx, by)`. */
const gapSquared = (ax: number, ay: number, bx: number, by: number): number =>
  (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

/**
 * Writes the cached waypoint into `out` and returns `true` when it still serves `goal`: the map has
 * not changed since that search (`PathQuery.version`), the goal is within `arrivalDistance` of the
 * cached one, the straight line to the goal is still blocked, the waypoint is farther than
 * `arrivalDistance` from the walker but nearer than the goal (still on the way, even after a
 * shove), and the straight line to it is clear.
 */
const reusesCache = (
  paths: PathQuery,
  from: Vec2,
  goal: Vec2,
  out: MutableVec2,
  { memory, arrivalDistance }: WaypointCache,
): boolean => {
  const { pathGoalX, pathGoalY, pathStepX, pathStepY, pathVersion } = memory;
  if (pathGoalX === null || pathGoalY === null || pathStepX === null || pathStepY === null) {
    return false;
  }
  if (pathVersion !== paths.version) {
    return false;
  }
  const reach = arrivalDistance * arrivalDistance;
  const toStep = gapSquared(pathStepX, pathStepY, from.x, from.y);
  const isOnTheWay =
    gapSquared(pathGoalX, pathGoalY, goal.x, goal.y) <= reach &&
    toStep > reach &&
    toStep < gapSquared(goal.x, goal.y, from.x, from.y) &&
    !paths.isLineClear(from, goal);
  if (!isOnTheWay) {
    return false;
  }
  out.x = pathStepX;
  out.y = pathStepY;
  return paths.isLineClear(from, out);
};

/**
 * One step of waypoint steering (architecture 11 §6, DEC-486), shared by bot Legends
 * (`BotMovement.moveTo`) and the Sovereign: writes into `out` where a walker at `from` heads next
 * for `goal`. With a clear straight line, or no pathfinder, that is `goal` itself: `paths` searches
 * only while the line is blocked. A cached waypoint that still serves is reused instead of a new
 * search (`rules.cache`), and a waypoint `rules.isAccepted` refuses counts as no way.
 *
 * @returns What it wrote (`WaypointStep`): the caller caches a `searched` waypoint and forgets
 *   its cache on `goal` or `none`.
 */
export const waypointStep = (
  paths: PathQuery | null,
  from: Vec2,
  goal: Vec2,
  out: MutableVec2,
  rules: WaypointRules = {},
): WaypointStep => {
  let step: WaypointStep;
  if (paths === null) {
    out.x = goal.x;
    out.y = goal.y;
    step = 'goal';
  } else if (rules.cache !== undefined && reusesCache(paths, from, goal, out, rules.cache)) {
    step = 'cached';
  } else if (!paths.waypoint(from, goal, out)) {
    return 'none';
  } else {
    // `PathQuery.waypoint` promises an exact copy of a goal it did not search for, so an exact
    // comparison tells a searched waypoint from the goal itself.
    step = out.x !== goal.x || out.y !== goal.y ? 'searched' : 'goal';
  }
  return rules.isAccepted === undefined || rules.isAccepted(out) ? step : 'none';
};
