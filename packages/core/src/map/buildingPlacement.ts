import { BUILDING_GEOMETRY as G } from '../content/maps/buildingGeometry';
import type {
  MapDecoration,
  MapDefinition,
  MapFeature,
  MapLayout,
  Throne,
} from '../content/maps/maps.types';
import { boundsOf } from '../utils/geometry';
import type { Rect, Vec2 } from '../utils/geometry.types';
import { PLAYABLE_TEAMS } from '../teams/playableTeams';
import type { PlayableTeam } from '../teams/teams.types';
import { strongholdRing } from './strongholdRing';

/** Rotates a sketch point to face the enemy while preserving the palace's oval footprint. */
export const orientPalacePoint = (point: Vec2, team: PlayableTeam): Vec2 => {
  const { x, y, floorRadiusX, floorRadiusY } = G.palace;
  const direction = team === 'light' ? 1 : -1;
  return {
    x: x + direction * (point.y - y) * (floorRadiusX / floorRadiusY),
    y: y - direction * (point.x - x) * (floorRadiusY / floorRadiusX),
  };
};

const palaceScale = ({
  radius,
  thickness,
}: Pick<MapLayout['wallRing'], 'radius' | 'thickness'>): number =>
  (radius - thickness - G.stronghold.clearance) / G.stronghold.extent;

/** Moves an oriented palace sketch point onto `feature`, scaled to fit its wall ring. */
const placePalacePoint = (
  point: Vec2,
  feature: MapFeature,
  ring: Pick<MapLayout['wallRing'], 'radius' | 'thickness'>,
): Vec2 => {
  const { x, y } = G.palace;
  const scale = palaceScale(ring);
  return {
    x: feature.position.x + (point.x - x) * scale,
    y: feature.position.y + (point.y - y) * scale,
  };
};

/** Places the Sovereign on the central aisle in front of the throne furniture. */
export const throneStandingPoint = (
  feature: MapFeature,
  team: PlayableTeam,
  ring: Pick<MapLayout['wallRing'], 'radius' | 'thickness'>,
): Vec2 => {
  const { x, throne } = G.palace;
  return placePalacePoint(
    orientPalacePoint({ x: x + throne.x, y: throne.standY }, team),
    feature,
    ring,
  );
};

/**
 * The throne room on the map (DEC-461): the art box of the throne hall
 * (`BUILDING_GEOMETRY.palace.throne.room`), turned to face the enemy and scaled as the throne
 * point is. Each team's turn is a quarter turn, so the room stays an upright box.
 */
export const throneRoomBounds = (
  feature: MapFeature,
  team: PlayableTeam,
  ring: Pick<MapLayout['wallRing'], 'radius' | 'thickness'>,
): Rect => {
  const { x, throne } = G.palace;
  const { room } = throne;
  const corners = [
    { x: x + room.x, y: room.y },
    { x: x + room.x + room.width, y: room.y },
    { x: x + room.x + room.width, y: room.y + room.height },
    { x: x + room.x, y: room.y + room.height },
  ];
  return boundsOf(
    corners.map((corner) => placePalacePoint(orientPalacePoint(corner, team), feature, ring)),
  );
};
/**
 * Each team's throne on `map`, in `PLAYABLE_TEAMS` order: where its Sovereign stands
 * (`throneStandingPoint`) and its throne room (`throneRoomBounds`), from its Stronghold and that
 * Stronghold's generated wall ring (DEC-435, DEC-461). A team with no Stronghold on the map has no
 * throne.
 *
 * @throws Error when a Stronghold has no generated wall ring (`strongholdRing`): it has no throne
 *   room, so its team would have no Sovereign and could never lose (DEC-480 (4), critic N10).
 */
export const thronesOf = (map: MapDefinition): readonly Throne[] =>
  PLAYABLE_TEAMS.flatMap((team) => {
    const stronghold = map.features.find(
      ({ kind, team: owner }) => kind === 'stronghold' && owner === team,
    );
    if (stronghold === undefined) return [];
    const ring = strongholdRing(map, stronghold);
    return [
      {
        team,
        position: throneStandingPoint(stronghold, team, ring),
        throneRoom: throneRoomBounds(stronghold, team, ring),
      },
    ];
  });

/** Fits authored palace polygons inside the generated ring without scaling gameplay geometry. */
export const placePalace = (
  pieces: readonly MapDecoration[],
  feature: MapFeature,
  ring: Pick<MapLayout['wallRing'], 'radius' | 'thickness'>,
  origin = feature.position,
): readonly MapDecoration[] => {
  const scale = palaceScale(ring);
  return pieces.map((piece) => ({
    ...piece,
    shape: piece.shape.map((p) => ({
      x: feature.position.x + (p.x - origin.x) * scale,
      y: feature.position.y + (p.y - origin.y) * scale,
    })),
  }));
};
