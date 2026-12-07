import { describe, expect, it } from 'vitest';

import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { GUARD_LEASH } from '../content/structures/guardLeash';
import { GUARD_PLANS } from '../content/structures/guardPlans';
import { throneRoomBounds, throneStandingPoint } from '../map/buildingPlacement';
import { MapGenerator } from '../map/MapGenerator';
import { circleLeash, isInLeash } from '../state/guardLeashArea';
import type { LeashArea } from '../state/guardLeashArea.types';
import { growRect, isPointInRect, pointRect, polarPoint } from '../utils/geometry';
import type { Rect } from '../utils/geometry.types';
import { ringTurns } from './ringTurns';

/** Today's even ring: post `k` of `count` at `2πk / count`. */
const even = (count: number): number[] =>
  Array.from({ length: count }, (_, k) => (2 * Math.PI * k) / count);

const CENTER = { x: 0, y: 0 };
/** A throne room shaped as the light one: its front (east) edge 1.5 m past the centre. */
const ROOM = { x: -23.5, y: -21, width: 25, height: 42 };
/** The leash that is exactly `box` (a throne room's: no radius past the box, DEC-461). */
const inBox = (box: Rect): LeashArea => ({ box, homeRadius: 0, leashRadius: 0 });

describe('ringTurns (DEC-461)', () => {
  it('gives the even ring exactly when the ring lies inside the box, touching edges included', () => {
    const home = { x: 12.5, y: -7 };
    expect(ringTurns(home, 3, inBox(growRect(pointRect(home), 8)), 6)).toEqual(even(6));
    expect(ringTurns(home, 8, inBox(growRect(pointRect(home), 8)), 7)).toEqual(even(7));
    expect(ringTurns(home, 3, inBox(growRect(pointRect(home), 8)), 0)).toEqual([]);
  });

  it('spreads the posts evenly over the part of the ring inside a box that cuts it', () => {
    const turns = ringTurns(CENTER, 4, inBox(ROOM), 10);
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
    const turns = ringTurns(CENTER, 4, inBox(band), 4);

    expect(turns).toHaveLength(4);
    for (const turn of turns) {
      expect(isPointInRect(polarPoint(CENTER, 4, turn), band)).toBe(true);
    }
  });

  it('keeps the even ring when no part of the ring is inside the box', () => {
    expect(ringTurns(CENTER, 4, inBox({ x: -1, y: -1, width: 2, height: 2 }), 5)).toEqual(even(5));
    expect(ringTurns(CENTER, 4, inBox({ x: 10, y: 10, width: 2, height: 2 }), 5)).toEqual(even(5));
  });

  it('keeps the even ring for a circle leash round the ring centre, touching its edge included (DEC-486)', () => {
    const home = { x: 12.5, y: -7 };
    expect(ringTurns(home, 3, circleLeash(home, 2, 6), 6)).toEqual(even(6));
    expect(ringTurns(home, 8, circleLeash(home, 2, 6), 7)).toEqual(even(7));
  });

  it('spreads the posts over the part of the ring inside a rounded leash, round its corner arcs (DEC-486)', () => {
    // A 4 x 4 box grown by 2: its sides stand 4 from the centre, its corner arcs reach 2 + 2√2.
    // The ring of 4.5 passes outside the sides and crosses the four corner arcs only.
    const leash = { box: { x: -2, y: -2, width: 4, height: 4 }, homeRadius: 0.5, leashRadius: 1.5 };
    const turns = ringTurns(CENTER, 4.5, leash, 8);

    expect(turns).toHaveLength(8);
    expect(turns).not.toEqual(even(8));
    for (const turn of turns) {
      expect(isInLeash(leash, polarPoint(CENTER, 4.5, turn))).toBe(true);
    }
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
      const turns = ringTurns(throne, GUARD_LEASH.throneRoomPostRing, inBox(room), count);

      expect(turns).toHaveLength(count);
      for (const turn of turns) {
        expect(isPointInRect(polarPoint(throne, GUARD_LEASH.throneRoomPostRing, turn), room)).toBe(
          true,
        );
      }
    }
  });
});
