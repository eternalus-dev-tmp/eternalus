import { cos, sin, sqrt } from './deterministicMath';
import type { Circle, Polygon, Rect, Vec2 } from './geometry.types';
import type { MutableVec2 } from './vec2.types';

/** Radians per degree; angles in content are authored in degrees. */
export const RADIANS_PER_DEGREE = Math.PI / 180;

/** Straight-line distance between two points (`sqrt` is exactly rounded, so it is deterministic). */
export const distance = (a: Vec2, b: Vec2): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
};

/** The point a fraction `t` of the way from `a` to `b`. */
export const lerpPoint = (a: Vec2, b: Vec2, t: number): Vec2 => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});

/**
 * The point `radius` away from `centre` in direction `angle` (radians, 0 = east, clockwise on
 * screen). The map code's only trigonometry, through `utils/deterministicMath.ts` (ADR 0012); the
 * golden-hash test in `MapGenerator.test.ts` catches drift.
 */
export const polarPoint = (centre: Vec2, radius: number, angle: number): Vec2 => ({
  x: centre.x + cos(angle) * radius,
  y: centre.y + sin(angle) * radius,
});

/** A regular polygon with `sides` corners around `centre`, used as a round footprint. */
export const regularPolygon = (centre: Vec2, radius: number, sides: number): Polygon =>
  Array.from({ length: sides }, (_, index) =>
    polarPoint(centre, radius, (index / sides) * 2 * Math.PI),
  );

/** Whether `point` lies inside `polygon` (even-odd rule; points on an edge may go either way). */
export const isPointInPolygon = (point: Vec2, polygon: Polygon): boolean => {
  let isInside = false;
  polygon.forEach((current, index) => {
    const previous = polygon[(index + polygon.length - 1) % polygon.length] ?? current;
    const crossesRow = current.y > point.y !== previous.y > point.y;
    if (crossesRow) {
      const edgeX =
        current.x + ((point.y - current.y) / (previous.y - current.y)) * (previous.x - current.x);
      if (point.x < edgeX) {
        isInside = !isInside;
      }
    }
  });
  return isInside;
};

/** Whether `polygon` has at least 3 corners and every corner is finite. */
export const isPolygon = (polygon: Polygon): boolean =>
  polygon.length >= 3 && polygon.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));

/**
 * Whether the ray from `start` along `direction` (each `start + t × direction` with t ≥ 0)
 * crosses an edge of `polygon`, closing edge included. A start inside the polygon always crosses
 * on its way out. An edge parallel to the ray is skipped; a zero direction is no ray (`false`).
 */
export const doesRayCrossPolygon = (start: Vec2, direction: Vec2, polygon: Polygon): boolean =>
  polygon.some((corner, index) => {
    const next = polygon[(index + 1) % polygon.length] ?? corner;
    const edge = { x: next.x - corner.x, y: next.y - corner.y };
    const cross = direction.x * edge.y - direction.y * edge.x;
    if (cross === 0) {
      return false;
    }
    const offset = { x: corner.x - start.x, y: corner.y - start.y };
    const t = (offset.x * edge.y - offset.y * edge.x) / cross;
    const u = (offset.x * direction.y - offset.y * direction.x) / cross;
    return t >= 0 && u >= 0 && u <= 1;
  });

/** Whether `point` lies in the upright rectangle `rect`, edges included. */
export const isPointInRect = ({ x, y }: Vec2, rect: Rect): boolean =>
  x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;

/**
 * The squared distance from `point` to the upright rectangle `rect`: 0 inside it or on its edge,
 * else to its nearest edge or corner. Squared, so a caller compares it with a squared radius.
 */
export const distanceSquaredToRect = ({ x, y }: Vec2, rect: Rect): number => {
  const dx = Math.max(rect.x - x, 0, x - (rect.x + rect.width));
  const dy = Math.max(rect.y - y, 0, y - (rect.y + rect.height));
  return dx * dx + dy * dy;
};

/**
 * A rectangle of no size at `point`. A circle anchor is this box grown by its radius, so one box
 * rule serves a circle and a box, and distances to it are exactly the distances to `point`.
 */
export const pointRect = ({ x, y }: Vec2): Rect => ({ x, y, width: 0, height: 0 });

/** `rect` grown by `by` on every side; a negative `by` shrinks it. */
export const growRect = (rect: Rect, by: number): Rect => ({
  x: rect.x - by,
  y: rect.y - by,
  width: rect.width + 2 * by,
  height: rect.height + 2 * by,
});

/**
 * `point` clamped, per axis, into `rect` less `inset` on each side. An axis no wider than twice
 * `inset` has no room left, so the point takes the rectangle's centre on that axis.
 */
export const clampToRect = (point: Vec2, rect: Rect, inset: number): Vec2 => {
  const clamp = (value: number, start: number, size: number): number =>
    size <= 2 * inset
      ? start + size / 2
      : Math.min(Math.max(value, start + inset), start + size - inset);
  return { x: clamp(point.x, rect.x, rect.width), y: clamp(point.y, rect.y, rect.height) };
};

/** The squared distance from `point` to the corner of `rect` farthest from it. */
export const farthestDistanceSquaredToRect = ({ x, y }: Vec2, rect: Rect): number => {
  const dx = Math.max(Math.abs(x - rect.x), Math.abs(x - (rect.x + rect.width)));
  const dy = Math.max(Math.abs(y - rect.y), Math.abs(y - (rect.y + rect.height)));
  return dx * dx + dy * dy;
};

/** The smallest circle that holds `rect`: round its centre, through its corners. */
export const circleAroundRect = (rect: Rect): Circle => ({
  center: { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 },
  radius: sqrt(rect.width * rect.width + rect.height * rect.height) / 2,
});

/** Whether two upright rectangles overlap or touch, edges included. */
export const doRectsOverlap = (a: Rect, b: Rect): boolean =>
  a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;

/**
 * Whether `point` lies inside any of `polygons`: the one point-in-footprint test shared by a
 * capture zone's floor (`ZoneArea.contains`) and the building at a point (`findBuildingAt`).
 */
export const isPointInAnyPolygon = (point: Vec2, polygons: readonly Polygon[]): boolean =>
  polygons.some((polygon) => isPointInPolygon(point, polygon));

/** The point of the segment from `a` to `b` nearest to `point`. */
export const closestPointOnSegment = (point: Vec2, a: Vec2, b: Vec2): Vec2 => {
  const lengthSquared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
  if (lengthSquared === 0) {
    return a;
  }
  const t = ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / lengthSquared;
  return lerpPoint(a, b, Math.min(Math.max(t, 0), 1));
};

/** Shortest distance from `point` to the segment from `a` to `b`. */
export const distanceToSegment = (point: Vec2, a: Vec2, b: Vec2): number =>
  distance(point, closestPointOnSegment(point, a, b));

/** Shortest distance from `point` to a polyline. `Infinity` for an empty path. */
export const distanceToPath = (point: Vec2, path: readonly Vec2[]): number =>
  path.reduce((best, current, index) => {
    const next = path[index + 1];
    const candidate =
      next === undefined ? distance(point, current) : distanceToSegment(point, current, next);
    return Math.min(best, candidate);
  }, Number.POSITIVE_INFINITY);

/**
 * Writes into `out` the point of the polygons' outlines (closing edges included) nearest to
 * `point` and returns its distance; `Infinity`, leaving `out` as it was, without corners. A point
 * inside a polygon gets its nearest edge too. Allocates nothing, for per-unit steering.
 */
export const nearestPointOnPolygons = (
  point: Vec2,
  polygons: readonly Polygon[],
  out: MutableVec2,
): number => {
  let best = Number.POSITIVE_INFINITY;
  for (const polygon of polygons) {
    for (let index = 0; index < polygon.length; index += 1) {
      const a = polygon[index];
      const b = polygon[(index + 1) % polygon.length];
      if (a === undefined || b === undefined) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lengthSquared = dx * dx + dy * dy;
      const along = ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared;
      const t = lengthSquared === 0 ? 0 : Math.min(Math.max(along, 0), 1);
      const x = a.x + dx * t;
      const y = a.y + dy * t;
      const gapSquared = (point.x - x) * (point.x - x) + (point.y - y) * (point.y - y);
      if (gapSquared < best) {
        best = gapSquared;
        out.x = x;
        out.y = y;
      }
    }
  }
  return Math.sqrt(best);
};

/**
 * The smallest axis-aligned rectangle around a set of points. With no points, `x` and `y` are
 * `Infinity` and `width` and `height` are `-Infinity`, so no other box overlaps it.
 */
export const boundsOf = (points: readonly Vec2[]): Rect => {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    x: Math.min(...xs),
    y: Math.min(...ys),
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
};

/** Which side of the line `a`→`b` the point `c` is on: positive, negative or 0 (on the line). */
const orientation = (a: Vec2, b: Vec2, c: Vec2): number =>
  (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);

/** Whether segments `a`–`b` and `c`–`d` touch or cross (collinear overlaps count). */
const doSegmentsIntersect = (a: Vec2, b: Vec2, c: Vec2, d: Vec2): boolean => {
  const isWithin = (p: Vec2, q: Vec2, r: Vec2): boolean =>
    Math.min(p.x, q.x) <= r.x &&
    r.x <= Math.max(p.x, q.x) &&
    Math.min(p.y, q.y) <= r.y &&
    r.y <= Math.max(p.y, q.y);
  const o1 = orientation(a, b, c);
  const o2 = orientation(a, b, d);
  const o3 = orientation(c, d, a);
  const o4 = orientation(c, d, b);
  if (o1 * o2 < 0 && o3 * o4 < 0) {
    return true;
  }
  return (
    (o1 === 0 && isWithin(a, b, c)) ||
    (o2 === 0 && isWithin(a, b, d)) ||
    (o3 === 0 && isWithin(c, d, a)) ||
    (o4 === 0 && isWithin(c, d, b))
  );
};

/** The four corners of a rectangle, clockwise from the top-left. */
const rectCorners = (rect: Rect): Polygon => [
  { x: rect.x, y: rect.y },
  { x: rect.x + rect.width, y: rect.y },
  { x: rect.x + rect.width, y: rect.y + rect.height },
  { x: rect.x, y: rect.y + rect.height },
];

/**
 * Whether a polygon covers any part of a rectangle: a vertex inside the rectangle, the
 * rectangle inside the polygon, or crossing edges. Used to mark grid cells conservatively, so
 * a wall thinner than a cell still blocks it.
 */
export const doesPolygonOverlapRect = (polygon: Polygon, rect: Rect): boolean => {
  const corners = rectCorners(rect);
  if (
    polygon.some((point) => isPointInRect(point, rect)) ||
    corners.some((corner) => isPointInPolygon(corner, polygon))
  ) {
    return true;
  }
  return polygon.some((start, index) => {
    const end = polygon[(index + 1) % polygon.length] ?? start;
    return corners.some((corner, cornerIndex) =>
      doSegmentsIntersect(start, end, corner, corners[(cornerIndex + 1) % 4] ?? corner),
    );
  });
};

/**
 * Whether two polygons share any point: a corner of one inside the other, or crossing edges
 * (touching edges count). A one-point polygon is a point.
 */
export const doPolygonsOverlap = (a: Polygon, b: Polygon): boolean =>
  a.some((point) => isPointInPolygon(point, b)) ||
  b.some((point) => isPointInPolygon(point, a)) ||
  a.some((start, index) => {
    const end = a[(index + 1) % a.length] ?? start;
    return b.some((corner, cornerIndex) =>
      doSegmentsIntersect(start, end, corner, b[(cornerIndex + 1) % b.length] ?? corner),
    );
  });
