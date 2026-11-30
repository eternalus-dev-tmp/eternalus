import type { Rect, Vec2 } from '../utils/geometry.types';
import { MAX_SLIDE_CONTACTS } from './CollisionResolver.constants';
import type { StaticCollisionIndex } from './StaticCollisionIndex';
import type { IndexedPolygon } from './StaticCollisionIndex.types';
import { sweepCircle } from './sweepCircle';
import type { SweepContact } from './sweepCircle.types';
import { doesShapeStopShot, isPointInPolygon } from '../utils/geometry';
import { circlePenetration, isCircleInsidePolygon } from '../utils/circlePolygon';
import { CONTACT_EPSILON } from '../utils/circlePolygon.constants';
import { slideOffInto } from '../utils/slideOff';
import { scaleInto } from '../utils/vec2';
import type { CirclePenetration } from '../utils/circlePolygon.types';

/**
 * Resolves continuous circle motion against static polygons, sliding along walls and corners, and
 * keeps every circle inside the world's bounds. The one collision rule of a match: `Simulation`
 * builds one and gives it to `CollisionSystem`, which walks units with `move`, and to the state as
 * its `CollisionQuery` port, which cuts a dash with `reach` and finds a knock-back into a wall with
 * `hitsWall` (architecture 10 §7, ADR 0026 decision 4).
 *
 * @remarks ponytail: a mover that starts overlapping a polygon is never stopped by that polygon
 * when its move ends no deeper (`startsInside`), so a move longer than the polygon is thick can
 * cross it. `CollisionSystem` keeps every unit out of walls, so a walk or a dash never starts
 * inside one (critic r2 F2: not reached in 5400 ticks of 8 bots); `CollisionQuery.reach` states
 * that precondition, and `pushOut` moves a body out of the walls it overlaps in place: one that
 * grew (`BodySizeSystem`) and one a new wall was placed over (`EntitySummoner`). `pushOut` takes
 * at most `MAX_SLIDE_CONTACTS` passes and does not search for free ground, so a unit under a new
 * wall can stay partly inside it, also where there is room close by; a dash that starts there
 * can cross a thin placed wall. A body does not grow while the push leaves it in a wall
 * (`hasRoom`). Upgrade path: sweep the exit leg of such a move (`INBOX.md` HC-S14, with the
 * overlap check for placed walls).
 */
export class CollisionResolver {
  /**
   * @param index - The match's static polygons (`staticCollisionIndexOf`), shared by every mover.
   * @param bounds - The world: a circle's centre stays its radius inside it on each axis.
   */
  public constructor(
    private readonly index: StaticCollisionIndex,
    private readonly bounds: Rect,
  ) {}

  /**
   * Where a circle of `radius` that moves `displacement` from `start` ends: short of the first
   * wall, sliding along it, and inside the bounds. Mutates nothing but `contacts`.
   *
   * @param contacts - When given, it is filled with the unit normal, pointing out of the wall, of
   *   each wall the move touched, in the order the slide met them, then the bounds edges.
   */
  public move(start: Vec2, displacement: Vec2, radius: number, contacts?: Vec2[]): Vec2 {
    if (contacts !== undefined) contacts.length = 0;
    const end = this.slide(start, displacement, radius, contacts);
    const { x, y, width, height } = this.bounds;
    const inside = {
      x: CollisionResolver.clamp(end.x, x, width, radius),
      y: CollisionResolver.clamp(end.y, y, height, radius),
    };
    if (inside.x !== end.x) contacts?.push({ x: Math.sign(inside.x - end.x), y: 0 });
    if (inside.y !== end.y) contacts?.push({ x: 0, y: Math.sign(inside.y - end.y) });
    return inside;
  }

  /**
   * How far, up to `distance` metres, a circle of `radius` moves from `from` along `direction` (a
   * unit vector) in a straight line before it first touches a wall or the edge of the bounds, kept
   * as far short of a wall as `move` keeps a unit: `move`'s first sweep, without the slide. The
   * whole `distance` when nothing is in the way. Every blocking shape stops it. Read-only, like
   * `move` apart from `move`'s `contacts` list.
   */
  public reach(from: Vec2, direction: Vec2, distance: number, radius: number): number {
    return this.sweep(from, direction, distance, radius);
  }

  /**
   * `reach` for a shot launched at `launch`: a shape that does not stop a shot is skipped
   * (`doesShapeStopShot`). That is a shape flagged `canShotsCross` (DEC-345; it stops a mover), and
   * a shape whose blocking area holds `launch` (inside the polygon or on its edge, inside none of
   * its passages): the shot can only leave that shape (the launch-shape rule, DEC-334). The edge
   * counts, so a turret on the joint of two wall pieces can leave both. A unit's centre is never in
   * a blocking area, so the launch-shape rule never frees a shot from a unit. Read-only.
   */
  public shotReach(
    from: Vec2,
    direction: Vec2,
    distance: number,
    radius: number,
    launch: Vec2,
  ): number {
    return this.sweep(from, direction, distance, radius, launch);
  }

  /**
   * Whether a wall stops a circle of `radius` that moves `distance` metres from `from` along
   * `direction` (a unit vector) in a straight line: the circle touches a wall more than
   * `CONTACT_EPSILON` before the end of the move. The edge of the bounds is not a wall, and a
   * move the edge stops first touches no wall. `reach`'s sweep, without the slide. Read-only.
   */
  public hitsWall(from: Vec2, direction: Vec2, distance: number, radius: number): boolean {
    const open = this.toBounds(from, direction, distance, radius);
    const contact = this.firstContact(
      from,
      { x: direction.x * open, y: direction.y * open },
      radius,
    );
    return contact !== null && open * contact.time < distance - CONTACT_EPSILON;
  }

  /**
   * Where a circle of `radius` at `at` stands once pushed out of the walls it overlaps: each pass
   * moves it the shortest way out of the deepest one, `CONTACT_EPSILON` clear, up to
   * `MAX_SLIDE_CONTACTS` passes (a corner), then inside the bounds. Each pass is a swept move
   * (`slide`): it stops short of a wall the circle does not overlap and slides along it, it
   * takes the circle no deeper into another wall it overlaps, and it stays inside the bounds
   * (it slides along their edge). So a push never moves a circle into a wall. The
   * passes do not search for free ground: they can end with the circle partly inside a wall it
   * already overlapped (a gap narrower than the circle, or more walls than passes), and
   * `hasRoom` tells. One exception: the last step, the clamp to the bounds, is not swept. It
   * moves only a circle that starts outside the bounds and overlaps no wall (a body that grew
   * at the map's edge), and it can move that one into a wall. `at` itself when it overlaps
   * none. A circle inside a passage of a wall does not overlap that wall. Mutates nothing.
   */
  public pushOut(at: Vec2, radius: number): Vec2 {
    let position = { x: at.x, y: at.y };
    for (let pass = 0; pass < MAX_SLIDE_CONTACTS; pass++) {
      const overlap = this.deepestOverlap(position, radius);
      if (overlap === null) break;
      const step = overlap.depth + CONTACT_EPSILON;
      position = this.slide(
        position,
        { x: overlap.normal.x * step, y: overlap.normal.y * step },
        radius,
        undefined,
        true,
      );
    }
    const { x, y, width, height } = this.bounds;
    return {
      x: CollisionResolver.clamp(position.x, x, width, radius),
      y: CollisionResolver.clamp(position.y, y, height, radius),
    };
  }

  /**
   * Whether a circle of `radius` at `at` overlaps no wall (a circle inside a passage of a wall
   * does not overlap that wall). Mutates nothing.
   */
  public hasRoom(at: Vec2, radius: number): boolean {
    return this.overlaps(at, radius).length === 0;
  }

  /** `reach`, or `shotReach` when `launch` is given. */
  private sweep(
    from: Vec2,
    direction: Vec2,
    distance: number,
    radius: number,
    launch?: Vec2,
  ): number {
    const open = this.toBounds(from, direction, distance, radius);
    const displacement = { x: direction.x * open, y: direction.y * open };
    const contact = this.firstContact(from, displacement, radius, launch);
    return open * (contact === null ? 1 : CollisionResolver.shortOf(contact, displacement));
  }

  /**
   * `CollisionQuery.lightsShot`: whether the move touches a shape flagged `canLightShots` outside
   * its passages, or starts in one (HC-Q89, DEC-345). Read-only.
   */
  public lightsShot(from: Vec2, delta: Vec2, radius: number): boolean {
    for (const entry of this.candidatesOf(from, delta, radius)) {
      if (entry.canLightShots === true && CollisionResolver.touches(from, delta, radius, entry)) {
        return true;
      }
    }
    return false;
  }

  /** The static shapes whose box meets the box a circle of `radius` sweeps along `delta`. */
  private candidatesOf(start: Vec2, delta: Vec2, radius: number): ReadonlySet<IndexedPolygon> {
    return this.index.query({
      x: Math.min(start.x, start.x + delta.x) - radius,
      y: Math.min(start.y, start.y + delta.y) - radius,
      width: Math.abs(delta.x) + radius * 2,
      height: Math.abs(delta.y) + radius * 2,
    });
  }

  /**
   * Whether the circle starts in the shape's polygon outside its passages, or touches it there on
   * the move: the same start test and contact as `firstContact` (`startsInside`, `contactWith`).
   */
  private static touches(start: Vec2, delta: Vec2, radius: number, entry: IndexedPolygon): boolean {
    const end = { x: start.x + delta.x, y: start.y + delta.y };
    return (
      CollisionResolver.startsInside(start, end, radius, entry) !== undefined ||
      CollisionResolver.contactWith(start, delta, radius, entry) !== null
    );
  }

  /**
   * `move` without the clamp: the sweep and the slide. At each wall it meets, what is left of the
   * whole move slides off every wall the move has met so far at once (`slideOffInto`), so a unit
   * pressed into a corner of any angle stops dead (`INBOX.md` HC-B33). With `isBounded`, each leg
   * also stays inside the bounds: the part of it past an edge is dropped, so the circle slides
   * along the edge.
   */
  private slide(
    start: Vec2,
    displacement: Vec2,
    radius: number,
    contacts?: Vec2[],
    isBounded = false,
  ): Vec2 {
    const walls: Vec2[] = [];
    const position = { ...start };
    const delta = { ...displacement };
    let left = 1;
    for (let iteration = 0; iteration < MAX_SLIDE_CONTACTS; iteration++) {
      if (isBounded) Object.assign(delta, this.keptInside(position, delta, radius));
      const contact = this.firstContact(position, delta, radius);
      if (contact === null) return { x: position.x + delta.x, y: position.y + delta.y };
      contacts?.push(contact.normal);
      // ponytail: a wall the slide has left (round a column) still limits the rest of this move,
      // so a fast move can stop a tick early at the next wall. Upgrade: keep only the walls the
      // circle still touches, which needs each contact's polygon.
      walls.push(contact.normal);
      const travel = CollisionResolver.shortOf(contact, delta);
      position.x += delta.x * travel;
      position.y += delta.y * travel;
      left *= 1 - contact.time;
      slideOffInto(delta, scaleInto(delta, displacement, left), walls);
      if (Math.hypot(delta.x, delta.y) <= CONTACT_EPSILON) return position;
    }
    return position;
  }

  /**
   * How far, up to `distance`, a circle of `radius` moves from `from` along `direction` before it
   * meets the edge of the bounds.
   */
  private toBounds(from: Vec2, direction: Vec2, distance: number, radius: number): number {
    const { x, y, width, height } = this.bounds;
    return Math.min(
      distance,
      CollisionResolver.toEdge(from.x, direction.x, x, width, radius),
      CollisionResolver.toEdge(from.y, direction.y, y, height, radius),
    );
  }

  /** `delta` without the part that takes a circle of `radius` at `from` past the bounds. */
  private keptInside(from: Vec2, delta: Vec2, radius: number): Vec2 {
    const { x, y, width, height } = this.bounds;
    return {
      x: CollisionResolver.clamp(from.x + delta.x, x, width, radius) - from.x,
      y: CollisionResolver.clamp(from.y + delta.y, y, height, radius) - from.y,
    };
  }

  /**
   * `at` on one axis kept where a circle of `radius` stays inside the bounds' span from `low`,
   * `size` long: [`low` + `radius`, `low` + `size` - `radius`].
   */
  private static clamp(at: number, low: number, size: number, radius: number): number {
    return Math.max(low + radius, Math.min(low + size - radius, at));
  }

  /**
   * How far a circle of `radius` at `at` on one axis moves at `step` per metre before it leaves the
   * span `clamp` keeps it in; infinite when it does not move along the axis.
   */
  private static toEdge(
    at: number,
    step: number,
    low: number,
    size: number,
    radius: number,
  ): number {
    if (step === 0) return Number.POSITIVE_INFINITY;
    const edge = step > 0 ? low + size - radius : low + radius;
    return Math.max(0, (edge - at) / step);
  }

  /** The share of `delta` that stops `CONTACT_EPSILON` short of `contact`, never below 0. */
  private static shortOf(contact: SweepContact, delta: Vec2): number {
    const length = Math.hypot(delta.x, delta.y);
    return Math.max(0, contact.time - CONTACT_EPSILON / Math.max(length, CONTACT_EPSILON));
  }

  /** The deepest overlap of a circle at `at` that has a way out (a normal), or `null`. */
  private deepestOverlap(at: Vec2, radius: number): CirclePenetration | null {
    let deepest: CirclePenetration | null = null;
    for (const overlap of this.overlaps(at, radius)) {
      const hasWayOut = overlap.normal.x !== 0 || overlap.normal.y !== 0;
      if (hasWayOut && overlap.depth > (deepest?.depth ?? 0)) deepest = overlap;
    }
    return deepest;
  }

  /** Each overlap of a circle at `at` with a wall outside its passages. */
  private overlaps(at: Vec2, radius: number): CirclePenetration[] {
    const box = { x: at.x - radius, y: at.y - radius, width: radius * 2, height: radius * 2 };
    return [...this.index.query(box)]
      .filter(
        ({ passages }) =>
          passages?.some((passage) => isCircleInsidePolygon(at, radius, passage)) !== true,
      )
      .map(({ polygon }) => circlePenetration(at, radius, polygon))
      .filter(({ depth }) => depth > CONTACT_EPSILON);
  }

  /**
   * The first contact of a circle of `radius` that moves `delta` from `start`, or `null`. With a
   * `launch` point (a shot), a shape that does not stop the shot is skipped (`doesShapeStopShot`:
   * shots can cross it, DEC-345, or its blocking area holds `launch`, DEC-334; see `shotReach`).
   */
  private firstContact(
    start: Vec2,
    delta: Vec2,
    radius: number,
    launch?: Vec2,
  ): SweepContact | null {
    const candidates = this.candidatesOf(start, delta, radius);
    let first: SweepContact | null = null;
    const at = (time: number) => ({ x: start.x + delta.x * time, y: start.y + delta.y * time });
    for (const entry of candidates) {
      if (launch !== undefined && !doesShapeStopShot(entry.polygon, entry, launch)) continue;
      const stuck = CollisionResolver.startsInside(start, at(1), radius, entry);
      if (stuck !== undefined) {
        if (stuck !== null && (first === null || first.time > 0)) first = stuck;
        continue;
      }
      const contact = CollisionResolver.contactWith(start, delta, radius, entry);
      if (contact !== null && (first === null || contact.time < first.time)) first = contact;
    }
    return first;
  }

  /**
   * The first contact of a circle that moves `delta` from `start` with the shape's polygon outside
   * its passages, or `null`: a contact on a passage (a bridge deck) does not count, and the edge of
   * a passage inside the polygon (the deck's side) does.
   */
  private static contactWith(
    start: Vec2,
    delta: Vec2,
    radius: number,
    entry: IndexedPolygon,
  ): SweepContact | null {
    const at = (time: number) => ({ x: start.x + delta.x * time, y: start.y + delta.y * time });
    let contact = sweepCircle(start, delta, radius, entry.polygon);
    if (contact !== null) {
      const point = at(contact.time);
      if (entry.passages?.some((passage) => isCircleInsidePolygon(point, radius, passage)) === true)
        contact = null;
    }
    for (const passage of entry.passages ?? []) {
      const edge = sweepCircle(start, delta, radius, passage);
      if (
        edge !== null &&
        isPointInPolygon(at(edge.time), entry.polygon) &&
        (contact === null || edge.time < contact.time)
      )
        contact = edge;
    }
    return contact;
  }

  /**
   * For a mover that starts overlapping `entry` outside its passages (it spawned or was placed
   * there): `null` when the move does not take it deeper, so it can always walk out; otherwise a
   * contact at once whose normal leads out, so the slide keeps only the part of the move that does
   * not go deeper. `undefined` when the start does not overlap, for the ordinary sweep. A move
   * that ends no deeper skips the sweep (see the class's `ponytail` remark).
   */
  private static startsInside(
    start: Vec2,
    end: Vec2,
    radius: number,
    entry: IndexedPolygon,
  ): SweepContact | null | undefined {
    if (entry.passages?.some((passage) => isCircleInsidePolygon(start, radius, passage)) === true)
      return undefined;
    const before = circlePenetration(start, radius, entry.polygon);
    if (before.depth <= CONTACT_EPSILON) return undefined;
    const after = circlePenetration(end, radius, entry.polygon);
    return after.depth <= before.depth + CONTACT_EPSILON
      ? null
      : { time: 0, normal: before.normal };
  }
}
