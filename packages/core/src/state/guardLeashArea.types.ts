import type { Rect } from '../utils/geometry.types';

/**
 * The leash of a guard post (architecture 18 §7, DEC-461, DEC-486): the area within `homeRadius +
 * leashRadius` of `box`. This is the one place that holds leash geometry. Every guard and boss reads
 * its leash through it and the functions of `state/guardLeashArea.ts`. A circle home's box is of no
 * size at the home's centre, so its leash is a circle (`circleLeash`). The throne room's leash is
 * the room's box, with no radius past it. Plain data: a `GuardSlot` holds it.
 */
export type LeashArea = {
  /** The box the leash is measured from: of no size for a circle home, or the throne room's box. */
  readonly box: Rect;
  /** The home's edge lies this far round `box` (its collider radius; 0 for a box or a zone). */
  readonly homeRadius: number;
  /** Measured from the home's edge: the guard stays within this of it (the plan's `leashRadius`). */
  readonly leashRadius: number;
};
