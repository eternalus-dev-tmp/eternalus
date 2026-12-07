import { describe, expect, it } from 'vitest';
import { DEFAULT_MAP_LAYOUT } from '../content/maps/defaultMapLayout';
import { BUILDING_GEOMETRY as G } from '../content/maps/buildingGeometry';
import { MapGenerator } from './MapGenerator';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import type { MapDecoration, MapDefinition, MapFeature } from '../content/maps/maps.types';
import type { PlayableTeam } from '../teams/teams.types';
import type { Rect, Vec2 } from '../utils/geometry.types';
import {
  orientPalacePoint,
  placePalace,
  throneRoomBounds,
  throneStandingPoint,
  thronesOf,
} from './buildingPlacement';
describe('placePalace', () => {
  it('translates authored points to a generated anchor and reads scale from the supplied wall ring', () => {
    const map = new MapGenerator().generate(createDefaultGameConfig(), 1);
    const feature = map.features[0];
    expect(feature).toBeDefined();
    if (feature === undefined) throw new Error('Fixture has no features');
    const pieces: readonly MapDecoration[] = [
      {
        id: 'floor',
        shape: [
          { x: 0, y: 0 },
          { x: 1, y: 0 },
          { x: 0, y: 1 },
        ],
        color: 'white',
        layer: 'detail',
        buildingId: feature.id,
        visibility: 'interior',
      },
    ];
    const ring = { ...DEFAULT_MAP_LAYOUT.wallRing, radius: 120 };
    const scale = (ring.radius - ring.thickness - G.stronghold.clearance) / G.stronghold.extent;
    const placed = placePalace(pieces, feature, ring, { x: 0, y: 0 });
    expect(placed[0]).toEqual({
      ...pieces[0],
      shape: [
        feature.position,
        { x: feature.position.x + scale, y: feature.position.y },
        { x: feature.position.x, y: feature.position.y + scale },
      ],
    });
    expect(pieces[0]?.shape[0]).toEqual({ x: 0, y: 0 });
  });
});

describe('throneRoomBounds (DEC-461)', () => {
  const map = new MapGenerator().generate(createDefaultGameConfig(), 7);
  const citadelOf = (team: PlayableTeam): MapFeature => {
    const citadel = map.features.find((f) => f.kind === 'stronghold' && f.team === team);
    if (citadel?.wallBoundary === undefined) throw new Error(`No ${team} Citadel with a wall ring`);
    return citadel;
  };
  const roomOf = (team: PlayableTeam): Rect => {
    const citadel = citadelOf(team);
    if (citadel.wallBoundary === undefined) throw new Error('No wall ring');
    return throneRoomBounds(citadel, team, citadel.wallBoundary);
  };
  const throneOf = (team: PlayableTeam): Vec2 => {
    const citadel = citadelOf(team);
    if (citadel.wallBoundary === undefined) throw new Error('No wall ring');
    return throneStandingPoint(citadel, team, citadel.wallBoundary);
  };

  it.each(['light', 'dark'] as const)(
    'places the art box of the throne hall upright, with the throne point inside it (%s)',
    (team) => {
      const citadel = citadelOf(team);
      const ring = citadel.wallBoundary ?? DEFAULT_MAP_LAYOUT.wallRing;
      const scale = (ring.radius - ring.thickness - G.stronghold.clearance) / G.stronghold.extent;
      const { room } = G.palace.throne;
      const box = roomOf(team);
      // Each art-box corner, turned and scaled as the throne point is, lands on a box corner.
      const corners = [
        { x: room.x, y: room.y },
        { x: room.x + room.width, y: room.y },
        { x: room.x + room.width, y: room.y + room.height },
        { x: room.x, y: room.y + room.height },
      ].map((corner) => {
        const turned = orientPalacePoint({ x: G.palace.x + corner.x, y: corner.y }, team);
        return {
          x: citadel.position.x + (turned.x - G.palace.x) * scale,
          y: citadel.position.y + (turned.y - G.palace.y) * scale,
        };
      });
      const onCorner = corners.map(({ x, y }) => ({
        left: x === box.x,
        right: x === box.x + box.width,
        top: y === box.y,
        bottom: y === box.y + box.height,
      }));
      for (const side of onCorner) {
        expect(side.left !== side.right && side.top !== side.bottom).toBe(true);
      }
      expect(new Set(onCorner.map((side) => `${String(side.left)}${String(side.top)}`)).size).toBe(
        4,
      );
      // The hall's depth runs along the aisle (world x), its width across it (world y).
      const stretch = G.palace.floorRadiusX / G.palace.floorRadiusY;
      expect(box.width).toBeCloseTo(room.height * stretch * scale, 9);
      expect(box.height).toBeCloseTo((room.width / stretch) * scale, 9);
      const throne = throneOf(team);
      expect(throne.x).toBeGreaterThan(box.x);
      expect(throne.x).toBeLessThan(box.x + box.width);
      expect(throne.y).toBeGreaterThan(box.y);
      expect(throne.y).toBeLessThan(box.y + box.height);
    },
  );

  it('mirrors the dark room of the light one across the map', () => {
    const light = roomOf('light');
    const dark = roomOf('dark');

    expect(dark.x).toBeCloseTo(map.width - (light.x + light.width), 9);
    expect(dark.y).toBeCloseTo(light.y, 9);
    expect(dark.width).toBeCloseTo(light.width, 9);
    expect(dark.height).toBeCloseTo(light.height, 9);
  });

  it.each(['light', 'dark'] as const)(
    'puts the front edge of the room between the throne point and the palace centre (%s)',
    (team) => {
      const box = roomOf(team);
      const throne = throneOf(team);
      const palace = citadelOf(team).position;
      const front = team === 'light' ? box.x + box.width : box.x;
      const ahead = Math.sign(palace.x - throne.x);

      expect(ahead).not.toBe(0);
      expect(Math.sign(front - throne.x)).toBe(ahead);
      expect(Math.sign(palace.x - front)).toBe(ahead);
    },
  );
});

describe('thronesOf (DEC-435, DEC-480 (4))', () => {
  const map = new MapGenerator().generate(createDefaultGameConfig(), 1);
  const strongholdOf = (team: PlayableTeam): MapFeature => {
    const stronghold = map.features.find(
      (feature) => feature.kind === 'stronghold' && feature.team === team,
    );
    if (stronghold?.wallBoundary === undefined) throw new Error('Fixture has no Stronghold');
    return stronghold;
  };

  it("gives each team's throne point and room from its Stronghold and wall ring, light first", () => {
    expect(thronesOf(map)).toEqual(
      (['light', 'dark'] as const).map((team) => {
        const stronghold = strongholdOf(team);
        const ring = stronghold.wallBoundary ?? DEFAULT_MAP_LAYOUT.wallRing;
        return {
          team,
          position: throneStandingPoint(stronghold, team, ring),
          throneRoom: throneRoomBounds(stronghold, team, ring),
        };
      }),
    );
  });

  it('gives no throne to a team with no Stronghold', () => {
    const noDark: MapDefinition = {
      ...map,
      features: map.features.filter(({ id }) => id !== strongholdOf('dark').id),
    };

    expect(thronesOf(noDark).map(({ team }) => team)).toEqual(['light']);
  });

  it('throws for a Stronghold with no generated wall ring: its team would have no King', () => {
    const noLightWalls: MapDefinition = {
      ...map,
      features: map.features.filter(
        ({ kind, team }) => !(kind === 'wall-segment' && team === 'light'),
      ),
    };

    expect(() => thronesOf(noLightWalls)).toThrow(
      `Missing generated wall arc for ${strongholdOf('light').id}`,
    );
  });
});
