import { sqrt } from '../utils/deterministicMath';
import { distanceSquaredToRect, farthestDistanceSquaredToRect } from '../utils/geometry';
import type { Vec2 } from '../utils/geometry.types';
import type { GuardSlot } from './GuardStore.types';

/** The fields of a guard post that shape its leash. */
type LeashArea = Pick<GuardSlot, 'homeBox' | 'homeRadius' | 'leashRadius'>;

/**
 * How far `point` lies past the edge of `post`'s home (architecture 18 §7, DEC-461): its distance
 * to the home box less the home radius. A circle home's box is its centre, of no size, so this is
 * exactly the distance past its circle (negative inside it); the throne room's box has radius 0,
 * so this is the distance past the box (0 inside it). A point is in the leash while this is at
 * most `leashRadius`.
 */
export const pastHomeEdge = ({ homeBox, homeRadius }: LeashArea, point: Vec2): number =>
  sqrt(distanceSquaredToRect(point, homeBox)) - homeRadius;

/**
 * How far the leash of `post` reaches from `point`: a circle of this radius round `point` holds
 * the whole leash (the farthest corner of the home box, plus the home radius and the leash).
 */
export const leashReachFrom = (
  { homeBox, homeRadius, leashRadius }: LeashArea,
  point: Vec2,
): number => sqrt(farthestDistanceSquaredToRect(point, homeBox)) + homeRadius + leashRadius;
