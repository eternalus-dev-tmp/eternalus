---
title: Map and minimap
description: How the map is generated from GameConfig by a pure MapGenerator, what the MapDefinition and WorldMap types are, and why the minimap shows every new map feature with no code change. Read this before touching packages/core/src/map/, content/maps/ or MinimapView.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-11-30
tags: [architecture, map, minimap, generation, world]
paths:
  [
    'packages/core/src/map/**',
    'packages/core/src/content/maps/**',
    'packages/core/src/teams/**',
    'apps/client/src/game/views/MiniMapView*',
    'apps/client/src/game/views/MapView*',
    'apps/client/src/game/views/WorldObjectsView*',
    'apps/client/src/game/views/*[Rr]uin*',
  ]
related:
  [
    'docs/architecture/03-game-model.md',
    'docs/architecture/07-structures-obstacles-and-destructibles.md',
    'docs/architecture/08-game-engine.md',
    'docs/architecture/10-physics.md',
  ]
---

# Map and minimap

**Purpose.** Read this when you add or change anything about where things are on the map
(lanes, towers, walls, camps, capture points, the rift, obstacles), when you touch the runtime
grids that pathing and collision read (`WorldMap`), or when you wonder why the minimap needs no
code for a new structure kind. It records decision D7 (ADR 0009): the map is **generated from
config** by a pure `MapGenerator`; hand-traced coordinates are never the source of truth. Code
below is the design sketch unless it is labelled a contract. The generator now exists in
`packages/core/src/map/` (branch `feat/map-generator`, which replaced `feat/map`'s hand-traced
`MAP_1`, reviewed in §9). Where the code is still interim, §10 says so.

## 1. The decision and the litmus test

The requirements doc gives the acceptance test: change `NUM_LANES`, `NUM_SPAWN_TOWERS`,
`NUM_BUFF_TOWERS` in a config file and the map adjusts. We generalise it to a `MapConfig` object
on `GameConfig.map` and one pure function:

```ts
// packages/core/src/map/MapGenerator.ts (sketch)
export class MapGenerator {
  constructor(
    private readonly laneShape: LaneShape,
    private readonly rngFactory: RngFactory,
  ) {}
  /** Pure: same config + seed = same MapDefinition. No Math.random, no Date. */
  generate(config: GameConfig, seed: number): MapDefinition;
}
```

Pure because the generator runs in Node tests, in the client before `Simulation` starts and later
in a Worker with identical output. A class rather than a free function because the `LaneShape`
strategy and the `Rng` factory arrive by constructor injection, so tests can swap them (DIP).

- **MVP**: three straight lanes, 1 `SpawnerTower` + 1 `BuffTower` per lane, one `Stronghold` per
  team inside a wall ring with gates and turrets, 6 camps per side, 3 capture points (middle one
  is the `Cathedral`), the rift, out-of-bounds polygons.
- **MVP-if-time**: corner camps (`cornerCamps`), destructible bridge segments across the rift,
  scattered obstacles (trees, rocks).
- **post-MVP**: curved (Bézier) lanes, several authored presets, fog of war on the minimap.

## 2. Map configuration (`GameConfig.map`)

```ts
// GameConfig.map (contract: integration contract §2.2; owned by config/)
export type MapConfig = {
  readonly numLanes: number;
  readonly spawnTowersPerLane: number;
  readonly buffTowersPerLane: number;
  readonly campsPerSide: number;
  readonly cornerCamps: number; // MVP-if-time
  readonly worldWidth: number; // world units (10-physics.md §1)
  readonly worldHeight: number;
  readonly presetId?: string; // an authored look (§5)
};
```

Counts and the world size are config; how the map is laid out is content. `MapLayout` in
`content/maps/` (the default is `DEFAULT_MAP_LAYOUT`) holds the Stronghold inset, the wall ring,
the lane bands and lane profile, camp bands and weight classes, rift sizes and obstacle rules,
each marked `TUNE` there. The map is always mirrored west ↔ east (Light west, Dark east), so there
is no symmetry setting.

`validateGameConfig()` rejects, naming the field and the rule: `numLanes < 1` or even (the
Cathedral needs a middle lane; **Recommendation:** keep this rule for the MVP rather than invent an
off-lane Cathedral); negative or fractional counts; an odd `cornerCamps` (corner camps are
mirrored); camps with a single lane; a world that is not a positive, finite size. Generation also
rejects layout content that breaks its own rules and any map whose gates would be closed by their
own turrets (use fewer lanes or a larger ring). `campsPerSide` does not have to divide by the
corridors: it is split as evenly as possible, leftovers to the middle corridors (DEC-14). A config
typo fails at boot, not mid-match.

## 3. `MapGenerator` and the `MapBuilder`

`generate` is a Template Method that runs a `MapBuilder` (Builder pattern) step by step. Each
step appends features to the definition under construction and reads only config, the seeded
`Rng` and earlier steps' output. The order is fixed because later geometry depends on earlier:

```mermaid
flowchart LR
  A[placeStrongholds] --> B[layLanes] --> C[placeLaneStructures] --> D[raiseWalls]
  D --> E[placeCamps] --> F[placeCapturePoints] --> G[carveRiftAndBounds]
  G --> H[scatterObstacles] --> I[build]
```

1. **placeStrongholds**: light at `(strongholdInset, worldHeight / 2)`, dark at its mirror.
2. **layLanes**: lane `i`'s light gate sits on the wall ring at an angle spread evenly over the arc
   facing the enemy. The `LaneShape` strategy traces only the Light half, from the gate to where
   the lane crosses the symmetry axis, and the generator mirrors it, so every lane is symmetric by
   construction (DEC-14). The MVP shape, `ProfileLaneShape`, runs straight out of the gate for an
   apron, so the lane clears the gate's turrets, then through the bends of a lane profile that
   move it east. A one-bend profile is the MVP straight lane; a preset's bends give the hand-drawn
   look for any lane count (§5). Every segment is straight, as the game doc asks ("lanes are kept
   straight to simplify collision detection"). A Bézier shape is a **post-MVP** implementation of
   the same interface (OCP: new shape, new class).
3. **placeLaneStructures**: per lane and team, `spawnTowersPerLane` `spawner-tower` features at
   parametric positions `t` spread evenly inside `laneBands.spawner`, and `buffTowersPerLane`
   `buff-tower` features inside `laneBands.buff`. `t` is the arc-length fraction from the team's
   own gate (`t = 0`) to the enemy gate (`t = 1`): "front line" and "second line" are bands, not
   coordinates, so N per lane works for any N. Towers of one kind stand at least a fort box's
   diagonal apart along the lane, so two forts on a straight stretch never overlap, whatever its
   heading; a band too narrow for that widens round its middle (DEC-227). The fort box is
   measured in world units: the sketch fort (`BUILDING_GEOMETRY.fort.laneTowerSize`) stretched
   per axis to the world (`map/fortInWorld.ts`). After placement the generator checks every pair
   of lane tower forts on the map, both teams and all lanes, as upright boxes in world units, so
   forts on a bend or on neighbouring lanes are checked too (DEC-215 (1), DEC-239). It refuses
   (`MapGenerationError`, naming both towers) a config whose forts would overlap. It also
   refuses, naming the lane, the tower counts and the world size, a config whose placed towers
   break a lane band rule, checked on the ground each kind occupies (first to last tower): a
   tower off the lane, or the first SpawnerTower not ahead of the last BuffTower. A band that
   widens without a tower passing the other kind's is accepted, and a lane with no tower of a
   kind has no order to break. That rule set
   (`map/laneBandRules.ts`) is the one `validateMapLayout` applies to the configured bands.
4. **raiseWalls**: one `gate` centred on each lane's exit; `wall-segment`s fill the rest of the
   ring, split so that none spans more than a maximum arc; a `turret` sits on every ring corner.
   Gate count equals `numLanes` and every lane leaves through its own gate by construction; a
   gate that its own turrets would close is rejected (§2, DEC-14).
5. **placeCamps**: `campsPerSide` is split over the `numLanes - 1` corridors between adjacent
   lanes as evenly as possible, leftovers to the middle corridors (DEC-14). In a corridor, camps
   spread across the team's half and step from one lane towards the other; a camp's weight class
   follows its depth into the Unknown, lighter near a lane and heavier deeper (DISC-42).
   `cornerCamps` `corner-camp` features go in the map corners (MVP-if-time). A camp that would
   touch a lane tower fort or its clearance steps the shortest way clear of it
   (`clearCampOfForts`), so the camp keeps all its pieces when a step can clear it; a camp that no
   step can clear keeps its place and loses the pieces that would stand in a fort.
6. **placeCapturePoints**: one `capture-point` at `t = 0.5` of each lane; the middle lane's is
   emitted as `cathedral`.
7. **carveRiftAndBounds**: the rift runs along the symmetry axis, centred on it (a preset may vary
   its width, §5), with a `rift.bridgeWidth` gap where each lane crosses it (bridge-segment
   obstacles fill the gaps when enabled); out-of-bounds polygons close the corners, west shapes
   mirrored east.
8. **scatterObstacles**: seeded scatter of tree/rock obstacles on walkable ground away from lanes
   and features; rejected samples still consume the `Rng` in a fixed order, so output is
   reproducible per seed.
9. **build**: assign ids (`light-spawner-tower-lane-0-0`), validate (§7) and freeze.

Symmetry is not a step: every team feature and every lane is placed for `light` and mirrored with
`mirrorPoint` from `map/symmetry.ts`, and the validator checks the result. That is the DRY fix for
the hand-traced branch, where each dark coordinate was typed by hand.

```ts
// packages/core/src/map/LaneShape.types.ts (contract)
export interface LaneShape {
  /** The Light half, gate to axis crossing, x never decreasing; the generator mirrors it. */
  traceLightHalf(input: LaneTraceInput): readonly Vec2[];
}
// LaneTraceInput: the Stronghold, the axis, the lane's sideways offset, the ring, the exit angle
// and the apron. LaneGeometry (sketch) wraps a traced path: length, pointAt(t), tangentAt(t),
// corridor polygon.
```

## 4. `MapDefinition` types

The `feat/map` branch already has `MapDefinition`, `MapFeature`, `MapTerrain`, `MapLane`, `Vec2`
and `Polygon`. We keep those names. `MapFeature` is the flat shape fixed by the integration
contract (§2.2), and the content definition it names (`definitionId`) carries what `EntityFactory`
needs:

```ts
// packages/core/src/content/maps/maps.types.ts (contract)
export type MapFeatureKind =
  | 'spawner-tower'
  | 'buff-tower'
  | 'stronghold'
  | 'wall-segment'
  | 'gate'
  | 'turret'
  | 'camp'
  | 'capture-point'
  | 'cathedral'
  | 'corner-camp'
  | 'obstacle';

export type MapFeature = {
  readonly id: string;
  readonly kind: MapFeatureKind;
  readonly team: Team; // 'light' | 'dark' | 'neutral', from teams/teams.types.ts
  readonly definitionId: string; // content id, e.g. 'spawner-tower', 'tree'
  readonly position: Vec2;
  readonly minimapGlyph: MinimapGlyph; // §8
  readonly laneId?: string; // lane structures, gates, capture points, bridges
  readonly footprint?: Polygon; // when the definition has a size
};

export type MapTerrainKind = 'out-of-bounds' | 'rift'; // ground polygons that are not entities
export type MapLane = {
  readonly id: string;
  readonly index: number;
  readonly path: readonly Vec2[];
};
export type MapDefinition = {
  readonly id: string;
  readonly displayName: string;
  readonly width: number;
  readonly height: number;
  readonly seed: number;
  readonly lanes: readonly MapLane[];
  readonly terrain: readonly MapTerrain[];
  readonly features: readonly MapFeature[];
};
```

Each feature kind maps to one entity kind in `EntityRegistry` (Factory). `EntityFactory.fromFeature`
is the only code that reads a feature's kind; adding a kind means one union member, one content
definition and one registry line (the product owner's litmus test).

| Kind            | Owner   | Placed by           | Entity                       | MVP status  |
| --------------- | ------- | ------------------- | ---------------------------- | ----------- |
| `stronghold`    | team    | placeStrongholds    | `Stronghold`                 | MVP         |
| `spawner-tower` | team    | placeLaneStructures | `SpawnerTower`               | MVP         |
| `buff-tower`    | team    | placeLaneStructures | `BuffTower`                  | MVP         |
| `wall-segment`  | team    | raiseWalls          | `WallSegment`                | MVP         |
| `gate`          | team    | raiseWalls          | `Gate`                       | MVP         |
| `turret`        | team    | raiseWalls          | `Turret`                     | MVP         |
| `camp`          | neutral | placeCamps          | `Camp`                       | MVP         |
| `corner-camp`   | neutral | placeCamps          | `Camp`                       | MVP-if-time |
| `capture-point` | neutral | placeCapturePoints  | `CapturePoint` (zone)        | MVP         |
| `cathedral`     | neutral | placeCapturePoints  | `CapturePoint` + `Cathedral` | MVP         |
| `obstacle`      | neutral | scatterObstacles    | `Obstacle`                   | MVP-if-time |

## 5. Authored presets (`content/maps/`)

Designers will want the hand-drawn look of the team sketch. Presets are allowed, but they are
**overrides of generator inputs, never coordinates of features** (DEC-14):

```ts
// packages/core/src/content/maps/maps.types.ts (contract)
export type MapPreset = {
  readonly id: string;
  readonly displayName: string;
  readonly westOutOfBounds: readonly Polygon[]; // fractions of the world; mirrored east
  readonly riftProfile: readonly RiftWidthKnot[]; // width along the axis; the rift stays centred
  readonly laneProfile?: readonly LaneKnot[]; // bends shared by every lane, scaled per lane
};
```

A preset never lists a lane, so it cannot fix the lane count: the generator still places lanes,
towers, gates, camps and capture points from `MapConfig`, and the bridge gaps follow wherever the
lanes cross. Shapes are fractions of the world size, so a preset scales with the world; layout
lengths stay absolute, so a world too small for them is rejected. Ground that would block a
configured lane fails validation naming the lane and the terrain instead of drawing the wrong map.

Biome ground and tree styles are selected through `BIOME_PROFILES` and keyed painters. Geometry
tables in `content/maps/biomeGroundArt.ts` and `biomeVegetationArt.ts` own their cosmetic
coordinates and dimensions; biome-keyed palettes own materials. Reusing a style for another
biome must not require new biome-kind branches. Refactoring presentation preserves polygon
order, object ownership and the pinned tower/camp footprints (DEC-238).

## 6. `WorldMap` runtime

`WorldMap` is the mutable per-match view of the map that systems read. It is built once from the
`MapDefinition` and updated only through events (never by views or the client). `GameState.world`
is a `MatchWorld` that holds the definition, its lane routes and this grid (03 §2), so `state/`
imports `map/` types (02 §2). `MatchWorld` takes only the `MatchGrid` (the grid with the rule that
stamps and reopens it), which keeps the definition it was built from, so a world never pairs a
grid with another map:

```ts
// packages/core/src/map/WorldMap.ts (sketch)
export class WorldMap {
  static fromDefinition(def: MapDefinition, cellSize: number, isBlocking: BlockingRule): WorldMap;
  readonly cols: number;
  readonly rows: number;
  readonly walkable: Uint8Array; // 1 = walkable
  readonly cost: Uint8Array; // 1..254 movement cost, 255 = blocked (Emerson's cost stamps)
  stampFootprint(footprint: Polygon, cost: number): readonly number[]; // returns dirty cells
  clearFootprint(footprint: Polygon): readonly number[];
  flowField(laneIndex: number, team: Team): FlowField; // cached, dirty-flagged
  rebuildDirty(cellBudget: number): void; // time-sliced; PathingSystem calls it each tick
}
export type FlowField = { readonly integration: Uint16Array; readonly direction: Int8Array };
```

- The grid is derived from the definition at load (walls, closed gates, structures and obstacles
  stamp their footprints); it is never hand-authored
  ([research §3](../research/game-architecture-and-performance-research.md#3-pathfinding-and-movement-for-lane-minions-and-large-unit-counts)).
- One flow field per (lane, team), flood-filled from the enemy gate inside the lane corridor;
  `PathingSystem` follows it, Legends use A* on the same grid (`10-physics.md` §9).
- A field also answers how far a point lies along its lane by path cost, from the team's own
  gate (0) to the enemy gate (1) (DEC-280). Minion strength by distance reads it through the
  `LaneProgressOf` port of `combat/` (`05-abilities-weapons-and-loadouts.md` §9, `18-minion-system.md`),
  and the lane polyline is a second implementation of that port where the field cannot say; the
  composition root composes the two (DEC-384).
- Destructible terrain events (`07-structures-obstacles-and-destructibles.md` §10) re-flag cells
  through `stampFootprint`/`clearFootprint`; affected fields are marked dirty and rebuilt over
  several ticks with a cell budget (Dirty Flag; time slicing as in Supreme Commander 2).
- Footprint stamps are reference-counted over a separate terrain layer, so clearing one
  footprint never re-opens a cell that another footprint or terrain still covers; every cell a
  shape touches is blocked, so a wall thinner than a cell leaves no gap (DEC-14).
- A lane tower's court is stamped as **court ground** (`stampCourt`, for a feature whose
  definition `isCourt`), not as a footprint. Its cells are blocked for walking and straight
  lines, but routable: A\* and the lane flow fields share one rule, `WorldMap.isRoutable`
  (walkable or court ground), so a route may step on a court cell when no footprint holds the
  cell's centre, and routes into, out of and through a court use its doorways (DEC-217 (15),
  `10-physics.md` §9). The lane runs through a lane tower's fort by its west and east doorways,
  so hordes march through the court round the tower's keep (DEC-315, amending DEC-185 (A)): no
  lane corridor holds a standing lane fort's north or south wall band (`fortWallBands` in
  `map/fortInWorld.ts`), so a field never leaves by the south doorway, which stays open to
  walking and A\*. Every way through a court, doorways included, is at least 2 nav cells wide on
  the conservative raster; the fort's side (`BUILDING_GEOMETRY.fort.laneTowerSize`) is chosen for
  that (DEC-315). The centre rule is sound only while every fort
  wall piece is an upright box thicker than a nav cell: a step across such a wall then always
  lands on a cell whose centre the wall holds. `config.map.navCellSize` is set to keep that true
  (DEC-227 (Q-A)), and a match that stamps a court refuses nav cells as thick as its thinnest
  lane tower wall (`assertFortWallsResolve` in `map/fortInWorld.ts`, a `MapGenerationError`).
- `WorldMap.version` changes at every `stampFootprint`, `clearFootprint`, `stampCourt` and
  `clearCourt` call, even one that changes no cell. A cache of searches over the grid
  (`CourtExitField`, a bot's path cache and a stuck unit's detour, 11 §6) stores the version it
  searched on and searches again when it differs (DEC-379, DEC-392).
- Typed arrays keep the hot data allocation-free and transferable (D8).

## 7. Generator tests (`packages/core/src/map/MapGenerator.test.ts`)

- **Mirror invariant** (kept from `feat/map`, generalised): for every `light` feature there is
  exactly one `dark` feature of the same kind, definition and lane at the mirrored position;
  neutral features, terrain shapes and lanes are self-mirrored or paired. Light is west, dark is
  east.
- **Counts follow config**: `numLanes = 5, spawnTowersPerLane = 2` yields 5 lanes, 10 spawner
  towers per team, 5 gates per ring, 5 capture points (1 cathedral), `campsPerSide` camps per side.
- **Determinism**: two `generate(config, seed)` calls are deep-equal; a different seed changes
  only obstacle scatter, never team features.
- **Containment**: every point lies inside the world; no team feature overlaps the rift or
  out-of-bounds terrain; every lane crosses its ring exactly at its gate.
- **Connectivity**: on the `WorldMap` grid every lane joins the two Strongholds, and closing the
  gates seals each ring (no gap between wall pieces).
- **Validation**: every rule in §2 throws with its field named, as do ground that blocks a lane,
  a lane that runs west or through a structure, and a lost mirror twin. A golden hash pins the
  default map, so any change in output is a deliberate one.

## 8. Minimap

The minimap is **a local view of the same scene**, not a second scene graph
([research §5](../research/game-architecture-and-performance-research.md#5-canvas-2d-performance)).
It shows the circle of `MINI_MAP_VIEW_RADIUS` world units around the player's living Legend, or
around the camera's focus while the Legend is dead or not yet spawned. North is up. A marker at
the middle shows the centre. Everything is clipped to the HUD ring. The owner set these rules
(DEC-182). The radius is a TUNE value in `MiniMapView.constants.ts`.

- `MiniMapView` (`apps/client/src/game/views/MiniMapView.ts`, L4) draws the same scene as the main
  view, through each `WorldLayer`'s `drawMinimap`. The map layers draw every feature's
  `minimapGlyph`. `EntityLayer` draws the units through the `ViewRegistry`. It draws into the
  `'minimap'` layer of the `Renderer` (an offscreen canvas composited into the `MinimapPanel`
  slot) at a lower cadence (**Recommendation:** every 6th frame, TUNE) and redraws its terrain
  backdrop only when `snapshot.terrainVersion` changes (Dirty Flag). Section 10 says what is built.
- `MinimapProjection` (`apps/client/src/game/engine/camera/`) is a per-frame value object: the
  centre, the radius and the screen area. `apply` calls `Renderer.showWorldArea`; `worldAt` turns
  a click back into a world point, so the picture and the click use the same numbers (DEC-191). It
  works in device pixels and does not implement the CSS-pixel `Projection` port of
  [08 §5](08-game-engine.md#5-camera-and-projections). It mirrors `MatchCamera.worldAt`, the
  internal method that the camera's own `screenToWorld` wraps. Nothing consumes the minimap as a
  `Projection`: a minimap click reaches `MatchViewControls.lookAtMinimapPoint` in device pixels.
  If an input driver ever needs the port, a `screenToWorld` adapter that multiplies by the pixel ratio is the
  upgrade path. A click moves the camera and makes no `Command`.
- Units on the minimap: Legends and all mobs (lane minions, tower guards, camp mobs). Bosses and
  the dead have no marker, and the player's own Legend is the centre marker (DEC-187). The marker
  belongs to the unit's `EntityView`, not to its definition: `drawMinimap` draws it, and
  `minimapLayer` orders it (higher layers draw later, on top). `DefaultEntityView` draws nothing,
  so a kind has no marker until its view gives it one. `LegendView` and `MobView` give a dot each.
  The Legend dot is larger than the mob dot, and that size is the only difference between them.
  Each dot has a team outline, so team never shows by colour alone (13 §7): white for Light,
  near-black for Dark, grey for neutral, 1.5 px (DEC-187, owner-accepted 2026-11-05). A unit up to
  about 6 world units past the radius shows at the ring edge. The dot sizes are TUNE values in
  `entityViews.constants.ts`.
- The facing chevron (DEC-192) is drawn in the main view only. The minimap never shows it.
- Feature glyphs stay on the definition: every structure and obstacle definition may declare a
  `minimapGlyph`, and the map layers draw it. Team colour comes from the entity's `team`, not from
  the glyph.

```ts
// packages/core/src/content/maps/maps.types.ts (contract)
export type MinimapGlyph = {
  readonly shape: 'dot' | 'square' | 'diamond' | 'ring';
  readonly size: number; // minimap pixels
  readonly colourRole: 'team' | 'neutral' | 'objective' | 'terrain' | 'obstacle';
};

// apps/client/src/game/views/EntityView.types.ts (contract)
export interface EntityView {
  drawGround?(state: EntityDrawState, renderer: Renderer): void; // under every entity, or nothing
  draw(state: EntityDrawState, renderer: Renderer): void;
  drawMinimap(state: EntityDrawState, renderer: Renderer): void; // marker in CSS pixels, or nothing
  readonly minimapLayer?: number; // higher layers draw later; absent = 0
}
```

Because the generator emits features from config and `MapView.drawMinimap` draws every feature of
the `MapDefinition` with its own `minimapGlyph`, the requirement "new building on map = new
building on minimap with no code change" holds **by construction**. Two tests in
`MiniMapView.test.ts` prove it: a map with more lanes and more BuffTowers per lane shows one marker
per generated feature, each at its own position, and a throwaway feature with a new definition
(`'beacon'`) is drawn with its own glyph and no client code that knows it. Units follow the same
rule through the `ViewRegistry`: a new mob kind with a `MobView` needs no minimap code. Fog of war
on the minimap is **post-MVP**: when enabled, `MiniMapView` filters entities by the player team's
`Vision` snapshot before drawing.

## 9. Review notes for the `feat/map` branch

Written for the PR review; the branch is a good first step and most of it survives.
**Status (2026-10-05):** acted on by `feat/map-generator` (PR #8); see
[the map code audit](../reviews/2026-10-05-map-code-audit.md) for what changed. These notes are a
record: where they differ from §1–§8 (for example per-lane `lanePaths` in presets), §1–§8 are
the design (DEC-14).

**Keep**

- The type names `MapDefinition`, `MapFeature`, `MapTerrain`, `MapLane`, the `readonly` style,
  the TSDoc, and `Vec2`/`Rect`/`Polygon` in `utils/geometry.ts` (they become the shared geometry
  primitives for `10-physics.md`).
- The tests (unique ids, containment, one capital per team, and especially the mirror test); they
  move to `MapGenerator.test.ts` and run against generated output for several configs.
- The convention light = west, dark = east, and the `TUNE` comments on provisional values.

**Change**

- `MAP_1` hard-codes every coordinate; D7 makes the generator the source of truth. Keep the traced
  lane polylines as the `map-1` preset's `lanePaths` (light half only) and drop the hand-typed
  structure positions; towers, camps and capture points come from `t` bands.
- `'team-structure'` is too generic for the factory: split into `spawner-tower`, `buff-tower`,
  `stronghold`, `wall-segment`, `gate`, `turret` (§4). `'capital'` becomes `stronghold`,
  `'side-objective'` becomes `corner-camp`, `'crossing'` becomes bridge-segment `obstacle`s.
- `TeamId` should not live in `content/maps/mapDefinition.ts`; move it to a shared teams module
  (**Recommendation:** `packages/core/src/components/Team.types.ts` exporting
  `TeamId = 'light' | 'dark' | 'neutral'` and `PlayableTeamId`) because units, structures,
  commands and events all need it; `FeatureOwner` then disappears.
- `'capital-wall'` terrain becomes `wall-segment` features (walls have health and colliders, so
  they are entities, not ground). `MapTerrain` keeps `out-of-bounds` and `rift`.
- `index.ts` repeats its header comment; keep one copy. Exporting `MAP_1` as a runtime value will
  become `MAP_1_PRESET` plus `MapGenerator`, and the `index.test.ts` assertion on
  `Object.keys(core)` changes with it.
- File names: `mapDefinition.ts` holds only types, so the repo convention makes it
  `MapDefinition.types.ts` under `map/` (`CONTRIBUTING.md` §3.1).

## 10. Implementation status

The design points that differ from the 2026-09-30 sketch were signed off by the owner on
2026-10-06 (DEC-14, [decisions log](../reference/game-design/13-owner-decisions-log.md)) and are
part of §2–§6; why each one differs is recorded in
[the map code audit](../reviews/2026-10-05-map-code-audit.md) §4 and §6.

Still interim:

| Topic                     | Today                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Until                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Minimap (§8)              | `MiniMapView` draws a local view (DEC-182) into the main canvas every frame, clipped to the HUD's ring by `Renderer.clipToEllipse`, with the ring from `bridge/minimapRing.ts` passed in by `Match`; `MapView` draws every feature's `minimapGlyph` and `EntityLayer` draws Legends and mobs through their views (DEC-187)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | The `'minimap'` renderer layer and the lower redraw cadence (§8)                                                        |
| Kernel stand-ins (§1, §2) | `MapRandom`, a local `MapConfig` and `DEFAULT_MAP_CONFIG`, `validateMapConfig`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Session A's swap to session B's `SeededRandom`, `GameConfig` and `validateGameConfig` (`INBOX.md`)                      |
| Grid resolution (§6)      | `Simulation` builds the grid at `config.map.navCellSize` (DEC-227 (Q-A)); `MapLayout.navCellSize` (content) still holds the same value for `validateMapLayout` and the `WorldMap` tests                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Session A's swap ends with `MapLayout.navCellSize` removed                                                              |
| `WorldMap` (§6)           | Walkability grid with stamping, no cost grid. The flow fields (minion plan M4) sit beside it, not on it: `map/LaneFlowFields` holds a `FlowField` per (lane id, team) and rebuilds dirty ones through `FlowFieldBuilder`; `DefaultSystemPipeline` builds both and `PathingSystem` calls `rebuildDirty` each tick. `FlowField.progressAt` gives a point's lane progress by path cost, which the minion strength curve reads ([18](18-minion-system.md) status note). Nothing marks a field dirty yet: no terrain event exists                                                                                                                                                                                                                                                                                                         | Cost grid (Phase 3); the dirty trigger with gate and structure changes (07 §10)                                         |
| Renderer port (08 §4)     | The `feat/map-view` method set plus glyph drawing                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Session H's layers and sprites                                                                                          |
| Map scenery (08 §4)       | `MapSceneryBuilder` dresses the generated map with presentation-only polygons authored in map-1's 1600 × 900 sketch (`content/maps/map1Scenery.ts`, `map1Landforms.ts`) and stretched to the world size; `MapView` draws the `ground` layer, `SceneryView` the `detail` layer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Per-preset scenery and sprite assets                                                                                    |
| Free view and interior    | The developer explorer (`MapExplorer` in `MatchCamera`, gestures in `CanvasPointerControls`): drag pan, wheel zoom, the overview, the toolbar and legend, and a click that cuts a building's roof away ("Restore roofs & overview" puts those roofs back; hiding the explorer also returns to the following camera); shown at the start with `?dev=1` and shown or hidden by Cmd/Ctrl+Shift+F3 in any build (DEC-105, DEC-117, DEC-118). In normal play `BuildingRoofs` cuts away the roof of the building the player's Legend stands in (its `MapPresentation.buildings` footprint) and puts it back when the Legend walks out or dies (DEC-143); developer roofs and that roof add up, neither closes the other. The minimap is player HUD, drawn every frame whatever the flag (DEC-143). Walking returns to the following camera | The Structure family's walls, gates and doors decide who can enter (Phase 2 sprints 2.1 and 2.4); roofs stay view state |
| Camp weights (§3 step 5)  | Depth-based classes (DISC-42)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | The owner's answer to DEC-15                                                                                            |

Minimap and camera (`feat/hud-and-character-select`, 2026-10-24); the "Today" cells of the
"Minimap (§8)" and "Free view and interior" rows above say this since 2026-10-28 (the owner
approved them, `INBOX.md` HC-T1), and this note gives the detail:

- `MiniMapView` draws into the main canvas every frame, clipped to the HUD's minimap ring by
  `Renderer.clipToEllipse`. Since 2026-11-05 it shows a local view: the circle of
  `MINI_MAP_VIEW_RADIUS` around the player, north up, with a centre marker (DEC-182), and the
  Legends and mobs inside it as team-outlined dots (DEC-187). The one minimap projection,
  `MinimapProjection`, is built (DEC-191). `Match` gives the view the centre rule: the living
  Legend's position, else the camera's focus. The ring's geometry is written once, in
  `bridge/minimapRing.ts`: `Match` passes it to `MiniMapView`'s constructor, and `MinimapPanel`'s
  test checks its CSS against it, so `game/views/` imports nothing from `bridge/`. The earlier
  text of this bullet ("the whole map inscribed in the ring", INBOX HC-Q6 (4)) is superseded by
  DEC-182.
- Still interim toward §8: no `'minimap'` renderer layer and no lower redraw cadence. A minimap
  click moves the camera through `MatchViewControls.lookAtMinimapPoint`, with no `Command`.
- `MapExplorer` belongs to `MatchCamera`. The free camera (drag pan, wheel zoom), the overview,
  the roof click, the explorer toolbar and the map legend are developer tools: they show only
  while the developer explorer is shown (next bullet; DEC-32, DEC-105, DEC-143). Normal play has
  no cathedral click and no "Leave cathedral" control (register CD-22 in
  [reference 15](../reference/game-design/15-figma-frames-and-creative-decisions.md) has a dated
  note): roofs open when the player's Legend walks in (DEC-143).
- **Explorer shown or hidden (2026-10-30).** The developer flag `?dev=1` starts a match with the
  explorer tools shown, and the hotkey Cmd+Shift+F3 or Ctrl+Shift+F3 shows or hides them in any
  build (DEC-105, DEC-117, DEC-118); `MatchHost` runs the hotkey, because the explorer belongs to
  its pointer controls, not to `Match`. The `MapExplorer` bullet above says the hotkey "is not
  built yet"; it is built. The design wording is pending in `INBOX.md` HC-T1 (T-199).
  (2026-11-02: both statements are out of date. The `MapExplorer` bullet was rewritten in 6a00e25,
  and T-199 was applied there (DEC-143).)
- **Roofs and the minimap (2026-11-02, DEC-143).** The owner's ruling: "the minimap should always
  be shown in the new stylized HUD. the dev options may not always be shown (such as free view,
  etc), but the minimap is not a dev item and is part of the HUD for players. building roofs
  should automatically disappear when players enter said buildings, not require players to hide
  them." Built: `Match` draws the minimap every frame and never reads the developer flag. The
  player's own minimap setting, on by default, may hide it once Phase 5, sprint 5.4 builds it
  (DEC-147). Roof
  state has one owner, `BuildingRoofs` (`game/`), which `Match` builds from
  `MapPresentation.buildings` and whose live `hidden` set `MapView`, `SceneryView` and
  `WorldObjectsView` read, as #30 built them. After each tick `Match` passes it the player's
  Legend's position, or none once the Legend is dead (no health left, or gone from the snapshot;
  DEC-149), and it opens the roof whose footprint holds that point, by the same polygon test as
  the roof click. The roof click and its restore are the developer explorer's only
  (`CanvasPointerControls`), so they never close the player's roof, and the player walking out
  never closes a roof the developer opened. Hiding the explorer puts the developer's roofs back
  and returns to the following camera at its base zoom (`MatchViewControls.leaveExplorer`), so
  developer state does not stay in normal play. A press the canvas gestures own (a minimap click, or
  any press with the explorer shown) is claimed until its release
  (`MatchViewControls.setPointerClaimed`), so the held attack button does not act on it. With the
  explorer shown, a click (a press whose pointer travels less than the click slop in total before
  its release) is resolved once at its release point in this order (`MatchViewControls.clickAt`,
  DEC-183): a living enemy unit there is attacked; else a click that toggles a roof is a roof
  click; else the click attacks the Cathedral gem there (it is drawn on top of the building,
  DEC-292), else the map object there (`PlayerCommands.attackObjectAt`). A drag does neither. A
  unit is there when the point is inside its hit disc (DEC-183 (2)), or, for a big boss with a body
  shape, inside that outline (`combatHitbox`, DEC-381, the exception to DEC-183 (2)). When units
  overlap, the one drawn on top wins (DEC-183). The held attack button does not pick a target:
  it aims at the point under the cursor (`attack-aim`, DEC-184, DEC-319 (6); `PlayerCommands`), and
  only the explorer's click picks a target: a unit first, else the gem, else a map object.
  In local matches, the explorer's click picks Legends and mobs by the hit radius reported by
  their registered view (`findUnitAt`). The held attack picks nothing, so it has no drawn-size
  rule: the 2026-11-27 merge of `feat/vanguard-kit` into `feat/vanguard-veil-hamstring` dropped
  the held-attack drawn-size pick of `50f9a082`, because DEC-184 says "A click must not attack
  only when a target is under the cursor." Health bars use the same display extent.
  Movement collision and attack reach still use simulation geometry. The Duel's seat input
  (`SeatCommands`, server) also sends `attack-aim`, so it needs no drawn-size rule.
  A click on the building the player's Legend stands in toggles
  nothing (its roof is already cut away), so it attacks (DEC-153). The owner selected "Allow attack"
  (option text: "A plain click on the world attacks even with the explorer shown; only drags and
  roof clicks are claimed."), DEC-150. This is the attack and roof input arbitration the
  2026-10-30 amendment gives this branch. View state only: the simulation and its determinism
  are untouched.
  This builds the "occupancy-driven cutaways" the 2026-10-30
  amendment below calls not yet scheduled; the "Free view and interior" row's Today cell says
  this since 2026-11-02 (T-199). This bullet supersedes two sentences of the 2026-10-20
  amendment: "only a selected roof is hidden while its furnished interior is shown" and
  "MapExplorer owns its private roof set, exposes a read-only view, toggles by polygon hit
  testing and clears on overview". `BuildingRoofs` owns the roof state now.
- **Building at a point (2026-11-02, DEC-149).** Core's `findBuildingAt` (`map/findBuildingAt.ts`)
  is the one "which building's interior holds this point" test over `MapBuilding` footprints:
  `BuildingRoofs` uses it, and capture zones are meant to reuse it. (2026-11-03, PR #64: zones
  share its point test, `isPointInAnyPolygon` in `utils/geometry.ts`, not the function: a fort
  zone is the court, DEC-145 (a).)

### 2026-10-20 — PR #30 review corrections and accepted cutaway design

The owner's 2026-10-16 sign-off in [PR #30](https://github.com/SamarjitBhogal/eternalus/pull/30)
supersedes the separate-interior approach in the unchanged historical table above and the API
compatibility note. The accepted model keeps one world scene and minimap: only a selected roof
is hidden while its furnished interior is shown. Permanent walls, buttresses and ground shadows
remain visible. Main-view placeholder building markers yield to the building art, including open cutaways;
minimap glyphs persist independently of cosmetic state (FR-017).

The public API now exports MapPresentationBuilder and the named MapPresentation and MapBuilding
types. This renames the presentation class without changing the existing content MapLayout type.
MapDefinition stays the generation contract in §4. Presentation contains scenery and building
silhouettes separately; it has no dead scale, ground colour or display-name fields. Building
footprints are the same transformed interior floor and door polygons used to draw each building.
MapExplorer owns its private roof set, exposes a read-only view, toggles by polygon hit testing
and clears on overview. Match shares that state with both views without changing the simulation.

MapBuildingInteriorBuilder furnishes a cathedral cross, apse, capture court and chapels, and each
palace's throne corridor. MapPalaceRoomsBuilder supplies the six furnished side rooms described
in 05. Each builder assigns building membership and visibility as pieces are created, rather
than inferring it from ID substrings or array index ranges. Shared anchors, floor radii, door
rectangles and enclosure dimensions live in content/maps/buildingGeometry.ts; colours live in
MAP_PALETTE. Small ellipse details use fewer vertices than landmark silhouettes.

The generated circular wallRing remains unchanged (§2–§3, ADR 0009). MapStrongholdBuilder fits
the oval palace within that ring in absolute world units using layout.wallRing, independent of
configured world aspect ratio. Decorative towers at fixed angles are removed: generated turrets
are the towers. MapStrongholdGatesBuilder joins the palace to each generated gate by team and
position, underneath the ring. Scenery intersecting ring bounds draws on ground, so it cannot
paint over generated wall segments, gates or turrets. Other authored scenery retains the §10
sketch-space interim. World dimensions still come from GameConfig (NFR-008).

B7 decision: remove the unused CathedralInteriorBuilder, CathedralInterior type, their obsolete
separate-scene tests, interiorWidth/interiorHeight and interiorZoom. This intentionally removes
the obsolete public API; no external consumer was identified. Same-world interiors replace it.
For DEC-36, generated wall and door features must replace any presentation-only boundary when
Duel becomes playable; snapshot-driven structures control closure, damage and collision. The
cutaway state controls appearance only and never grants access or removes gameplay walls.

### 2026-10-30 — PR #30 round-2 amendment

The owner accepted seeded, mirrored camps, including corner camps, in
[the round-2 review](https://github.com/SamarjitBhogal/eternalus/pull/30#pullrequestreview-5708899077)
(DEC-85, whose decision-log entry is owned by the reviewer). This supersedes §3 step 5 and §7's
older determinism restriction above: seeds now vary off-path camps and scenery while lane
structures and landmark anchors stay fixed. Independent per-side placement under ADR 0017
becomes a next-sprint stretch goal or post-MVP; mirrored parity is the accepted interim.

Match startup chooses a fresh unsigned seed at the client boundary and passes it to both map
generation and simulation. Off-path camps use seeded corridor slots; corner camps vary within
their content-defined corner band. Fixed lane structures, strongholds and the cathedral retain
their anchors. Scenery uses independent seeded streams for trees, boulders, houses and lakes,
then reflects west-half polygons east with identical shape and material. Mountains remain a
continuous border with seeded forms. Placement ranges live in scenery content. Decorative
lakes may be omitted if no clear position is found. Authored physical placements are supplied
to the simulation explicitly; terrain remains indestructible and destroyed scenery becomes walkable.
Same config and seed reproduce gameplay geometry and presentation.

Builders explicitly tag selection footprints and mirrored pieces; neither is inferred from
artwork IDs. Building membership and roof visibility retain the earlier amendment's contract.
Per-kind registries choose interiors and placement transforms. Cathedral massing, precinct and
throne-room geometry live in `content/maps/buildingGeometry.ts`; palace scale is derived from
the actual generated wall-segment footprints, including custom layouts. The obsolete public
`MapSceneryBuilder` export is removed; clients use `MapPresentationBuilder`.

Physical object polygons are assembled by `MapObjectBuilder` and injected through
`SimulationOptions.mapObjects`, separately from the map used by headless horde scenarios.
Health and destruction snapshots drive art and ruins; cutaways remain cosmetic. With
`mapObjects`, `Simulation` also stamps every blocking footprint into the `WorldMap` (minus bridge
passages) instead of the Stronghold feature's footprint, whose floor is walkable; a destroyed
object reopens its cells and marks the lane fields over them dirty. Conservative stamping
(DEC-14) closes palace room doors narrower than two cells in the grid; the collider still lets
units through them. The `terrain-changed` event follows in Phase 2 sprint 2.5, the Structure
family replaces obstacle-backed scenery in sprint 2.1 and walls and gates follow in sprint 2.4.
Duel door closure uses those structure snapshots; occupancy-driven cutaways are not yet
scheduled (INBOX).
Renderer caching and close-view material detail belong to the separate renderer follow-up in
INBOX, with camera-moving p95 measurements. The map keeps its seeded scenery and worn roads.
The HUD branch owns attack/roof input arbitration and bridge-backed toolbar state.

### 2026-11-03 — Lane-facing entrances and environmental remains

Cathedral side portals use shared doorway geometry alongside the north and south entrances.
Exterior portals, interior thresholds and roof-selection footprints align with the existing
walkable transept openings. Door ornaments and steps add no new solid footprints.

Lane roads follow the generated polyline with joined, world-sized surfaces and restrained wear.
Explicit `MapDecoration.isLaneSurface` metadata suppresses the main view's schematic lane
stroke when authored road surfaces exist; schematic maps and minimaps retain their route lines.
Road styling lives in `content/maps/map1Scenery.ts` and never changes lane routing.

Destroyed artwork is selected by physical object kind: tree stumps and fallen logs, burned house
shells, scattered rock fragments, collapsed tents, broken timber and ruined stone structures.
The client caches those polygons from the original footprint. Remains and cosmetic fire do not
add colliders, damage or simulation state; snapshot destruction still controls visibility and
walkability. Interior remains follow the same roof and parent-building visibility as intact art.

### 2026-11-03 — Front-facing stronghold shield (owner rulings DEC-158, DEC-159 of 2026-11-04)

The owner ruled that the Stronghold wall is an arc from cliff face to cliff face, not a ring
(DEC-158): the default stronghold boundary is an open, enemy-facing blue shield arc. This
supersedes the earlier amendment's unchanged circular-ring appearance. Its curved front, taller
tips and tessellation come from `defaultMapLayout.ts` (`wallRing.frontArc`). The profile is
required: there is no closed-ring wall (DEC-159). Layout validation rejects outer gates that would
end past ±90°, so each tip meets its cliff corner. Both sides use mirrored generated geometry. Gate count still
follows `numLanes`. Mountain bounds join the two rear endpoints to the world edge, so closed gates
still seal the base. Preset corner bounds are fitted behind that boundary instead of covering its
lane exits.

Each segment remains an independent wall object with the same health and destruction rules.
Physical footprints follow the visible curve; gate positions and lane starts share the same
profile while preserving the original lane and tower anchors. Generated strongholds carry copied `MapFeature.wallBoundary` dimensions, which palace
placement reads instead of mistaking the taller shield's extent for a larger palace radius.
`strongholdEnclosure` (`map/strongholdEnclosure.ts`) closes the arc with the cliffs into the
ground they enclose, along the outer face of each wall segment and gate (`outerFace` in
`map/wallRing.ts`); the Stronghold's heal zone is that ground less the shield's own (DEC-215, DEC-225).

`MapShieldBuilder` dresses those exact polygons with translucent blue panels, luminous edges,
seams, runes and emitter artwork for the existing turret features. `MapDecoration.replacesFeature`
suppresses the main view's plain feature marker; explicit object ownership removes the correct
panel artwork when its wall segment dies. The minimap retains its generated feature markers.
All decoration stays in the existing render layers and adds no new shield-immunity mechanic.

**2026-11-11 — DEC-238 visual stand-ins.**

[DEC-238](../reference/game-design/13-owner-decisions-log.md#batch-2026-11-10-pr-90-review-visuals) approves these provisional visuals.

### 2026-11-07 — Camp presentation

The DEC-238 corner-camp stand-in uses worn stone stairs, carved
pillars, a pointed arch and a suspended orange crystal. Lane towers retain their original forts and exact collision footprints, with decorative shrine artwork. They share that architectural
language, with troop equipment identifying their visual rank by distance from their team's
Stronghold: nearest heavy, second medium, any additional farther structures light. With the
current two structures per lane per side, heavy and medium appear; the light design is available
when map content includes a third. Counts, feature definitions, teams, positions, minion weights
and spawning rules retain their existing sources of truth. Camp dressing changes collision:
each camp uses one blocking footprint in place of the two blocking tents and two blocking
furniture pieces in the previous layout.

Forest camps have a separate woodland design: mossy standing stones, a broken dolmen, roots,
offerings and lanterns. `campScenery.ts` owns the materials and lane-theme order; dedicated
builders produce deterministic mirrored artwork. Solid feet and plinths retain explicit object
ownership for health and destruction; steps, shadows, light and suspended ornaments do not
become walls. Authored `replacesFeature` metadata suppresses only the main-view placeholder;
the feature's minimap marker and the core-sized corner camp ring remain visible alongside the
authored dressing.

### 2026-11-08 — Camp colors and expanded biomes

Lane-shrine crystals identify their faction: blue on the west/Light side and purple on the
east/Dark side. Corner shrines use orange crystals. `campScenery.ts` owns these palettes
independently of troop-equipment themes; the neutral woodland-camp design remains distinct.

`biomeScenery.ts` defines the alpine and volcanic presentation regions. Layered soils, terraces,
ice seams, drifts, ash, dead shrubs and crusted lava blend into the existing foothills. Mountains
inside each region use ice/snow or scorched-basalt materials, with volcanic fissures in the
southern range. Existing forest samples become snowy firs or charred trees, retaining their
original object IDs and trunk footprints. Region ground, small shrubs and weather marks are
cosmetic; lava channels, bridges, lanes and capture rules keep their existing geometry.

Explicit `ambientBiome` polygons and `sceneryAnimation` surfaces in `MapDecoration` supply the
client's atmospheric view. Metadata scales with the authored world geometry and is separate
from simulation state. Snow, ash, heat haze and molten shimmer never apply damage or statuses.

### Faction tower artwork

Lane tower dressing can use a top-down crystal sanctum: stepped plinths, carved pillars,
metal inlays and wing reliefs. `TowerSanctumBuilder` owns that cosmetic silhouette, with
faction crystal colours from `campScenery.ts`; troop equipment remains the lane-rank cue.
The existing fort builder remains the sole source of solid tower footprints. Decorative
pieces belong to the same destructible tower and never introduce additional collision.
Corner shrines and neutral woodland camps retain their distinct architectural language.

**2026-11-20 (`feat/duel-arena-only-legends`, SCRUM-450).** The Cathedral's four entrances are
Duel barriers: `MapBuildingInteriorBuilder` marks each doorway piece `MapDecoration.isDuelBarrier`,
and `MapObjectBuilder` makes each an indestructible `cathedral`-kind `MapObject` with
`isDuelBarrier` and `isBlocking: false`, so a normal match walks through as before. A Duel whose
rules close the Cathedral (`DUEL_RULES.arena.isCathedralClosed`) makes them block
(`match/duelArena.ts`) before `Simulation` builds the walk grid, the collision index and the world
objects, so both Legends stay inside. The doorways look the same either way; the closed-door
drawing is not built, and is requested in `INBOX.md` ("Duel closed-door drawing").

**2026-11-25 (`feat/duel-arena-only-legends`, DEC-348).** A Duel also drops every structure's map
object and everything a side built (`DUEL_RULES.arena.omittedObjectKinds`, `omitsSideObjects`), and
marks the Cathedral's walls `MapObject.isUnbreakable`, all in `match/duelArena.ts` before the walk
grid is built; trees, houses and rocks stay. The dropped objects' art is still drawn.

### 2026-11-21 — Lane tower markers and fallen structures (DEC-315, DEC-318)

The main view marks a standing lane tower through `StructureView`, which draws its kind's marker
(`STRUCTURE_MARKERS`, a square for a SpawnerTower and a diamond for a BuffTower) in the team colour
on the entity layer, above the fort's court, so the two look different. The map layer's style for
those kinds is `entity`: `MapView` draws no glyph. A fallen structure has no entity, so no marker.
A lane tower's own fort object (its court, keep and banner art) falls with it: `StructureRuins`
destroys that object, so its art goes through `WorldObjectsView.isFallen` (destroyed, or a ruin,
DEC-341; the name was `isDestroyed` before DEC-341) like that of any destroyed map object,
and the fort's remaining wall pieces stand as its ruins (DEC-217 (12), 07 §13). `MapView` also drops
the feature of every fallen structure, not only a tower (`isGone`), so the visuals match the logic
(DEC-315 (5)): a fallen gate or Stronghold, whose feature is not a destroyed map object, through
`RetiredFeatures` (a `mapFeatureId` seen standing in the snapshots and now gone); a fallen wall
segment or turret, which has no structure entity, through its map object's `isFallen`. Each
loses its main-view marker or footprint fill and its minimap glyph.

### 2026-11-21 — The aura field on the ground (DEC-323 (3))

A standing structure with an aura draws the field it covers: the ground within the aura's radius of
its outline box (`EntitySnapshot.aura`), faintly filled and ringed in the team colour, with a few
light particles drifting along the ring. `StructureView.drawGround` draws it; `EntityLayer` calls
every view's optional `drawGround` before any `draw` (08 §8), so the field lies under every unit and
tints none. The field is built once per structure, because a structure's box does not move, and the
particles are a fixed number per structure, so the cost stays flat. A fallen structure draws no
field. The mini map draws no field.

### 2026-11-23 — No mountain on the Stronghold wall (DEC-340)

No mountain's blocking mass touches the Stronghold wall, a gate or a wall turret. A mountain blocks
units and shots, so a mountain on the wall would hide a turret in rock and narrow a gate.
`MapSceneryBuilder` gives `MapMountainBuilder` the footprints of the wall's features
(`WALL_RING_KINDS`) as keep-clear areas. A mountain whose mass touches one is drawn smaller about
its anchor point, one size step at a time, until it is clear; its art shrinks with it. A mountain
that is still not clear at its smallest step is left out. The cliffs behind the Stronghold, not the
mountains, close the back of the base (DEC-158).

### 2026-11-23 — A structure's body that outlives its structure (DEC-341)

A structure's body that outlives its structure (a lane tower's fort, a wall turret's pylon) is a
ruin: its snapshot's `condition` is `ruin` (DEC-389), it still blocks, and its cells stay closed.
The client draws one ruin per footprint polygon, so a ruined fort keeps the shape of its walls. A
destroyed object draws one ruin over its whole box. The pylon stays as a ruin (DEC-341 (2)), with
its own health and bar (DEC-388). Until the tower-ruins work (#98) lands, every wall of a fallen
tower's fort blocks (DEC-217 (12)). #98 lets a fort's keep and the struck wall fall; its merge
note is in DEC-341 (2) and DEC-388.

### 2026-11-23 — Implementation status (branch `feat/shots-over-lava`, DEC-345)

A map object can carry two flags that say what its footprint does to a shot (`MapObjectFlags` in
`content/maps/mapObjects.types.ts`): `canShotsCross` (a shot flies over it; a unit or a dash still
collides with it) and `canLightShots` (a shot that flies over it, outside its passages, catches
fire). The map builder sets them: `MapLandscapeBuilder` gives lakes `canShotsCross` and lava rivers
both, through `MapDecorationBuilder.beginObject`. `MapObjectBuilder` copies them to the
`MapObject`, and `staticCollisionIndexOf` to each collision shape. Every other object has neither,
so it stops a shot. Collision reads the flags (10 §7); the map does not.

### 2026-11-26 — Camp fires carry the shot flags (branch `feat/shots-over-lava`, DEC-386, HC-Q105)

`MapSceneryBuilder` now sets both flags, `canShotsCross` and `canLightShots`, on each camp fire
object (`<camp>-fire`), through `MapDecorationBuilder.beginObject`. So the note above ("Every other
object has neither") no longer holds for camp fires. The fire's body follows the shot rule in the
2026-11-26 correction note in 10 §7. The map still decides nothing about shots: it only sets the
flags. The palace kitchen hearths (`MapPalaceRoomsBuilder`) carry no flag (`INBOX.md` HC-Q116).
2026-11-27: DEC-409 (2) keeps this: each hearth's stone block holds its fire, so the stone stops a
shot before the fire can light it.

### 2026-11-23 — Walls placed during the match (lane B PR 6, `feat/sentinel-kit`)

The `terrain-changed` event exists (the 2026-10-30 amendment above expected it in Phase 2
sprint 2.5). A wall placed during the match (a Shield Wall) reports its cells with it
(`map/RuntimeWalls`, [10](10-physics.md) §12). A destroyed map object still clears its cells and
marks the lane fields dirty directly (`INBOX.md` HC-B43 (2)).

### 2026-11-27 — Camp fires return on the new camp art (ranged-attacks fold, DEC-428, HC-Q139)

The new camp art builders (`MapCampBuilder`, `NeutralCampBuilder`) build no fire and give every
piece they build the `camp` object kind. `MapSceneryBuilder.campFire` builds the fire as its own
`furniture` object (`<feature>-camp-fire`, the same id as before) at the centre of every camp. Its
sizes live in `CAMP_FIRE_SIZES` and its shot flags, by camp kind, in `CAMP_FIRE_TRAITS` (both
`content/maps/campScenery.ts`). A forest camp's fire keeps both flags (DEC-409 (1)). At a corner
camp the stone altar stands at that centre, so the fire sits on the altar: the altar stops arrows,
and the fire has no `canLightShots`, so it lights no arrow (DEC-428).

## Related

- [03 Game model](./03-game-model.md)
- [07 Structures, obstacles and destructibles](./07-structures-obstacles-and-destructibles.md)
- [08 Game engine](./08-game-engine.md) (render pipeline, `SceneView`, `ViewRegistry`)
- [10 Physics](./10-physics.md) (grid resolution, colliders, `SpatialHash`)
- [11 Game AI](./11-game-ai.md) (flow-field following)
- [17 Extension recipes](./17-extension-recipes.md)
- [Map code audit (2026-10-05)](../reviews/2026-10-05-map-code-audit.md)
- [Research: game architecture and performance](../research/game-architecture-and-performance-research.md)
- [Reference: map](../reference/game-design/05-map.md)
