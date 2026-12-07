import type { WaypointMemory } from './waypointStep.types';

/** A bot memory's path cache when it holds no path (`WaypointMemory`, 11 §6). */
export const NO_PATH = {
  pathGoalX: null,
  pathGoalY: null,
  pathStepX: null,
  pathStepY: null,
  pathVersion: null,
} as const satisfies WaypointMemory;
