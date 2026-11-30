import type { MapObject } from '../content/maps/mapObjects.types';
import type { Vec2 } from '../utils/geometry.types';
import type { MutableVec2 } from '../utils/vec2.types';
import { nearestPointOnPolygons } from '../utils/geometry';

/**
 * The piece of a structure's `body` that a hit from `from` lands on (a lane tower's fort wall; for
 * the Stronghold an outer wall or the throne, DEC-408), or `undefined` when one of the structure's
 * own objects (no `partOf`: a tower's keep) is nearer. `DamageSource` carries no hit point, so the
 * piece is the one nearest `from` (attack reach is measured to that nearest point,
 * `ReachQuery.aimPointOf`); the lower index wins a tie. `aim` is scratch space the call writes
 * into, so a caller can reuse one object.
 */
export const wallHitFrom = (
  body: readonly MapObject[],
  from: Vec2,
  aim: MutableVec2,
): MapObject | undefined => {
  let wall: MapObject | undefined;
  let wallGap = Number.POSITIVE_INFINITY;
  let ownGap = Number.POSITIVE_INFINITY;
  for (const object of body) {
    const gap = nearestPointOnPolygons(from, object.footprints, aim);
    if (object.partOf === undefined) ownGap = Math.min(ownGap, gap);
    else if (gap < wallGap) [wall, wallGap] = [object, gap];
  }
  return wallGap <= ownGap ? wall : undefined;
};
