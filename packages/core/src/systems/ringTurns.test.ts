import { describe, expect, it } from 'vitest';

import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { GUARD_LEASH } from '../content/structures/guardLeash';
import { GUARD_PLANS } from '../content/structures/guardPlans';
import { throneRoomBounds, throneStandingPoint } from '../map/buildingPlacement';
import { MapGenerator } from '../map/MapGenerator';
import { growRect, isPointInRect, pointRect, polarPoint } from '../utils/geometry';
import { ringTurns } from './ringTurns';

/** Today's even ring: post `k` of `count` at `2πk / count`. */
const even = (count: number): number[] =>
  Array.from({ length: count }, (_, k) => (2 * Math.PI * k) / count);

const CENTER = { x: 0, y: 0 };
/** A throne room shaped as the light one: its front (east) edge 1.5 m past the centre. */
const ROOM = { x: -23.5, y: -21, width: 25, height: 42 };

describe('ringTurns (DEC-461)', () => {
  it('gives the even ring exactly when the ring lies inside the box, touching edges included', () => {
    const home = { x: 12.5, y: -7 };
    expect(ringTurns(home, 3, growRect(pointRect(home), 8), 6)).toEqual(even(6));
    expect(ringTurns(home, 8, growRect(pointRect(home), 8), 7)).toEqual(even(7));
    expect(ringTurns(home, 3, growRect(pointRect(home), 8), 0)).toEqual([]);
  });

  it('spreads the posts evenly over the part of the ring inside a box that cuts it', () => {
    const turns = ringTurns(CENTER, 4, ROOM, 10);
    // The ring crosses the front edge at ±acos(1.5 / 4); the room holds the arc behind it.
    const start = Math.acos(1.5 / 4);
    const step = (2 * Math.PI - 2 * start) / 10;

    expect(turns).toHaveLength(10);
    turns.forEach((turn, k) => {
      expect(turn).toBeCloseTo(start + (k + 0.5) * step, 9);
      expect(isPointInRect(polarPoint(CENTER, 4, turn), ROOM)).toBe(true);
    });
  });

  it('spreads them over every inside arc when the box cuts the ring more than once', () => {
    const band = { x: -10, y: -1, width: 20, height: 2 };
    const turns = ringTurns(CENTER, 4, band, 4);

    expect(turns).toHaveLength(4);
    for (const turn of turns) {
      expect(isPointInRect(polarPoint(CENTER, 4, turn), band)).toBe(true);
    }
  });

  it('keeps the even ring when no part of the ring is inside the box', () => {
    expect(ringTurns(CENTER, 4, { x: -1, y: -1, width: 2, height: 2 }, 5)).toEqual(even(5));
    expect(ringTurns(CENTER, 4, { x: 10, y: 10, width: 2, height: 2 }, 5)).toEqual(even(5));
  });

  it("puts every throne-room post of the default map inside its team's room, both teams", () => {
    const map = new MapGenerator().generate(createDefaultGameConfig(), 7);
    const plan = GUARD_PLANS['stronghold-throne-room'];
    if (plan === undefined) throw new Error('No throne-room plan');
    const count = plan.table.reduce((sum, { count: rowCount }) => sum + rowCount, 0);
    for (const team of ['light', 'dark'] as const) {
      const citadel = map.features.find((f) => f.kind === 'stronghold' && f.team === team);
      if (citadel?.wallBoundary === undefined) throw new Error(`No ${team} Citadel`);
      const room = throneRoomBounds(citadel, team, citadel.wallBoundary);
      const throne = throneStandingPoint(citadel, team, citadel.wallBoundary);
      const turns = ringTurns(throne, GUARD_LEASH.throneRoomPostRing, room, count);

      expect(turns).toHaveLength(count);
      for (const turn of turns) {
        expect(isPointInRect(polarPoint(throne, GUARD_LEASH.throneRoomPostRing, turn), room)).toBe(
          true,
        );
      }
    }
  });
});
