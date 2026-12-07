import { isInLeash } from '../state/guardLeashArea';
import type { LeashArea } from '../state/guardLeashArea.types';
import { atan2, sqrt } from '../utils/deterministicMath';
import { polarPoint } from '../utils/geometry';
import type { Vec2 } from '../utils/geometry.types';

const FULL_TURN = 2 * Math.PI;

/** Hands `visit` each point where the ring round `center` crosses the circle of `grow` round `corner`. */
const cornerCrossings = (
  center: Vec2,
  radius: number,
  { corner, grow }: { readonly corner: Vec2; readonly grow: number },
  visit: (x: number, y: number) => void,
): void => {
  const dx = corner.x - center.x;
  const dy = corner.y - center.y;
  const apart = sqrt(dx * dx + dy * dy);
  if (apart === 0 || apart > radius + grow || apart < Math.abs(radius - grow)) return;
  const along = (radius * radius - grow * grow + apart * apart) / (2 * apart);
  const across = sqrt(Math.max(0, radius * radius - along * along));
  const midX = center.x + (along * dx) / apart;
  const midY = center.y + (along * dy) / apart;
  visit(midX - (across * dy) / apart, midY + (across * dx) / apart);
  visit(midX + (across * dy) / apart, midY - (across * dx) / apart);
};

/**
 * The angles (radians, in `[0, 2π)`) where the ring round `center` crosses the edge of `leash`: its
 * straight sides, `homeRadius + leashRadius` out from the sides of its box, and the arcs of that
 * radius round the box's corners.
 */
const crossings = (
  center: Vec2,
  radius: number,
  { box, homeRadius, leashRadius }: LeashArea,
): number[] => {
  const grow = homeRadius + leashRadius;
  const found: number[] = [];
  const add = (dx: number, dy: number): void => {
    const angle = atan2(dy, dx);
    found.push(angle < 0 ? angle + FULL_TURN : angle);
  };
  for (const x of [box.x - grow, box.x + box.width + grow]) {
    const dx = x - center.x;
    const rest = radius * radius - dx * dx;
    if (rest < 0) continue;
    for (const dy of [sqrt(rest), -sqrt(rest)]) {
      if (center.y + dy >= box.y && center.y + dy <= box.y + box.height) add(dx, dy);
    }
  }
  for (const y of [box.y - grow, box.y + box.height + grow]) {
    const dy = y - center.y;
    const rest = radius * radius - dy * dy;
    if (rest < 0) continue;
    for (const dx of [sqrt(rest), -sqrt(rest)]) {
      if (center.x + dx >= box.x && center.x + dx <= box.x + box.width) add(dx, dy);
    }
  }
  if (grow > 0) {
    for (const [x, sideX] of [
      [box.x, -1],
      [box.x + box.width, 1],
    ] as const) {
      for (const [y, sideY] of [
        [box.y, -1],
        [box.y + box.height, 1],
      ] as const) {
        cornerCrossings(center, radius, { corner: { x, y }, grow }, (px, py) => {
          if ((px - x) * sideX >= 0 && (py - y) * sideY >= 0) add(px - center.x, py - center.y);
        });
      }
    }
  }
  return found.sort((a, b) => a - b);
};

/**
 * The turns (radians, 0 = east, clockwise on screen) of `count` guard posts on the ring of
 * `radius` round `center`, all inside `leash` (architecture 18 §7, DEC-461, DEC-486). A ring that
 * lies inside the leash keeps the even ring, post `k` at `2πk / count`, exactly as before. A ring
 * the leash's edge cuts spreads the posts evenly over its arcs inside the leash, half a gap in from
 * each arc's ends, so no post stands on the edge. A ring with no part inside the leash keeps the
 * even ring (no post can stand inside it).
 */
export const ringTurns = (
  center: Vec2,
  radius: number,
  leash: LeashArea,
  count: number,
): readonly number[] => {
  const even = Array.from({ length: count }, (_, k) => (FULL_TURN * k) / count);
  const cuts = crossings(center, radius, leash);
  const arcs = cuts.map((start, index) => ({
    start,
    end: cuts[index + 1] ?? (cuts[0] ?? start) + FULL_TURN,
  }));
  const inside = arcs.filter(({ start, end }) =>
    isInLeash(leash, polarPoint(center, radius, (start + end) / 2)),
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
