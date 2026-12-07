import type { Vec2 } from '../utils/geometry.types';

/**
 * A walker's cached A\* waypoint (architecture 11 §6), as a bot Legend's memory holds it: the goal
 * of the last search, the waypoint it gave and the `PathQuery.version` it ran on; all `null` when
 * none is cached.
 */
export type WaypointMemory = {
  /** x of the last A\* search's destination; `null` when none is cached. */
  readonly pathGoalX: number | null;
  /** y of the last A\* search's destination; `null` when none is cached. */
  readonly pathGoalY: number | null;
  /** x of the waypoint that search gave; `null` when none is cached. */
  readonly pathStepX: number | null;
  /** y of the waypoint that search gave; `null` when none is cached. */
  readonly pathStepY: number | null;
  /** `PathQuery.version` when that search ran; `null` when none is cached. */
  readonly pathVersion: number | null;
};

/**
 * A walker's waypoint cache for `waypointStep`: the memory that holds it, and the distance within
 * which the walker counts as there (`arrivalDistance`).
 */
export type WaypointCache = { readonly memory: WaypointMemory; readonly arrivalDistance: number };

/** How `waypointStep` treats one walker; each rule is optional. */
export type WaypointRules = {
  /**
   * The walker's cached waypoint, reused instead of a new search while it still serves the goal.
   * Without it, each step searches while the line is blocked.
   */
  readonly cache?: WaypointCache;
  /** Accept only a waypoint for which this holds (the Sovereign: inside his room's box). */
  readonly isAccepted?: (point: Vec2) => boolean;
};

/**
 * What `waypointStep` wrote into its `out`: `goal` (the line is clear, or there is no
 * pathfinder), `searched` (a new A\* waypoint, for the walker to cache), `cached` (the cached
 * waypoint), or `none` (no way, or a waypoint the walker does not accept; `out` means nothing).
 */
export type WaypointStep = 'none' | 'goal' | 'searched' | 'cached';
