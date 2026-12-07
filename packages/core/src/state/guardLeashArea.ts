import { sqrt } from '../utils/deterministicMath';
import { distanceSquaredToRect, farthestDistanceSquaredToRect, pointRect } from '../utils/geometry';
import type { Rect, Vec2 } from '../utils/geometry.types';
import type { LeashArea } from './guardLeashArea.types';

/**
 * The leash of a circle home (architecture 18 §7): a box of no size at `centre`, so the leash is the
 * circle of `homeRadius + leashRadius` round `centre`.
 */
export const circleLeash = (centre: Vec2, homeRadius: number, leashRadius: number): LeashArea => ({
  box: pointRect(centre),
  homeRadius,
  leashRadius,
});

/** The centre of `area`'s box: a circle home's centre. */
export const leashCentre = ({ box }: LeashArea): Vec2 => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});

/**
 * How far `point` lies past the edge of `area`'s home (architecture 18 §7, DEC-461): its distance
 * to the home box less the home radius. A circle home's box is its centre, of no size, so this is
 * exactly the distance past its circle (negative inside it); the throne room's box has radius 0,
 * so this is the distance past the box (0 inside it).
 */
export const pastHomeEdge = ({ box, homeRadius }: LeashArea, point: Vec2): number =>
  sqrt(distanceSquaredToRect(point, box)) - homeRadius;

/** How far past the home's edge the leash reaches: `leashRadius`, plus `tolerance` (0 by default). */
export const leashLimit = ({ leashRadius }: LeashArea, tolerance = 0): number =>
  leashRadius + tolerance;

/**
 * Whether `point` is in the leash: at most `leashLimit` past the home's edge (`pastHomeEdge`).
 * `tolerance` widens it, as `guard-within-leash` allows.
 */
export const isInLeash = (area: LeashArea, point: Vec2, tolerance = 0): boolean =>
  pastHomeEdge(area, point) <= leashLimit(area, tolerance);

/**
 * How far the leash of `area` reaches from `point`: a circle of this radius round `point` holds
 * the whole leash (the farthest corner of the home box, plus the home radius and the leash).
 */
export const leashReachFrom = ({ box, homeRadius, leashRadius }: LeashArea, point: Vec2): number =>
  sqrt(farthestDistanceSquaredToRect(point, box)) + homeRadius + leashRadius;

/**
 * `area` shrunk by `margin`: its core box and the reach round it. The core is the box itself until
 * the margin passes the home radius and the leash; then the box shrinks by the rest, and a side
 * with no room left takes the box's centre on that axis.
 */
const shrunk = (
  { box, homeRadius, leashRadius }: LeashArea,
  margin: number,
): { readonly core: Rect; readonly reach: number } => {
  const grow = homeRadius + leashRadius;
  const inset = Math.max(0, margin - grow);
  const side = (start: number, size: number): readonly [number, number] =>
    size <= 2 * inset ? [start + size / 2, 0] : [start + inset, size - 2 * inset];
  const [x, width] = side(box.x, box.width);
  const [y, height] = side(box.y, box.height);
  return { core: { x, y, width, height }, reach: Math.max(0, grow - margin) };
};

/**
 * `point`, pulled in to at most `margin` inside the edge of `area`: unchanged when it is that far
 * in, else the nearest such point (toward the nearest point of the box). A circle home pulls it
 * straight toward its centre, as a boss's zone always did.
 */
export const clampToLeash = (area: LeashArea, point: Vec2, margin: number): Vec2 => {
  const { core, reach } = shrunk(area, margin);
  const near = {
    x: Math.min(Math.max(point.x, core.x), core.x + core.width),
    y: Math.min(Math.max(point.y, core.y), core.y + core.height),
  };
  const out = sqrt((point.x - near.x) ** 2 + (point.y - near.y) ** 2);
  return out <= reach
    ? point
    : {
        x: near.x + ((point.x - near.x) * reach) / out,
        y: near.y + ((point.y - near.y) * reach) / out,
      };
};

/**
 * A point drawn evenly from `area` shrunk by `margin`, by rejection sampling: each try takes two
 * numbers in [0, 1) from `nextFloat` (a seeded RNG) for a point in the box round it, and keeps the
 * first point inside. The test is made on the offsets from the centre, so a circle home draws
 * exactly the points a boss's circle zone drew.
 */
export const randomPointInLeash = (
  area: LeashArea,
  margin: number,
  nextFloat: () => number,
): Vec2 => {
  const { core, reach } = shrunk(area, margin);
  const halfWidth = core.width / 2;
  const halfHeight = core.height / 2;
  const centred = { x: -halfWidth, y: -halfHeight, width: core.width, height: core.height };
  for (;;) {
    const x = (2 * nextFloat() - 1) * (halfWidth + reach);
    const y = (2 * nextFloat() - 1) * (halfHeight + reach);
    if (distanceSquaredToRect({ x, y }, centred) <= reach * reach) {
      return { x: core.x + halfWidth + x, y: core.y + halfHeight + y };
    }
  }
};

/** Where the line from `from` along `direction` last leaves `rect`; -∞ when it misses it. */
const rectExit = (from: Vec2, direction: Vec2, rect: Rect): number => {
  let enter = Number.NEGATIVE_INFINITY;
  let leave = Number.POSITIVE_INFINITY;
  const axes = [
    [from.x, direction.x, rect.x, rect.x + rect.width],
    [from.y, direction.y, rect.y, rect.y + rect.height],
  ] as const;
  for (const [start, step, low, high] of axes) {
    if (step === 0) {
      if (start < low || start > high) return Number.NEGATIVE_INFINITY;
      continue;
    }
    const first = (low - start) / step;
    const second = (high - start) / step;
    enter = Math.max(enter, Math.min(first, second));
    leave = Math.min(leave, Math.max(first, second));
  }
  return enter <= leave ? leave : Number.NEGATIVE_INFINITY;
};

/**
 * How far along the unit `direction` from `from` the line last leaves `area` (a boss's strip move
 * stops there, FR-045). The leash is four discs round the box's corners and, where the box has
 * size, the box grown on two sides at a time; the line leaves the whole where it leaves the last of
 * them. A circle home has one disc, so this is the circle's far crossing. When the line misses the
 * leash (`from` is outside it), this is how far along it the line comes nearest the box's centre.
 */
export const leashExitAlong = (area: LeashArea, from: Vec2, direction: Vec2): number => {
  const { box } = area;
  const grow = area.homeRadius + area.leashRadius;
  let exit = Number.NEGATIVE_INFINITY;
  for (const x of [box.x, box.x + box.width]) {
    for (const y of [box.y, box.y + box.height]) {
      // |from + t·direction − corner| = grow: t = −b + √(b² − c), b = o·direction, c = |o|² − grow².
      const ox = from.x - x;
      const oy = from.y - y;
      const b = ox * direction.x + oy * direction.y;
      const c = ox * ox + oy * oy - grow * grow;
      if (b * b - c >= 0) exit = Math.max(exit, -b + sqrt(Math.max(0, b * b - c)));
    }
  }
  if (box.height > 0) {
    const wide = { x: box.x - grow, y: box.y, width: box.width + 2 * grow, height: box.height };
    exit = Math.max(exit, rectExit(from, direction, wide));
  }
  if (box.width > 0) {
    const tall = { x: box.x, y: box.y - grow, width: box.width, height: box.height + 2 * grow };
    exit = Math.max(exit, rectExit(from, direction, tall));
  }
  if (exit > Number.NEGATIVE_INFINITY) return exit;
  const centre = leashCentre(area);
  return -((from.x - centre.x) * direction.x + (from.y - centre.y) * direction.y);
};
