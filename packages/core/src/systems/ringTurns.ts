import { atan2, sqrt } from '../utils/deterministicMath';
import { isPointInRect, polarPoint } from '../utils/geometry';
import type { Rect, Vec2 } from '../utils/geometry.types';

const FULL_TURN = 2 * Math.PI;

/** The angles (radians, in `[0, 2π)`) where the ring round `center` crosses an edge of `box`. */
const crossings = (center: Vec2, radius: number, box: Rect): number[] => {
  const found: number[] = [];
  const add = (dx: number, dy: number): void => {
    const angle = atan2(dy, dx);
    found.push(angle < 0 ? angle + FULL_TURN : angle);
  };
  for (const x of [box.x, box.x + box.width]) {
    const dx = x - center.x;
    const rest = radius * radius - dx * dx;
    if (rest < 0) continue;
    for (const dy of [sqrt(rest), -sqrt(rest)]) {
      if (center.y + dy >= box.y && center.y + dy <= box.y + box.height) add(dx, dy);
    }
  }
  for (const y of [box.y, box.y + box.height]) {
    const dy = y - center.y;
    const rest = radius * radius - dy * dy;
    if (rest < 0) continue;
    for (const dx of [sqrt(rest), -sqrt(rest)]) {
      if (center.x + dx >= box.x && center.x + dx <= box.x + box.width) add(dx, dy);
    }
  }
  return found.sort((a, b) => a - b);
};

/**
 * The turns (radians, 0 = east, clockwise on screen) of `count` guard posts on the ring of
 * `radius` round `center`, all inside `box` (architecture 18 §7, DEC-461). A ring that lies
 * inside the box keeps the even ring, post `k` at `2πk / count`, exactly as before. A ring the box
 * cuts spreads the posts evenly over its arcs inside the box, half a gap in from each arc's ends,
 * so no post stands on the edge. A ring with no part inside the box keeps the even ring (no post
 * can stand inside it).
 */
export const ringTurns = (
  center: Vec2,
  radius: number,
  box: Rect,
  count: number,
): readonly number[] => {
  const even = Array.from({ length: count }, (_, k) => (FULL_TURN * k) / count);
  const cuts = crossings(center, radius, box);
  const arcs = cuts.map((start, index) => ({
    start,
    end: cuts[index + 1] ?? (cuts[0] ?? start) + FULL_TURN,
  }));
  const inside = arcs.filter(({ start, end }) =>
    isPointInRect(polarPoint(center, radius, (start + end) / 2), box),
  );
  const span = inside.reduce((sum, { start, end }) => sum + end - start, 0);
  if (inside.length === arcs.length || span <= 0) {
    return even;
  }
  const gap = span / count;
  return even.map((_, k) => {
    let along = (k + 0.5) * gap;
    for (const { start, end } of inside) {
      if (along <= end - start) return start + along;
      along -= end - start;
    }
    return inside.at(-1)?.end ?? 0;
  });
};
