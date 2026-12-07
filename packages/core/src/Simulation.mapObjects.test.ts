import { describe, expect, it } from 'vitest';

import { Deploying } from './components/Deploying';
import { Footprint } from './components/Footprint';
import { MapObjectBody } from './components/MapObjectBody';
import { TeamMembership } from './components/TeamMembership';
import { Transform } from './components/Transform';
import { createDefaultGameConfig } from './config/defaultGameConfig';
import { DEFAULT_MAP_LAYOUT } from './content/maps/defaultMapLayout';
import type { MapObject } from './content/maps/mapObjects.types';
import type { MapDefinition, MapFeature } from './content/maps/maps.types';
import { CORNER_CAMP_RING } from './content/structures/cornerCampRing';
import { SPAWN_WAVES } from './content/structures/spawnWaves';
import { TEST_DEBUG_CONFIG } from './diagnostics/InvariantRunner.constants';
import { NullLogger } from './diagnostics/NullLogger';
import { bodyOf, wallBox } from './map/__fixtures__/fortBody';
import { MapGenerator } from './map/MapGenerator';
import { MapObjectBuilder } from './map/MapObjectBuilder';
import { MapPresentationBuilder } from './map/MapPresentationBuilder';
import { DamagePipeline } from './combat/DamagePipeline';
import { damageStepsWithoutLaneProgress } from './combat/__fixtures__/damageSteps';
import { Simulation } from './Simulation';
import type { RosterSlot } from './Simulation.types';
import { AreaHitQuery } from './state/AreaHitQuery';
import type { GameState } from './state/GameState';
import { ReachQuery } from './state/ReachQuery';
import { LaneRoutes } from './state/LaneRoutes';
import type { PlayableTeam } from './teams/teams.types';
import { boundsOf, isPointInPolygon } from './utils/geometry';
import type { Vec2 } from './utils/geometry.types';
import { countdownTicks } from './config/countdownTicks';

/** Both teams' bots as the client composes them: laners plus a Rover that starts in its palace. */
const roster = (legendsPerTeam: number): RosterSlot[] =>
  (['light', 'dark'] as const).flatMap((team) => [
    ...Array.from({ length: legendsPerTeam - 1 }, () => ({
      pilot: 'bot' as const,
      team,
      definitionId: 'warrior',
      role: 'laner' as const,
      difficulty: 'normal',
    })),
    {
      pilot: 'bot' as const,
      team,
      definitionId: 'warrior',
      role: 'rover' as const,
      difficulty: 'rover',
    },
  ]);

/** A team's lane tower: a SpawnerTower or BuffTower on its own lane. */
type LaneTower = MapFeature & {
  readonly kind: 'spawner-tower' | 'buff-tower';
  readonly team: PlayableTeam;
  readonly laneId: string;
};

const laneTowers = (map: MapDefinition): LaneTower[] =>
  map.features.filter(
    (feature): feature is LaneTower =>
      (feature.kind === 'spawner-tower' || feature.kind === 'buff-tower') &&
      feature.team !== 'neutral' &&
      feature.laneId !== undefined,
  );

/** The unit direction the tower's team marches its lane at the tower. */
const marchDirection = (routes: LaneRoutes, { laneId, team, position }: LaneTower): Vec2 => {
  const forward = { x: 0, y: 0 };
  routes.pose(laneId, team, routes.distanceAlong(laneId, team, position), { x: 0, y: 0 }, forward);
  return forward;
};

/**
 * The tower horde test's own time limit, twice the suite's 60 s `testTimeout` (DEC-289): one seed
 * took about 3 s locally but 65 s under coverage on the windows-latest CI runner (2026-11-20).
 * `INBOX.md` asks for the test to be made faster.
 */
const HORDE_WALK_TIMEOUT_MS = 120_000;

/**
 * How long a tower horde may take to walk out of its fort and on up its lane: a test budget
 * (DEC-133 states no time). A horde spawns at its tower, in its fort's middle, and its last rank
 * is out once the anchor has walked half the fort plus the formation's depth at 0.9 × its slowest
 * member's speed (`marchSpeedFactor`). The 56 m fort (DEC-315) adds 12 m to that walk: about 4 s
 * for the BuffTower's medium minions (12 m at 2.9 to 3.2 m/s). The test records the first tick at
 * which every member is out and asserts it comes within the budget. Measured on seeds 1, 2 and 10
 * (the same on all three): that tick is 11.2 s (7.2 s with 32 m forts). Known gap, not asserted
 * here: members of the dark lane-2 SpawnerTower horde stand outside the fort on ground the grid
 * calls unwalkable from 9.30 to 11.17 s and again from 13.60 to 15.77 s (it brushes the lava
 * bridge rail west of its fort).
 */
const HORDE_WALK_SECONDS = 12;

describe('Simulation with a roster and map objects (as the client builds a match)', () => {
  it.each([1, 2])(
    'every bot Legend leaves its Stronghold wall ring within 30 seconds (seed %i)',
    (seed) => {
      const config = createDefaultGameConfig();
      const map = new MapGenerator().generate(config, seed);
      const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
      const simulation = new Simulation({
        config,
        seed,
        logger: new NullLogger(),
        map,
        mapObjects,
        roster: roster(config.match.legendsPerTeam),
      });
      const strongholds = new Map(
        map.features
          .filter(({ kind }) => kind === 'stronghold')
          .map(({ team, position }) => [team, position]),
      );
      for (let tick = 0; tick < 30 * config.tickRate; tick += 1) {
        simulation.step();
      }

      const legends = simulation.snapshot().entities.filter(({ kind }) => kind === 'warrior');
      expect(legends).toHaveLength(2 * config.match.legendsPerTeam);
      const stillHome = legends.filter(({ team, transform }) => {
        const home = strongholds.get(team ?? 'neutral');
        const at = transform ?? { x: 0, y: 0 };
        return (
          home === undefined ||
          Math.hypot(at.x - home.x, at.y - home.y) <= DEFAULT_MAP_LAYOUT.wallRing.radius
        );
      });
      expect(stillHome).toEqual([]);
    },
  );

  // Seed 10 sets a buff tower's march direction diagonal beside a lake (critic round 3, M-A).
  it.each([1, 2, 10])(
    `walks every tower horde out of its tower and on up its lane within ${String(HORDE_WALK_SECONDS)} seconds (DEC-133, seed %i)`,
    (seed) => {
      const config = createDefaultGameConfig();
      const map = new MapGenerator().generate(config, seed);
      const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
      const simulation = new Simulation({
        config,
        seed,
        logger: new NullLogger(),
        map,
        mapObjects,
        roster: roster(config.match.legendsPerTeam),
      });
      const routes = new LaneRoutes(map);
      const towers = laneTowers(map);
      // The opening hordes leave at tick 0 and the countdown holds every unit (DEC-88); every
      // horde after it is one tower's.
      const countdownEnd = countdownTicks(config.match.countdownSeconds, config.tickRate);
      for (let tick = 0; tick < countdownEnd; tick += 1) {
        simulation.step();
      }
      const sent: { readonly tower: LaneTower; readonly memberIds: readonly string[] }[] = [];
      simulation.on('horde-spawned', ({ memberIds }) => {
        const tower = towers[sent.length];
        if (tower !== undefined) sent.push({ tower, memberIds });
      });
      for (const tower of towers) {
        const [wave] = SPAWN_WAVES[tower.kind] ?? [];
        simulation.enqueueCommand({
          type: 'dev-spawn-mobs',
          team: tower.team,
          definitionId: wave?.mobId ?? '',
          count: config.match.hordeSizes[wave?.weightClass ?? 'light'],
          origin: { kind: 'structure', structureId: tower.id },
        });
      }
      const { entities, world } = (simulation as unknown as { readonly state: GameState }).state;
      // The members still in or at their fort, not yet walking their lane, or on unwalkable ground.
      const notOutNow = (): readonly string[] => {
        return sent.flatMap(({ tower, memberIds }) => {
          const { left, right, top, bottom } = wallBox(mapObjects, tower.id);
          const forward = marchDirection(routes, tower);
          return memberIds.flatMap((id) => {
            const { x, y } = entities.get(id)?.getComponent(Transform).position ?? tower.position;
            const isInside = x > left && x < right && y > top && y < bottom;
            const ahead = (x - tower.position.x) * forward.x + (y - tower.position.y) * forward.y;
            return entities.get(id)?.hasComponent(Deploying) === true ||
              isInside ||
              ahead <= 0 ||
              world?.grid.isWalkableAt(x, y) !== true
              ? [`${id} of ${tower.id} at ${x.toFixed(0)},${y.toFixed(0)}`]
              : [];
          });
        });
      };
      // The first tick at which every member of every horde is out, so a late sample tick cannot
      // hide or show a delay by chance (S10).
      const budgetTicks = HORDE_WALK_SECONDS * config.tickRate;
      let firstAllOut: number | null = null;
      let notOut: readonly string[] = ['no horde has spawned'];
      for (let tick = 1; tick <= budgetTicks && firstAllOut === null; tick += 1) {
        simulation.step();
        notOut = sent.length === towers.length ? notOutNow() : notOut;
        if (sent.length === towers.length && notOut.length === 0) firstAllOut = tick;
      }

      expect(sent).toHaveLength(towers.length);
      expect(notOut).toEqual([]);
      expect(firstAllOut ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(budgetTicks);
    },
    HORDE_WALK_TIMEOUT_MS,
  );

  it("gives each lane tower its fort's footprint as its Footprint, the Stronghold its outer walls and throne but not the palace floor, and a gate its own outline (DEC-185, D; DEC-217 (17); DEC-386 (1); DEC-344 (4))", () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    const { entities } = (simulation as unknown as { readonly state: GameState }).state;
    const shapes = new Map<string, number>();
    entities.forEach((entity) => {
      if (entity.family === 'structure') {
        const polygons = entity.findComponent(Footprint)?.polygons.length ?? 0;
        shapes.set(entity.kind, Math.max(shapes.get(entity.kind) ?? 0, polygons));
      }
    });

    // A fort is 12 blocks: 4 walls cut by doorways into 7 wall objects and 4 corner towers (also
    // wall objects, DEC-227 (Q-C)), then the tower's own object, the keep (DEC-217 (12)).
    const tower = mapObjects.find(({ kind }) => kind === 'spawner-tower');
    const fort = mapObjects
      .filter(({ id, partOf }) => id === tower?.id || partOf === tower?.id)
      .flatMap(({ footprints }) => footprints).length;
    expect(fort).toBe(12);
    expect(shapes.get('spawner-tower')).toBe(fort);
    expect(shapes.get('buff-tower')).toBe(fort);
    // The outer walls and the throne (`partOf`) are the Stronghold's whole outline, all solid. The
    // palace floor is not part of it: a hit on the floor never takes its health (DEC-344 (4)).
    const palace = mapObjects.find(({ id }) => id === 'light-stronghold');
    const body = mapObjects.filter(({ partOf }) => partOf === 'light-stronghold');
    let stronghold: Footprint | undefined;
    entities.forEach((entity) => {
      if (entity.kind === 'stronghold' && entity.findComponent(TeamMembership)?.team === 'light') {
        stronghold = entity.findComponent(Footprint);
      }
    });
    expect(palace?.footprints.length).toBeGreaterThan(0);
    expect(body.length).toBeGreaterThan(40);
    expect(stronghold?.walkOn).toEqual([]);
    expect(stronghold?.solid).toEqual(body.flatMap(({ footprints }) => footprints));
    expect(stronghold?.polygons.some((polygon) => palace?.footprints.includes(polygon))).toBe(
      false,
    );
    expect(shapes.get('stronghold')).toBe(stronghold?.solid.length);
    expect(shapes.get('gate')).toBe(
      mapObjects.find(({ kind }) => kind === 'gate')?.footprints.length,
    );
    expect(shapes.get('gate')).toBeGreaterThan(0);
  });

  it('puts a melee Legend at the far end of a gate in reach of the gate, past its 3 m circle (DEC-217 (17))', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    const gate = map.features.find(({ kind, team }) => kind === 'gate' && team === 'light');
    const centre = gate?.position ?? { x: 0, y: 0 };
    const outline = mapObjects.find(({ id }) => id === gate?.id)?.footprints[0] ?? [];
    const gap = ({ x, y }: Vec2): number => Math.hypot(x - centre.x, y - centre.y);
    // The legend stands on the gate's corner farthest from its centre.
    const at = outline.reduce((far, point) => (gap(point) > gap(far) ? point : far));
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'dark',
      at,
      count: 1,
    });
    simulation.step();
    const { entities } = (simulation as unknown as { readonly state: GameState }).state;
    const ids = simulation.snapshot().entities;
    const legend = ids.find(({ definitionId }) => definitionId === 'warrior');
    const structure = ids.find(
      ({ kind, transform }) =>
        kind === 'gate' && transform?.x === centre.x && transform.y === centre.y,
    );
    const legendAt = legend?.transform ?? { x: 0, y: 0 };

    expect(structure).toBeDefined();
    expect(gap(legendAt)).toBeGreaterThan((structure?.transform?.radius ?? 0) + 5);
    expect(new ReachQuery().isInReach(entities, legend?.id ?? '', structure?.id ?? '')).toBe(true);
  });

  it('puts a melee Legend at the outside of an outer wall in reach of its Stronghold, past its 40 m circle (DEC-185 D, DEC-386 (1))', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    const centre = map.features.find(
      ({ kind, team }) => kind === 'stronghold' && team === 'light',
    )?.position;
    // The outer walls are the Stronghold's walls (DEC-386 (1)).
    const outline = mapObjects
      .filter(({ partOf }) => partOf === 'light-stronghold')
      .flatMap(({ footprints }) => footprints.flat());
    // The outer-wall corner farthest from the centre, and a point 0.6 m out from it.
    const gap = ({ x, y }: Vec2): number => Math.hypot(x - (centre?.x ?? 0), y - (centre?.y ?? 0));
    const corner = outline.reduce((far, point) => (gap(point) > gap(far) ? point : far));
    const out = 0.6 / gap(corner);
    const at = {
      x: corner.x + (corner.x - (centre?.x ?? 0)) * out,
      y: corner.y + (corner.y - (centre?.y ?? 0)) * out,
    };
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'dark',
      at,
      count: 1,
    });
    simulation.step();
    const { entities } = (simulation as unknown as { readonly state: GameState }).state;
    const ids = simulation.snapshot().entities;
    const legend = ids.find(({ definitionId }) => definitionId === 'warrior')?.id ?? '';
    const stronghold = ids.find(({ kind, team }) => kind === 'stronghold' && team === 'light');

    expect(gap(at)).toBeGreaterThan((stronghold?.transform?.radius ?? 0) + 5);
    expect(new ReachQuery().isInReach(entities, legend, stronghold?.id ?? '')).toBe(true);
  });

  it("puts the palace and gate map objects on their structure's team: an own-team aim at the palace floor hits nothing, an enemy aim names the palace object, not the Stronghold, and a sweep that touches everything hits both (B8, DEC-322 (1), DEC-344 (4))", () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    const centre = map.features.find(({ kind, team }) => kind === 'stronghold' && team === 'light')
      ?.position ?? { x: 0, y: 0 };
    const outline = mapObjects.find(({ id }) => id === 'light-stronghold')?.footprints[0] ?? [];
    const gap = ({ x, y }: Vec2): number => Math.hypot(x - centre.x, y - centre.y);
    const corner = outline.reduce((far, point) => (gap(point) > gap(far) ? point : far));
    // 0.6 m out from the palace's far corner, and 1 m in from it: a floor point with no unit.
    const along = (metres: number): Vec2 => ({
      x: corner.x + ((corner.x - centre.x) * metres) / gap(corner),
      y: corner.y + ((corner.y - centre.y) * metres) / gap(corner),
    });
    for (const team of ['light', 'dark'] as const) {
      simulation.enqueueCommand({
        type: 'dev-spawn',
        kind: 'warrior',
        definitionId: 'warrior',
        team,
        at: along(0.6),
        count: 1,
      });
    }
    simulation.step();
    const { entities } = (simulation as unknown as { readonly state: GameState }).state;
    const legendOf = (team: PlayableTeam): string =>
      simulation
        .snapshot()
        .entities.find((entity) => entity.definitionId === 'warrior' && entity.team === team)?.id ??
      '';
    const stronghold = simulation
      .snapshot()
      .entities.find(({ kind, team }) => kind === 'stronghold' && team === 'light')?.id;
    let palaceObject: string | undefined;
    entities.forEach((entity) => {
      if (entity.findComponent(MapObjectBody)?.object.id === 'light-stronghold') {
        palaceObject = entity.id;
      }
    });
    const everything = { overlapsBody: () => true, overlapsOutline: () => true };
    const query = new AreaHitQuery();
    const floor = along(-1);
    const sweep = (attacker: string) =>
      query
        .find(entities, attacker, everything, { targetId: null, point: floor }, { team: 'enemies' })
        .filter((id) => id === stronghold || id === palaceObject);

    expect(entities.teamOf(palaceObject ?? '')).toBe('light');
    expect(query.aimedBodyOf(entities, legendOf('light'), floor)).toBeNull();
    expect(sweep(legendOf('light'))).toEqual([]);
    // The floor is the palace object's, not the Stronghold's (DEC-344 (4)); the sweep touches the
    // Stronghold's outer walls too.
    expect(query.aimedBodyOf(entities, legendOf('dark'), floor)).toBe(palaceObject);
    expect(sweep(legendOf('dark')).sort()).toEqual([stronghold, palaceObject].sort());
  });

  it("makes each lane tower's fort map object the tower's body: one health pool, no entity of its own (DEC-185 B)", () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    const snapshot = simulation.snapshot();
    const towers = laneTowers(map);
    const bodies = towers.map(({ id, position }) => {
      const tower = snapshot.entities.find(
        ({ family, transform }) =>
          family === 'structure' && transform?.x === position.x && transform.y === position.y,
      );
      const fort = snapshot.mapObjects?.find((object) => object.id === id);
      return { tower: tower?.id, health: tower?.health, fort };
    });

    expect(towers.length).toBeGreaterThan(0);
    for (const { tower, health, fort } of bodies) {
      expect(tower).toBeDefined();
      expect(fort).toMatchObject({ entityId: tower, condition: 'standing' });
      expect(fort?.health).toEqual({ current: health?.current, max: health?.max });
    }
    expect(
      snapshot.entities.filter(({ definitionId }) =>
        ['map-object-spawner-tower', 'map-object-buff-tower'].includes(definitionId),
      ),
    ).toEqual([]);
  });

  it("turns a dead tower's fort into ruins: the wall that took the killing hit falls and opens its cells, the others keep theirs blocked at half health (DEC-217 (12), DEC-219 (a))", () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    const { state } = simulation as unknown as { readonly state: GameState };
    const tower = laneTowers(map).find(({ team }) => team === 'light');
    const id = tower?.id ?? '';
    const centre = tower?.position ?? { x: 0, y: 0 };
    const middle = (objectId: string): Vec2 => {
      const points = mapObjects.find((object) => object.id === objectId)?.footprints[0] ?? [];
      return {
        x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
        y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
      };
    };
    const grid = state.world?.grid;
    const top = middle(`${id}-fort-wall-top`);
    const standing = [
      `${id}-fort-wall-left`,
      `${id}-fort-wall-right-lower`,
      `${id}-fort-wall-bottom-left`,
    ];
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'dark',
      at: { x: centre.x, y: top.y - 3 },
      count: 1,
    });
    simulation.step();
    const towerId =
      simulation
        .snapshot()
        .entities.find(
          ({ family, transform }) =>
            family === 'structure' && transform?.x === centre.x && transform.y === centre.y,
        )?.id ?? '';
    const warrior =
      simulation.snapshot().entities.find(({ definitionId }) => definitionId === 'warrior')?.id ??
      null;
    // The warrior stands north of the top wall, nearer it than any other part of the fort.
    expect(top.y).toBeLessThan(centre.y);
    expect(grid?.isWalkableAt(top.x, top.y)).toBe(false);
    expect(grid?.isWalkableAt(centre.x, centre.y)).toBe(false);
    // A dash from 1 m north of the top wall to its middle: the wall cuts it short.
    const boxOf = (objectId: string) =>
      boundsOf(mapObjects.find((object) => object.id === objectId)?.footprints.flat() ?? []);
    const north = { x: top.x, y: boxOf(`${id}-fort-wall-top`).y - 1 };
    const toTop = top.y - north.y;
    const south = { x: 0, y: 1 };
    expect(simulation.dashReach(north, south, toTop, 0.5)).toBeLessThan(toTop);

    new DamagePipeline(damageStepsWithoutLaneProgress()).apply(state, towerId, 1_000_000, {
      attackerId: warrior,
      kind: 'weapon',
      definitionId: 'warrior',
    });
    simulation.step();

    const objects = new Map(simulation.snapshot().mapObjects?.map((object) => [object.id, object]));
    expect(state.entities.has(towerId)).toBe(false);
    // The wall the warrior hit falls with the tower, and so does the keep: their ground opens.
    expect(objects.get(`${id}-fort-wall-top`)?.condition).toBe('destroyed');
    expect(objects.get(id)?.condition).toBe('destroyed');
    expect(grid?.isWalkableAt(top.x, top.y)).toBe(true);
    expect(grid?.isWalkableAt(centre.x, centre.y)).toBe(true);
    expect(state.worldObjects?.blockingAt(top, 0.5)).toBeNull();
    // The collision index drops the fallen pieces too, so the same dash now goes its whole way.
    expect(simulation.dashReach(north, south, toTop, 0.5)).toBe(toTop);
    // A dash from 1 m west of a standing ruin to its middle: the ruin still cuts it short.
    const left = middle(`${id}-fort-wall-left`);
    const west = { x: boxOf(`${id}-fort-wall-left`).x - 1, y: left.y };
    const toLeft = left.x - west.x;
    expect(simulation.dashReach(west, { x: 1, y: 0 }, toLeft, 0.5)).toBeLessThan(toLeft);
    // Every other wall stands, blocks the grid and collision, and has half a wall's health.
    for (const wall of standing) {
      const at = middle(wall);
      expect(objects.get(wall)).toMatchObject({
        condition: 'ruin',
        health: { current: 1000, max: 1000 },
      });
      expect(grid?.isWalkableAt(at.x, at.y)).toBe(false);
      expect(state.worldObjects?.blockingAt(at, 0.5)).toBe(wall);
    }
  });

  it.each([1, 2])(
    "routes a unit inside a lane tower's court out through a doorway, never through a wall (DEC-217 (15), seed %i)",
    (seed) => {
      const config = createDefaultGameConfig();
      const map = new MapGenerator().generate(config, seed);
      const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
      const simulation = new Simulation({
        config,
        seed,
        logger: new NullLogger(),
        map,
        mapObjects,
      });
      const { state } = simulation as unknown as { readonly state: GameState };
      const crossings: string[] = [];
      for (const tower of laneTowers(map)) {
        const parts = new Set(
          mapObjects
            .filter(({ id, partOf }) => id === tower.id || partOf === tower.id)
            .map(({ id }) => id),
        );
        const { left, right, top } = wallBox(mapObjects, tower.id);
        // A court point: 4 m in from the walls' outside (they are 3.2 m thick), 1 m clear of the
        // fort. The goal is open ground 10 m north of the top wall, which has no doorway: above
        // the tower, or else above one of its west and east corners.
        let at: Vec2 | undefined;
        for (let y = top + 4; y <= tower.position.y && at === undefined; y += 1) {
          for (let x = left + 4; x <= right - 4 && at === undefined; x += 1) {
            if (state.worldObjects?.blockingAt({ x, y }, 1) === null) at = { x, y };
          }
        }
        const goal = [tower.position.x, left, right]
          .map((x) => ({ x, y: top - 10 }))
          .find(({ x, y }) => state.world?.grid.isWalkableAt(x, y) === true) ?? {
          x: tower.position.x,
          y: top - 10,
        };
        const out = { x: 0, y: 0 };
        let isThere = false;
        for (let leg = 0; leg < 40 && at !== undefined && !isThere; leg += 1) {
          if (state.paths?.waypoint(at, goal, out) !== true) break;
          // Walk the leg in 0.25 m steps: no step may touch a part of the fort. Radius 0: the grid
          // guarantees no contact, not a margin (a cell step past a wall's end may pass a few tenths
          // of a metre from it); keeping a body clear of walls is collision's work.
          const from: Vec2 = at;
          const span = Math.hypot(out.x - from.x, out.y - from.y);
          for (let walked = 0; walked <= span; walked += 0.25) {
            const t = span === 0 ? 0 : walked / span;
            const step = { x: from.x + (out.x - from.x) * t, y: from.y + (out.y - from.y) * t };
            const hit = state.worldObjects?.blockingAt(step, 0) ?? null;
            if (hit !== null && parts.has(hit)) {
              crossings.push(`${tower.id} leg ${String(leg)} through ${hit}`);
              break;
            }
          }
          isThere = out.x === goal.x && out.y === goal.y;
          at = { x: out.x, y: out.y };
        }
        if (!isThere) crossings.push(`${tower.id} never reached the goal`);
      }
      expect(crossings).toEqual([]);
    },
  );

  it('builds every lane tower fort piece as an upright box thicker than a nav cell, as court cells need (DEC-227 (Q-A))', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const pieces = laneTowers(map).flatMap((tower) => bodyOf(mapObjects, tower.id));
    const sides = pieces.map((shape) => {
      const xs = new Set(shape.map(({ x }) => x));
      const ys = new Set(shape.map(({ y }) => y));
      return { isUpright: shape.length === 4 && xs.size === 2 && ys.size === 2, xs, ys };
    });

    // `WorldMap.isCourt` opens a cell no footprint holds the centre of; a step between cells can
    // only cross a piece that misses every centre, which an upright box thicker than a cell cannot.
    expect(pieces.length).toBeGreaterThan(0);
    expect(sides.every(({ isUpright }) => isUpright)).toBe(true);
    const thinnest = Math.min(
      ...sides.map(({ xs, ys }) =>
        Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)),
      ),
    );
    expect(thinnest).toBeGreaterThan(config.map.navCellSize);
  });

  it('lets a light horde sent at an enemy spawner tower on the generated map hit it within a minute (DEC-185, playtest 2026-11-04)', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      // Every invariant, the heavy ones once a second, so the minute stays quick on CI.
      debug: { ...TEST_DEBUG_CONFIG, heavyEvery: config.tickRate },
      map,
      mapObjects,
    });
    const routes = new LaneRoutes(map);
    const tower = laneTowers(map).find(
      ({ kind, team, laneId }) =>
        kind === 'spawner-tower' && team === 'dark' && laneId === 'lane-1',
    );
    const lane = tower?.laneId ?? 'lane-1';
    const at = routes.distanceAlong(lane, 'light', tower?.position ?? { x: 0, y: 0 });
    const towerId =
      simulation
        .snapshot()
        .entities.find(
          ({ kind, transform }) =>
            kind === 'spawner-tower' &&
            transform?.x === tower?.position.x &&
            transform?.y === tower?.position.y,
        )?.id ?? '';
    const minions = new Set<string>();
    simulation.on('entity-spawned', ({ entityId, kind }) => {
      if (kind === 'light-mob') minions.add(entityId);
    });
    let hits = 0;
    simulation.on('damage-applied', ({ targetId, source }) => {
      if (targetId === towerId && minions.has(source.attackerId ?? '')) hits += 1;
    });
    // 40 m up-lane of the tower, past its guards' posts.
    simulation.enqueueCommand({
      type: 'dev-spawn-mobs',
      team: 'light',
      definitionId: 'light-minion',
      count: config.match.hordeSizes.light,
      origin: { kind: 'lane', lane, t: (at - 40) / routes.length(lane) },
    });
    for (let tick = 0; tick < 60 * config.tickRate && hits === 0; tick += 1) {
      simulation.step();
    }

    expect(towerId).not.toBe('');
    expect(hits).toBeGreaterThan(0);
  });

  it('blocks the walking grid under a blocking map object no map feature stands under (07 §10)', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const path = map.lanes[0]?.path ?? [];
    const at = path[Math.floor(path.length / 2)] ?? { x: 0, y: 0 };
    const house: MapObject = {
      id: 'house',
      kind: 'house',
      isBlocking: true,
      footprints: [
        [-1, 1, 1, -1].map((dx, corner) => ({
          x: at.x + 5 * dx,
          y: at.y + 5 * (corner < 2 ? -1 : 1),
        })),
      ],
    };
    const isWalkableAt = (mapObjects: readonly MapObject[]): boolean => {
      const simulation = new Simulation({
        config,
        seed: 1,
        logger: new NullLogger(),
        map,
        mapObjects,
      });
      // The grid is internal and no snapshot carries it, so this reads it directly.
      const grid = (simulation as unknown as { readonly state: GameState }).state.world?.grid;
      const cell = grid?.cellAt(at) ?? null;
      return cell !== null && grid?.isWalkable(cell.col, cell.row) === true;
    };

    expect(isWalkableAt([])).toBe(true);
    expect(isWalkableAt([house])).toBe(false);
  });

  it('opens every tower toward where its hordes march: a doorway in its up-lane wall (DEC-133)', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const routes = new LaneRoutes(map);
    const towers = laneTowers(map);

    // The line from the tower's centre to its up-lane wall, snapped to the fort's axes, from past
    // the keep to past the outer wall, crosses no wall.
    const walled = towers.filter((tower) => {
      const { left, right } = wallBox(mapObjects, tower.id);
      const forward = marchDirection(routes, tower);
      const isAlongX = Math.abs(forward.x) >= Math.abs(forward.y);
      const ax = isAlongX ? Math.sign(forward.x) : 0;
      const ay = isAlongX ? 0 : Math.sign(forward.y);
      const half = (right - left) / 2;
      const footprints = bodyOf(mapObjects, tower.id);
      return Array.from({ length: 21 }, (_, step) => half * (0.6 + step * 0.03)).some((along) =>
        footprints.some((footprint) =>
          isPointInPolygon(
            { x: tower.position.x + ax * along, y: tower.position.y + ay * along },
            footprint,
          ),
        ),
      );
    });
    expect(towers).toHaveLength(4 * config.map.numLanes);
    expect(walled.map(({ id }) => id)).toEqual([]);
  });

  it('lets only the other side attack what a side built; scenery takes attacks from both (DEC-121 (a))', () => {
    const config = createDefaultGameConfig();
    const map = new MapGenerator().generate(config, 1);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed: 1,
      logger: new NullLogger(),
      map,
      mapObjects,
    });
    for (const team of ['light', 'dark'] as const) {
      simulation.enqueueCommand({
        type: 'dev-spawn',
        kind: 'warrior',
        definitionId: 'warrior',
        team,
        at: { x: 400, y: 450 },
        count: 1,
      });
    }
    simulation.step();
    const { entities, mapObjects: objects = [] } = simulation.snapshot();
    const warrior = (team: string) => entities.find((e) => e.kind === 'warrior' && e.team === team);
    const entityOf = (id: string) => objects.find((o) => o.id === id)?.entityId ?? '';
    const lightPalaceWall = mapObjects.find(
      (o) => o.buildingId === 'light-stronghold' && o.kind === 'wall',
    );
    const tree = mapObjects.find((o) => o.kind === 'tree');
    const rejected: string[] = [];
    simulation.on('command-rejected', ({ command, reason }) => {
      rejected.push(`${'targetId' in command ? String(command.targetId) : ''}:${reason}`);
    });
    const targets = [
      entityOf('light-stronghold'),
      entityOf(lightPalaceWall?.id ?? ''),
      entityOf(tree?.id ?? ''),
    ];
    for (const actor of [warrior('light'), warrior('dark')]) {
      for (const targetId of targets) {
        simulation.enqueueCommand({ type: 'attack-target', actorId: actor?.id ?? '', targetId });
      }
    }
    simulation.step();

    expect(targets.every((id) => id.startsWith('entity-'))).toBe(true);
    expect(rejected).toEqual([
      `${targets[0] ?? ''}:invalid-target`,
      `${targets[1] ?? ''}:invalid-target`,
    ]);
  });

  // Fort walls reach past a tower's collider, so the plain guard ring lands in them (seeds 1, 2:
  // 35 guards); one spawner-tower post per team is blocked straight out to past its leash.
  it.each([1, 2])(
    'stands every tower guard clear of map objects and inside its leash (seed %i)',
    (seed) => {
      const config = createDefaultGameConfig();
      const map = new MapGenerator().generate(config, seed);
      const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
      const simulation = new Simulation({
        config,
        seed,
        logger: new NullLogger(),
        map,
        mapObjects,
        debug: TEST_DEBUG_CONFIG,
      });

      // Every invariant, every tick, throwing: `no-map-object-overlap` and `guard-within-leash`.
      expect(() => {
        for (let tick = 0; tick < 2; tick += 1) {
          simulation.step();
        }
      }).not.toThrow();
      const guards = simulation
        .snapshot()
        .entities.filter(({ definitionId }) => definitionId.endsWith('-guard'));
      expect(guards.length).toBeGreaterThan(0);
    },
  );

  // A camp's fire blocks its posts and, on the coarse nav grid, its whole leash (seed 1: two
  // mirrored camps); the camp mobs must still stand clear of it.
  it.each([1, 2])(
    'stands every camp mob clear of map objects once camps fill (seed %i)',
    (seed) => {
      const config = createDefaultGameConfig({ match: { countdownSeconds: 1 } });
      const map = new MapGenerator().generate(config, seed);
      const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
      const simulation = new Simulation({
        config,
        seed,
        logger: new NullLogger(),
        map,
        mapObjects,
        debug: TEST_DEBUG_CONFIG,
      });

      expect(() => {
        for (let tick = 0; tick < config.tickRate + 3; tick += 1) {
          simulation.step();
        }
      }).not.toThrow();
      const campMobs = simulation
        .snapshot()
        .entities.filter(({ definitionId }) => definitionId.endsWith('-camp-mob'));
      expect(campMobs.length).toBeGreaterThan(0);
    },
  );

  // Game doc "Outer (Corner) Camps": every corner camp holds one boss from the start of the match,
  // inside the camp's ring (`CORNER_CAMP_RING`, which the client draws), with every invariant clean.
  it.each([1, 2])('puts one corner boss in every corner camp from the start (seed %i)', (seed) => {
    const config = createDefaultGameConfig({ match: { countdownSeconds: 10 } });
    const map = new MapGenerator().generate(config, seed);
    const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
    const simulation = new Simulation({
      config,
      seed,
      logger: new NullLogger(),
      map,
      mapObjects,
      debug: TEST_DEBUG_CONFIG,
    });

    expect(() => {
      for (let tick = 0; tick < config.tickRate + 3; tick += 1) {
        simulation.step();
      }
    }).not.toThrow();
    const cornerCamps = map.features.filter(({ kind }) => kind === 'corner-camp');
    const bosses = simulation
      .snapshot()
      .entities.filter(({ definitionId }) => definitionId === 'corner-boss');
    const ringRadius = CORNER_CAMP_RING.radius;
    const transforms = bosses.map(({ transform }) => transform);
    expect(transforms).not.toContain(null);
    const bossesPerCamp = cornerCamps.map(
      ({ position }) =>
        transforms.filter(
          (at) => at !== null && Math.hypot(at.x - position.x, at.y - position.y) <= ringRadius,
        ).length,
    );
    expect(cornerCamps.length).toBeGreaterThan(0);
    expect(bosses).toHaveLength(cornerCamps.length);
    expect(bossesPerCamp).toEqual(cornerCamps.map(() => 1));
  });
});
