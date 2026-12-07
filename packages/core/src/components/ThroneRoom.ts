import { isPointInRect } from '../utils/geometry';
import type { Rect, Vec2 } from '../utils/geometry.types';

/**
 * A Sovereign's throne room (DEC-72, DEC-461, HC-B77 (1)): the throne point it walks back to and
 * the room's upright box on the map. `Simulation` computes the box once, when it spawns the
 * Sovereign, from the art box of the Citadel's throne hall (`throneRoomBounds`); the throne point
 * is the spawn position. The Sovereign's controller and its Host's guard anchor read this one room
 * (`EntityStore.throneRoomOf`).
 *
 * @remarks Set once at spawn and never changed. It comes from the map, which a replay carries, so
 * `StateHasher` has nothing to add for it (as `MapFeatureLink`).
 */
export class ThroneRoom {
  /** The throne point: where the Sovereign stands while no one is in the room. */
  public readonly throne: Vec2;

  /** The room's upright box in world units. */
  public readonly bounds: Rect;

  /**
   * @param throne - The throne point; copied.
   * @param bounds - The room's upright box in world units; copied.
   * @throws Error when a value is not finite, a side is not longer than 0, or the throne point is
   *   outside the box.
   */
  public constructor(throne: Vec2, bounds: Rect) {
    const values = [throne.x, throne.y, bounds.x, bounds.y, bounds.width, bounds.height];
    if (!values.every(Number.isFinite) || bounds.width <= 0 || bounds.height <= 0) {
      throw new Error('A throne room needs a finite throne point and a finite box with sides > 0.');
    }
    if (!isPointInRect(throne, bounds)) {
      throw new Error('A throne room needs its throne point inside its box.');
    }
    this.throne = { x: throne.x, y: throne.y };
    this.bounds = { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  }
}
