---
title: Code structure
description: The planned folder tree of packages/core and apps/client with one line per folder, the file conventions, the registries that are the single place of change, and a decision table for where new code goes; read this before creating a file.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-11-27
tags: [architecture, code-structure, conventions, registries]
paths: ['packages/core/src/**', 'apps/client/src/**', 'eslint.config.js', 'knip.json']
related:
  [
    'docs/architecture/01-layered-oop-model.md',
    'docs/architecture/04-entity-architecture.md',
    'docs/architecture/17-extension-recipes.md',
  ]
---

# Code structure

**Purpose.** Read this when you are about to create a file and need to know which folder it goes
in, what that folder may import, how the file must be named and split, and which registry line
makes the new code reachable. The tree below is the **planned** layout (decided, D6 and ADR 0006);
folders are created when their first class arrives, so the source tree, not this list, shows what
exists today; the map slice's interim pieces are in
[06-map-and-minimap.md](06-map-and-minimap.md) §10.

## 1. Principles

- One folder = one responsibility, with an explicit may-import list (a subset of what its layer
  allows, see [01-layered-oop-model.md](01-layered-oop-model.md) §2). Lower folders never import
  higher ones; the only folder that imports everything is the composition root.
- One class per file, companion files for its types, constants and tests (§5).
- Exactly one public surface per package: `packages/core/src/index.ts` (§6). No other barrels.
- Data has four homes that are never mixed: content, config, constants and settings (§7).
- Anything that lists "all the X" lives in exactly one registry file (§9). Adding an X means adding
  a class (or a content entry) and one registry line.

## 2. `packages/core/src/` (L2 Domain)

```
core/src/
  index.ts             public API (the only import surface)
  Simulation.ts        facade: enqueueCommand(), step(), snapshot(), on(), hash()
  config/              GameConfig + validateGameConfig() + createDefaultGameConfig(), countdownTicks(), MATCH_PHASES, MatchTimelineEntry types, VictoryConditionId
  content/             Type Object definitions by kebab-case ID, one subfolder per family
  utils/               Vec2, geometry, SeededRandom, deterministicMath, fnv1a, IdGenerator, RingBuffer
  teams/               PlayableTeam, Team, PLAYABLE_TEAMS, isPlayableTeam(), opponentOf() (shared by every layer; contract §2.2, 2026-10-03)
  state/               GameState, MatchRecord, ScoreBook, EntityStore, GameEvents, Snapshot types, MatchResult, ScoringState, StateHasher
  commands/            Command union, CommandQueue, applyCommand() and its handler registry
  entities/            Entity root + families, EntityFactory, EntityRegistry, strategies
  components/          Transform, Health, Movement, Combat, Abilities, Progression, Team, Collider, StatusEffects (+ StatusEffectRuntime), ...
  systems/             System interface, one class per system, SystemPipeline, DefaultSystemPipeline
  map/                 MapGenerator (+ MapBuilder), WorldMap, LaneGeometry, symmetry (types: content/maps)
  physics/             SpatialHash, Circle, ConvexPolygon, sat, sweptTests, Kinematics, CollisionResolver
  ai/                  Controller interface + controllers, Perception queries, aggro rules (data)
  abilities/           Ability, AbilityRuntime, effects/, restrictions/, shapes/, AbilityRegistry
  combat/              DamagePipeline, DamageSource, DeathResolver, ProjectileImpact (+ WeaponImpact)
  match/               MatchDirector, MatchPhase states, MatchTimeline, Scoring, VictoryCondition + defaults
  loadout/             Loadout model, validateLoadout(), autoBuildLoadout()
  diagnostics/         Invariant, InvariantRunner, invariants/, Logger port, DiagnosticEvent types, replay
```

| Folder          | Responsibility                                                                                            | May import                                                                                                               | Key classes and files                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils/`        | Generic, pure helpers with no game vocabulary                                                             | `utils/`                                                                                                                 | `Vec2`, `vec2.ts` (immutable and in-place forms), `geometry.ts`, `SeededRandom` (implements `Rng`), `deterministicMath.ts`, `fnv1a.ts`, `IdGenerator`, `RingBuffer`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `teams/`        | The team vocabulary every layer shares                                                                    | nothing                                                                                                                  | `teams.types.ts` (`PlayableTeam`, `Team`), `playableTeams.ts` (`PLAYABLE_TEAMS`, `isPlayableTeam()`, `opponentOf()`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `config/`       | The world and match parameters, their defaults and validation                                             | `utils/`, `teams/`                                                                                                       | `GameConfig`, `validateGameConfig()`, `createDefaultGameConfig()`, `matchPhases.ts` (`MATCH_PHASES`), `MatchTimelineEntry.types.ts`, `timelineMarkTick.ts`, `countdownTicks.ts`, `VictoryConditionId.types.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `content/`      | Immutable definitions keyed by ID; `ContentCatalogue` resolves `extends` and validates cross-references   | `content/`, `utils/`, `teams/` and `config/` (types)                                                                     | `ContentCatalogue`, `validateContent()`, `legends/`, `mobs/`, `bosses/`, `structures/`, `abilities/`, `weapons/`, `projectiles/`, `artifacts/`, `status-effects/`, `obstacles/`, `maps/`, `ai/profiles/`, `narrative/`, `progression/`, `match/`, `attacksByMode` (content/units/)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `components/`   | State owned by entities plus the small invariants that guard it                                           | `utils/`, `content/` and `teams/` (types)                                                                                | `Transform`, `Health`, `Movement`, `Combat`, `Abilities`, `Progression`, `Team`, `Collider`, `StatusEffects` (+ `StatusEffectRuntime`), `Carry`, `Loadout`, `Vision`, `Spawner`, `Capturable`, `ProjectileFlight`, `ProjectilePayload`, `Summoned` (the caster of a placed wall), `Outline.types.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `physics/`      | Shapes, broad and narrow phase, sweeps, kinematics; no entity knowledge                                   | `utils/`, `components/` (types)                                                                                          | `SpatialHash`, `Circle`, `ConvexPolygon`, `sat.ts`, `sweptTests.ts`, `sweepDisc.ts`, `Kinematics`, `CollisionResolver`, `flightSpeed.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `entities/`     | Identity and lifecycle: the family classes, factories, registries and strategy catalogues                 | `components/`, `content/`, `utils/`, `state/` (types), `physics/` (shapes)                                               | `Entity`, `Unit`, `Legend`, `Mob`, `Boss`, `Structure`, `Zone`, `Obstacle`, `Projectile`, `EntityFactory`, `EntityRegistry`, `StrategyRegistry`, `weaponSourceOf` (entities/strategies/)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `state/`        | The aggregate root, the event channel, snapshot DTOs and hashing                                          | `utils/`, `config/` (types), `content/` (types), `components/`, `entities/`, `map/` (types)                              | `GameState`, `MatchRecord`, `ScoreBook`, `MatchWorld`, `EntityStore`, `GameEvents`, `GameEventMap`, `Snapshot.types.ts`, `MatchResult.types.ts`, `ScoringState.types.ts`, `StateHasher`, `AllyDamageTally` (the `damage-applied` listener that feeds `AllyDamageStore`), `LineOfFire` (a class with its port `LineOfFireQuery` in `LineOfFire.types.ts`), `AreaHitQuery` (which bodies an area touches, for sweeps, ability areas, splashes), `ReachQuery` (target geometry: reach, aim point, facing point), `CollisionQuery.constants.ts` (`BODY_BEFORE_WALL_MARGIN`), `isTouchedBeforeWall` (the one contact rule `ProjectileSystem` and `LineOfFire` share), `placeWithRoom` (the one room test for a body that grows), `HitRunner.types.ts`, `LegendHitLog` (the `damage-applied` listener that keeps each Legend's last hit on a Legend of each other team, for the turrets), `TurretAmmoRule` (a turret's ammo: read it, load one) |
| `commands/`     | Everything a player, bot or developer menu can ask for, and how it is applied                             | `state/`, `entities/`, `utils/`                                                                                          | `Command.types.ts`, `CommandQueue`, `applyCommand.ts`, `CommandHandler.types.ts`, `handlers/*Handler.ts`, `defaultCommandHandlers.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `map/`          | Config + seed → `MapDefinition`; the runtime `WorldMap` with cost grid and flow fields                    | `config/`, `content/`, `teams/`, `utils/`, `physics/`                                                                    | `MapGenerator`, `MapBuilder`, `WorldMap`, `LaneGeometry`, `symmetry.ts` (map types in `content/maps/maps.types.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `combat/`       | Damage resolution, death causes, applying statuses, what a landed shot does                               | `components/`, `content/`, `state/`, `utils/`                                                                            | `DamagePipeline`, `DamagePipeline.types.ts`, `DamageStep.types.ts`, `<Name>Step.ts`, `defaultDamageSteps.ts`, `DeathResolver`, `ProjectileImpact.types.ts`, `<Kind>Impact.ts` (`WeaponImpact`), `falloffMultiplier.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `abilities/`    | Ability behaviour built from effect and restriction strategies                                            | `combat/`, `components/`, `content/`, `state/`, `utils/`                                                                 | `Ability`, `AbilityRuntime`, `effects/*Effect.ts`, `restrictions/*Restriction.ts`, `shapes/*Shape.ts` (ADR 0026), `AbilityRegistry`, `defaultAbilityRegistry.ts`, `summonPlacement.ts` (where a placed wall stands, for the cast and the aim preview)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `loadout/`      | The loadout model and its validation against content                                                      | `content/`, `utils/`                                                                                                     | `Loadout.types.ts`, `validateLoadout.ts`, `autoBuildLoadout.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `ai/`           | Controllers that read state and emit `Command`s; perception; aggro data                                   | `state/` (read), `commands/`, `config/`, `content/` (types), `teams/`, `utils/`                                          | `Controller`, `PlayerController`, `BotLegendController`, `MinionController`, `GuardController`, `TurretController`, `BossController`, `RoverController`, `Perception`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `match/`        | Phases, timeline, scoring, victory                                                                        | `state/`, `config/`, `components/`, `entities/` (types, DEC-221), `utils/`, `teams/`, content types, some `diagnostics/` | `MatchDirector`, `phases/*Phase.ts`, `MatchTimeline`, `Scoring`, `ScoreKeeper.types.ts`, `ScoringRule.types.ts`, `rules/*Rule.ts`, `defaultScoringRules.ts`, `VictoryCondition.types.ts`, `defaultVictoryConditions.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `diagnostics/`  | Invariants, the runner, the `Logger` port, diagnostic event types, the replay and property-test harnesses | `state/`, `components/`, `utils/`; types of `commands/` and `config/` (DEC-20)                                           | `Invariant`, `InvariantRunner`, `invariants/*Invariant.ts`, `Logger.types.ts`, `DiagnosticEvent.types.ts`, `replay.ts`, `Replay.types.ts`, `randomCommands.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `systems/`      | Per-tick logic; one class per system; the ordered pipeline                                                | Everything below it except another system                                                                                | `System`, `SystemContext.types.ts`, `SystemPipeline`, `DefaultSystemPipeline.ts`, `*System.ts`, `defaultProjectileImpacts` (`createDefaultProjectileImpacts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `Simulation.ts` | Composes the above; the only thing the client drives                                                      | Everything                                                                                                               | `Simulation`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

Every folder may import `teams/`, which imports nothing (DEC-171), whether or not its "May
import" cell names it.

Of `diagnostics/`, `match/` uses only the `Logger` port, `makeLogRecord` and `DebugConfig`, as
`systems/` do, so `diagnostics/` never imports `match/` ([12](12-game-story-and-match-director.md) §1).

`config/` holds some ids that it cannot type, such as `map.presetId`. They stay plain strings
there, and the code that sees content checks them against it.

## 3. `apps/client/src/` (L4, L3 and L1)

```
client/src/
  main.tsx                    composes <Provider store={store}><App/></Provider>, builds the controllers
  game/Match.ts               composition root for one match (sim + loop + renderer + input + views + bridge)
  game/createBrowserMatch.ts  the match factory main.tsx binds: browser adapters, Simulation, Match and MatchHost (DEC-50)
  game/SessionController.ts   boot → menu → loading → match → results
  game/engine/                L1: loop/, render/, camera/, input/, audio/, time/
  game/views/                 SceneView (draw order), EntityView + ViewRegistry, TerrainView, MinimapView
  game/input/                 keybindings.ts (INPUT_ACTIONS + DEFAULT_CHORDS), InputMapper
  game/settings/              SettingsController: settings intents → settings event + persistence
  bridge/                     store.ts, eventBus.ts, events.ts, Binding.types.ts, chordKey.ts, catalogue.types.ts, hud.types.ts, selectionRules.ts, matchSetupRules.ts, legendNames.ts, minimapRing.ts, slices/*, selectors/*
  data/persistence/           PersistenceController, repositories/*, StorageAdapter, adapters, schema/, dto/*
  data/resources/             ResourceController, AssetManifest (+ one file per asset group; a group family is one group, 14 §11), loaders/ (AssetLoader port + adapters), AssetCache
  data/logging/               SinkLogger, ConsoleSink, RingBufferSink, ErrorReporter, ReportWriter (port + adapters), ErrorReport.types.ts
  ui/screens/                 BootScreen, MainMenuScreen, LoadoutScreen, ProfileScreen, SettingsScreen, ...
  ui/hud/                     HealthBar, AetherBar, AbilityBar, MinimapPanel, MatchClock, Scoreboard, ...
  ui/components/              reusable presentational components, e.g. <KeyGlyph action="..."/>
  styles/                     global.css: tokens + reset only
  assets/                     licensed or team-made asset files, one folder per asset group (a group family is one group, 14 §11), licences/ (the typed manifest is data/resources/AssetManifest.ts, 14 §11)
```

| Folder                                       | Responsibility                                                                                                                                          | May import                                                                                    | Key classes and files                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `game/engine/loop/`                          | Fixed-step accumulator loop and the frame port                                                                                                          | Browser APIs, `engine/`                                                                       | `GameLoop`, `FrameScheduler` (port), `RafFrameScheduler`, `FakeFrameScheduler`                                                                                                                                                                                                                                                           |
| `game/engine/render/`                        | The only code that touches the 2D context                                                                                                               | Browser APIs, `engine/`                                                                       | `Renderer` (port), `Canvas2dRenderer`, `RecordingRenderer`, `SpriteAtlas`, `LayerStack`                                                                                                                                                                                                                                                  |
| `game/engine/camera/`, `time/`, `audio/`     | World ↔ screen transform; clocks; audio port                                                                                                            | Browser APIs, `engine/`                                                                       | `Camera`, `Clock`, `PerformanceClock`, `FakeClock`, `AudioOutput` (port), `WebAudioOutput`, `NullAudioOutput`                                                                                                                                                                                                                            |
| `game/engine/input/`                         | Raw device state, no game vocabulary                                                                                                                    | Browser APIs, `engine/`                                                                       | `InputDevice` (port), `KeyboardDevice`, `MouseDevice`, `GamepadDevice`, `FakeInputDevice`, `DeviceState.types.ts`                                                                                                                                                                                                                        |
| `game/views/`                                | Draw snapshots; the draw order lives in `SceneView` only                                                                                                | core `import type`, `engine/` port types, `views/`                                            | `SceneView`, `EntityView`, `ViewRegistry`, `defaultViewRegistry.ts`, `LegendView`, `MobView`, `StructureView`, `TerrainView`, `MinimapView`                                                                                                                                                                                              |
| `game/input/`                                | Bindings as data and device → `InputAction` → `InputIntent`                                                                                             | `engine/input/` types, core `import type`, `bridge/Binding.types.ts` and `bridge/chordKey.ts` | `keybindings.ts`, `InputMapper`, `BindingResolver` (types and `chordKey` in `bridge/`, because `ui/` and `bridge/` need them too)                                                                                                                                                                                                        |
| `game/settings/`                             | Settings and bindings in every session phase (13 §6.3)                                                                                                  | core, `input/`, `bridge/`                                                                     | `SettingsController`, `settingsState.ts` (persistence reached through a structural port)                                                                                                                                                                                                                                                 |
| `game/content/`                              | The display catalogue the UI reads: core's display content joined with the client's presentation data (art ids, accents, layouts, the effects renderer) | core, `bridge/` (types)                                                                       | `coreCatalogue.ts`, `buildDisplayCatalogue.ts`, `screenPresentation.ts`, `classPresentation.ts`, `hudPresentation.ts`, `CatalogueSource.types.ts`                                                                                                                                                                                        |
| `game/Match.ts`, `game/SessionController.ts` | Composition root and session flow                                                                                                                       | core, `engine/`, `views/`, `input/`, `bridge/`, `data/`                                       | `Match`, `SessionController`                                                                                                                                                                                                                                                                                                             |
| `bridge/`                                    | The one store and the one event bus; display-ready slices                                                                                               | core `import type`, `@eternalus/protocol` (types), `bridge/`                                  | `store.ts`, `eventBus.ts`, `events.ts`, `Binding.types.ts`, `chordKey.ts`, `catalogue.types.ts`, `hud.types.ts`, `selectionRules.ts`, `matchSetupRules.ts`, `legendNames.ts`, `opponentOf.ts`, `minimapRing.ts` (shared HUD layout geometry), `slices/matchSlice.ts`, `slices/sessionSlice.ts`, `slices/settingsSlice.ts`, `selectors/*` |
| `data/persistence/`                          | One facade over IndexedDB; repositories; DTOs; migrations                                                                                               | core `import type`, `data/`                                                                   | `PersistenceController`, `StorageAdapter` (port), `IndexedDbStorageAdapter`, `MemoryStorageAdapter`, `repositories/*Repository.ts`, `schema/migrations.ts`, `dto/*`                                                                                                                                                                      |
| `data/resources/`                            | One facade over asset loading and caching                                                                                                               | Browser APIs, `data/`                                                                         | `ResourceController`, `AssetManifest`, `loaders/AssetLoader.ts` (port) and `AssetLoader.contract.ts`, `loaders/UiImageLoader.ts`, `loaders/FontLoader.ts`, `loaders/ImageLoader.ts`, `loaders/AudioLoader.ts`, `loaders/JsonLoader.ts`, `AssetCache`                                                                                     |
| `data/logging/`                              | The client's logging: the sinks behind core's `Logger` port and the error reports (ADR 0025)                                                            | core, Browser APIs, `data/`                                                                   | `SinkLogger`, `LogSink.types.ts`, `ConsoleSink`, `RingBufferSink`, `ErrorReporter`, `ErrorReport.types.ts`, `ReportWriter.types.ts` (port) and `ReportWriter.contract.ts`, `DevServerReportWriter`, `MemoryReportWriter`                                                                                                                 |
| `ui/screens/`, `ui/hud/`, `ui/components/`   | React; reads selectors, dispatches UI intents to the bus                                                                                                | `bridge/`, `ui/`, `styles/`                                                                   | `App.tsx`, `*Screen.tsx`, HUD pieces, `KeyGlyph.tsx`                                                                                                                                                                                                                                                                                     |
| `styles/`                                    | Design tokens and reset                                                                                                                                 | none                                                                                          | `global.css`                                                                                                                                                                                                                                                                                                                             |

Beside `src/`, `apps/client/errorReportsPlugin.ts` (with its `.constants.ts` and `.test.ts`) is
the Vite plugin that `vite.config.ts` adds: an endpoint in the dev and preview servers only,
never in `vite build`, that writes the error reports to `logs/errors/` (ADR 0025 §1, §2).

## 4. Naming

| Thing                          | Convention                                                                                                       | Example                                                   |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Class file                     | PascalCase, only that class                                                                                      | `MovementSystem.ts`                                       |
| Non-class file                 | camelCase                                                                                                        | `applyCommand.ts`, `deterministicMath.ts`                 |
| Content definition file        | camelCase form of the ID, exporting a SCREAMING_SNAKE constant                                                   | `content/abilities/bladeRunner.ts` exports `BLADE_RUNNER` |
| Content family catalogue       | `<family>Catalogue.ts`                                                                                           | `content/abilities/abilityCatalogue.ts`                   |
| Content ID                     | kebab-case string, never renamed once a save or a release stores it                                              | `'blade-runner'`, `'spawner-tower'`                       |
| Registry population file       | `default<Registry>.ts` exporting `createDefault<Registry>()`                                                     | `entities/defaultEntityRegistry.ts`                       |
| System                         | `<Name>System`                                                                                                   | `CaptureSystem`                                           |
| Component                      | Plain noun                                                                                                       | `Health`, `StatusEffects`                                 |
| Strategy                       | `<Behaviour><Family>Strategy`                                                                                    | `FlowFieldMovementStrategy`, `MeleeAttackStrategy`        |
| Ability effect / restriction   | `<Kind>Effect`, `<Rule>Restriction`                                                                              | `KnockbackEffect`, `NotWhileCarryingRestriction`          |
| Invariant                      | `<Fact>Invariant`                                                                                                | `NoRemovalWithoutCauseInvariant`                          |
| Port / adapter / test double   | Port is the capability noun; adapter is `<Tech><Port>`; doubles are `Fake`, `Null`, `Memory`, `Recording` + port | `Renderer`, `Canvas2dRenderer`, `RecordingRenderer`       |
| Command and event types        | kebab-case string literals                                                                                       | `'cast-ability'`, `'entity-removed'`                      |
| React screen / HUD / component | `<Name>Screen.tsx`, `<Name>.tsx` + `.module.css`                                                                 | `LoadoutScreen.tsx`, `AbilityBar.tsx`                     |
| Redux slice / selector         | `<name>Slice.ts`, `select<Fact>`                                                                                 | `matchSlice.ts`, `selectMatchClock`                       |

Everything else (`camelCase` functions, `SCREAMING_SNAKE_CASE` constants, `is/has/can` booleans,
string-literal unions instead of `enum`) follows `CONTRIBUTING.md` §2.

## 5. Companion files

Each class has one file containing only that class. What the class needs besides itself sits next
to it, named after it (`CONTRIBUTING.md` §3.1):

```
components/
  Health.ts              # export class Health { ... }
  Health.types.ts        # export type ShieldBar = { readonly sourceId: string; current: number; max: number }
  Health.constants.ts    # export const MAX_SHIELD_BARS = 8;   (implementation detail, not tuning)
  Health.test.ts
```

Create a companion only when needed. Types shared by several classes belong to none of them:
put them in a shared file (`state/Snapshot.types.ts`, `commands/Command.types.ts`). Other files
import a class's types from `<Class>.types.ts`, not from the class file.

## 6. The public API rule

`packages/core/src/index.ts` is the only thing the client may import (`@eternalus/core`; deep paths
do not resolve because of the package `exports` map). Adding an export is an API change and is
called out in the PR. Planned surface: `Simulation` and `SimulationOptions`; the `Command`,
`Snapshot`, `EntitySnapshot` and `GameEventMap` types; `GameConfig`, `validateGameConfig`,
`createDefaultGameConfig`; `ContentCatalogue` and `loadDefaultContent()` (read-only definitions for
the loadout screen); `loadDisplayContent()` (the Legend and Legend-spec display data, validated
through the content rules, and the map features' display names, for the selection screens and the
HUD, the bot roster, setup data the session builds the rosters from, and the verdict lines and
each team's sovereign name, for the results screen; DEC-49, DEC-61, DEC-74, DEC-83, DEC-102,
ADR 0018); `Loadout`, `validateLoadout`, `autoBuildLoadout`; `PlayerController` and
`InputIntent`; the `Logger` and `LogRecord` types; `DiagnosticEvent`; `Replay` and `runReplay`;
`MapGenerator`, the `MapDefinition` types, `PlayableTeam` and `Team`
([integration contract](../agents/prompts/2026-10-03-ultracode-sessions.md) §2.2); the ID types.
Systems, entities, components and strategies stay internal.

## 7. Content, config, constants, settings

| Bucket        | What                                                        | Where                                                  | Example                                                   |
| ------------- | ----------------------------------------------------------- | ------------------------------------------------------ | --------------------------------------------------------- |
| **Content**   | Game data by ID: definitions, tuning numbers, display names | `packages/core/src/content/<family>/`                  | `LIGHT_MOB.health`, `VEIL.cooldownSeconds`, `displayName` |
| **Config**    | World and match parameters that shape a match               | `packages/core/src/config/GameConfig`                  | `numLanes`, `spawnTowersPerLane`, `tickRate`              |
| **Constants** | Implementation details that are not gameplay                | `<Class>.constants.ts` next to the class               | ring-buffer capacity, spatial-hash table size             |
| **Settings**  | Per-user preferences, persisted by the client               | `data/persistence` DTOs, `bridge/slices/settingsSlice` | keybindings, volume, developer menu enabled               |

If a number changes how the game feels, it is content (mark provisional ones `// TUNE:`). If it
changes the shape of the world, it is config. If a player may change it, it is a setting.

## 8. Where tests go

- Every source file has a sibling `<name>.test.ts(x)` in the same folder (Vitest, shuffled order
  with a fixed seed, no real timers). Coverage excludes `content/**` and `index.ts`.
- Contract tests for ports: one shared suite per port (`StorageAdapter.contract.ts`) executed
  against every adapter, so `MemoryStorageAdapter` and `IndexedDbStorageAdapter` prove the same
  behaviour (LSP).
- Replay fixtures (seed + command log + checkpoint hashes) live in `__fixtures__/` next to the
  test that replays them; a bug reproduced from a replay adds that replay as a fixture.
- Soak tests (thousands of ticks, heavy invariants on) carry an explicit `testTimeout` and run
  from a dedicated script (Recommendation: `npm run test:soak`, nightly in CI).
- Test doubles are real classes in `src/` next to the port (`FakeFrameScheduler`), not ad-hoc
  mocks, so knip sees them used and every test reads the same way.

## 9. Single place of change

| Registry                    | File                                                                                                                      | One line adds                                                                                                                                                                             |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EntityRegistry`            | `core/src/entities/defaultEntityRegistry.ts`                                                                              | A concrete entity class for an `EntityKind`                                                                                                                                               |
| `StrategyRegistry`          | `core/src/entities/strategies/defaultStrategyRegistry.ts`                                                                 | A movement, targeting, attack, pick-up or status-steering strategy                                                                                                                        |
| Damage steps                | `core/src/combat/defaultDamageSteps.ts`                                                                                   | A rule every hit runs through, at its position                                                                                                                                            |
| `AbilityRegistry`           | `core/src/abilities/defaultAbilityRegistry.ts`                                                                            | An `AbilityEffect`, `AbilityRestriction` or `AreaShape` class (ADR 0026)                                                                                                                  |
| `ControllerRegistry`        | `core/src/ai/defaultControllerRegistry.ts`                                                                                | A `Controller` for a `ControllerId`                                                                                                                                                       |
| Content catalogues          | `core/src/content/<family>/<family>Catalogue.ts`                                                                          | A definition (legend, mob, ability, weapon, ...)                                                                                                                                          |
| Breakability rules          | `core/src/content/structures/breakability.ts` (`BREAKABILITY_EVALUATORS`)                                                 | An evaluator for a `BreakabilityRule` kind                                                                                                                                                |
| Guard respawn rules         | `core/src/systems/GuardRoster.ts` (`respawns`)                                                                            | A `GuardRespawnRule` for a guard plan's `respawn` kind                                                                                                                                    |
| `SystemPipeline` order      | `core/src/systems/DefaultSystemPipeline.ts`                                                                               | A system, at its position in the tick                                                                                                                                                     |
| Projectile impacts          | `core/src/systems/defaultProjectileImpacts.ts` (`createDefaultProjectileImpacts`)                                         | A `ProjectileImpact` for an impact kind: an entry in `ProjectileImpactDataByKind` (`core/src/components/ProjectilePayload.types.ts`) and a line in `defaultProjectileImpacts.ts` (05 §10) |
| `GameEventMap`              | `core/src/state/GameEvents.types.ts`                                                                                      | An event name and payload type                                                                                                                                                            |
| `Command` union             | `core/src/commands/Command.types.ts`                                                                                      | A command (the handler registry then demands its handler)                                                                                                                                 |
| Command handlers            | `core/src/commands/defaultCommandHandlers.ts`                                                                             | A handler for a command type                                                                                                                                                              |
| Diagnostic events           | `core/src/diagnostics/DiagnosticEvent.types.ts`                                                                           | A diagnostic event name and its attributes                                                                                                                                                |
| Built-in invariants         | `core/src/diagnostics/defaultInvariants.ts`                                                                               | An invariant                                                                                                                                                                              |
| `MatchTimeline`             | `core/src/config/GameConfig` `timeline`                                                                                   | A scheduled match event                                                                                                                                                                   |
| `MatchPhaseRegistry`        | `core/src/match/defaultMatchPhases.ts`                                                                                    | A match phase class                                                                                                                                                                       |
| `TimelineActionRegistry`    | `core/src/match/defaultTimelineActions.ts`                                                                                | A timeline action handler and its `ACTION_RULES` line (`config/validateGameConfig.ts`)                                                                                                    |
| Victory conditions          | `core/src/match/defaultVictoryConditions.ts`                                                                              | A `VictoryCondition` (a way to win or lose)                                                                                                                                               |
| Scoring rules               | `core/src/match/defaultScoringRules.ts`                                                                                   | A hit or death rule for an entity family, a listener rule for another event, or a tick scorer for what each tick earns (12 §5)                                                            |
| `ViewRegistry`              | `client/src/game/views/defaultViewRegistry.ts`                                                                            | A view for an entity family or kind                                                                                                                                                       |
| `StatusCueRegistry`         | `client/src/game/views/defaultStatusCueRegistry.ts`                                                                       | A cue drawn on an entity while it has a status                                                                                                                                            |
| Draw order                  | `client/src/game/views/SceneView.ts`                                                                                      | A layer in the frame                                                                                                                                                                      |
| Keybindings                 | `client/src/game/input/keybindings.ts`                                                                                    | An `InputAction` with its default chords                                                                                                                                                  |
| Redux slices                | `client/src/bridge/store.ts` (`combineSlices`)                                                                            | A slice                                                                                                                                                                                   |
| Bridge events               | `client/src/bridge/events.ts`                                                                                             | A game → UI or UI → game message                                                                                                                                                          |
| Repositories and migrations | `client/src/data/persistence/PersistenceController.ts`, `schema/migrations.ts`                                            | A persisted record type / a schema step                                                                                                                                                   |
| Asset manifest              | `client/src/data/resources/AssetManifest.ts` (concatenates one file per asset group; a group family is one group, 14 §11) | An asset: its files (`file`, optional `file2x`), per-use `renditions` and, for an image placed at a baked slot, its draw `box`                                                            |
| Screens                     | `client/src/ui/App.tsx` (phase → screen)                                                                                  | A screen                                                                                                                                                                                  |

## 10. I am adding X → it goes in Y

| I am adding...                                  | It goes in...                                                                   | Plus                                                                                           |
| ----------------------------------------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| A tuning number or display name                 | `core/content/<family>/<id>.ts`                                                 | nothing else                                                                                   |
| A world parameter (`numLanes`)                  | `core/config/GameConfig`                                                        | a `validateGameConfig()` check, a map test                                                     |
| A new legend, mob, structure, boss class        | `core/entities/<family>/<Name>.ts` + a definition in `content/`                 | `defaultEntityRegistry.ts` line                                                                |
| A variant of an existing kind (new mob flavour) | `core/content/mobs/<id>.ts` only                                                | catalogue line                                                                                 |
| Per-entity state                                | `core/components/<Name>.ts`                                                     | attach it in the family's `attachComponents()`                                                 |
| Per-tick behaviour                              | `core/systems/<Name>System.ts`                                                  | `DefaultSystemPipeline.ts` line                                                                |
| Behaviour that varies by kind                   | `core/entities/strategies/<Name><Family>Strategy.ts`                            | `defaultStrategyRegistry.ts` line, strategy id in content                                      |
| A rule that changes every hit (05 §9)           | `core/combat/<Name>Step.ts` (a `DamageStep`)                                    | `defaultDamageSteps.ts` line, at its position in the order                                     |
| An ability, effect, restriction                 | `core/content/abilities/<id>.ts`; `core/abilities/effects                       | restrictions/<Name>.ts`                                                                        | `defaultAbilityRegistry.ts` line for a new class |
| A weapon, artifact, status effect               | `core/content/weapons                                                           | artifacts                                                                                      | status-effects/<id>.ts`                          | catalogue line |
| A command                                       | `core/commands/Command.types.ts` + `commands/handlers/<Name>Handler.ts`         | `defaultCommandHandlers.ts` line; a producer (`InputMapper`, controller, developer menu)       |
| An event                                        | `core/state/GameEvents.types.ts`                                                | emitter and listeners                                                                          |
| A runtime check                                 | `core/diagnostics/invariants/<Fact>Invariant.ts`                                | `defaultInvariants.ts` line                                                                    |
| A bot behaviour                                 | `core/ai/<Name>Controller.ts` or a behaviour-tree node                          | aggro numbers in `content/`                                                                    |
| Something drawn on the canvas                   | `client/game/views/<Name>View.ts`                                               | `defaultViewRegistry.ts` line (a status cue: `defaultStatusCueRegistry.ts`); `SceneView` order |
| A key or mouse action                           | `client/game/input/keybindings.ts`                                              | `InputMapper` mapping to an `InputIntent` field                                                |
| A screen or HUD element                         | `client/ui/screens/<Name>Screen.tsx` or `ui/hud/<Name>.tsx`                     | selector; slice if new data; bridge event if new game data                                     |
| Data React needs from the game                  | `client/bridge/events.ts` + `slices/<name>Slice.ts`                             | publish (throttled) from `Match`'s `MatchBridge`                                               |
| A persisted record                              | `client/data/persistence/dto/<Name>Dto.ts` + `repositories/<Name>Repository.ts` | `schema/migrations.ts` step, `PersistenceController` accessor                                  |
| An image, font, sound or JSON asset             | `client/src/assets/<group>/` + a line in its group's manifest file              | `licence` and `source` in the entry; a third-party licence text in `assets/licences/` (DEC-51) |
| A CSS token                                     | `client/styles/global.css`                                                      | nothing else                                                                                   |
| A rule change to tooling                        | an ADR in `docs/decisions/`                                                     | the config change in the same PR                                                               |

## 11. How knip and ESLint relate to the tree

- **knip** (`knip.json`) treats `packages/core/src/index.ts` and `apps/client/src/main.tsx` as
  entries and flags every file, export and type that nothing reaches. Consequences: no speculative
  exports, no barrel files, and a new class is only "done" when its registry line makes it
  reachable. `includeEntryExports: false` means exports of `index.ts` are not flagged, so the
  public API can lead the client by one PR. Adding a package means adding it to `knip.json` and the
  root `tsconfig.json` references (ADR 0001).
- **ESLint** today bans React, Redux and `@eternalus/client` imports in core and `Math.random`
  everywhere in core (`eslint.config.js`). Every boundary in §2 and §3 is expressible as a
  `no-restricted-imports` block per folder; Recommendation: add them in Phase 1 as folders appear.
  Sketch:

```js
{
  files: ['apps/client/src/ui/**/*.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: ['**/game/**', '**/data/**', '@eternalus/core'] },
    ],
  },
},
{
  files: ['apps/client/src/game/engine/**/*.ts'],
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: ['@eternalus/core', '**/views/**', '**/input/**', '**/bridge/**', '**/ui/**'] },
    ],
  },
},
```

- Determinism lint for core: `no-restricted-properties` bans `Math.random` everywhere in core and
  `Math.sin`, `Math.cos`, `Math.atan2`, `Math.exp` and `Math.pow` outside
  `packages/core/src/utils/deterministicMath.ts` (ADR 0012); `no-restricted-globals` for `Date`
  and `performance` is the next step of the same block.
- The tree, the tables in this doc and the lint blocks must agree; a PR that adds a folder updates
  all three ([01-layered-oop-model.md](01-layered-oop-model.md) §7).

## 12. Implementation status

HUD and character select (`feat/hud-and-character-select`, 2026-10-24). Folders and files the
branch added or moved. The §3 tree lines and the §9 and §10 rows that name them are in the design
text since 2026-10-28 (the owner approved them, `INBOX.md` HC-T1):

- **Assets.** `apps/client/src/assets/` holds one folder per asset group (`boot/`, `selection/`,
  `selection-primary/`, `selection-alternate/`, `selection-raster/`,
  `selection-primary-raster/`, `match/`) plus `licences/` (the Cinzel OFL and the Phosphor Icons
  MIT texts, DEC-51). The typed manifest is not in `assets/`: it is
  `data/resources/AssetManifest.ts`, which concatenates one file per group (a group family is one group, 14 §11)
  (`data/resources/<group>Assets.ts`), so adding an asset is one line in its group's file with
  its `licence` and `source`, plus the file. The generated `assets/manifest.json` of
  [14](14-persistence-and-resources.md) §11 stays planned. The loaders are
  `data/resources/loaders/` (`AssetLoader.ts` port, `UiImageLoader.ts`, `FontLoader.ts`); there is
  no `AssetCache` yet ([14](14-persistence-and-resources.md) §14).
- **Bridge.** `bridge/catalogue.types.ts` and `bridge/hud.types.ts` (display types shared with
  `ui/`), `bridge/selectionRules.ts`, `bridge/minimapRing.ts`, `bridge/legendNames.ts`, the
  `bridge/selectors/` folder and the new `assetsSlice` ([13](13-game-interface.md) §10).
- **Game.** `game/content/` builds the display catalogue the UI reads from core's display content
  (`coreCatalogue.ts`, `buildDisplayCatalogue.ts` and the presentation files) in place of
  `placeholderCatalogue.ts`. `main.tsx` calls `createCoreCatalogue` with its config's tick rate,
  the manifest's asset ids, the developer overrides and the status cue registry's ids (DEC-283),
  so no `game/content/` module reads `data/` or `game/views/`; the shipped catalogue for tests is `game/content/__fixtures__/shippedCatalogue.ts`.
  `game/session/` gains `selectionAssetGroups.ts`, `fillRosters.ts` (LOCK IN's roster fill,
  DEC-61) and
  `createRosterRng.ts` (its random stream, injected as `SessionControllerDeps.createRosterRng`) and
  loses `runPlaceholderLoad.ts`; new are `game/MatchBridge.ts`,
  `game/MatchHost.ts`, `game/createBrowserMatch.ts` and `game/prepareMatchWorld.ts`;
  `game/useMatch.ts` is gone (DEC-50).
- **Core.** `loadDisplayContent()` is exported from `@eternalus/core`: the Legend and Legend-spec
  display data, the locked class cards (DEC-48), the team display names and the bot roster (DEC-61,
  DEC-102), each validated through the content rules, the map features' display names (DEC-49;
  ADR 0018) and the profile screen's display name; core also exports the types `LegendClassId`,
  `BotRosterDefinition` and `EnemyRoverRule`. It takes the tick rate (`GameConfig.tickRate`, for
  the ability strategies' own tuning) and optional catalogues, each defaulting to the shipped one.
  The specs live in `packages/core/src/content/legends/specs/` (each says whether it
  can be picked, `isSelectable`, which gates LOCK IN; the client adds only art, accents and icons),
  the locked cards in `content/legends/locked/`, the team names in
  `content/teams/teamDisplayNames.ts`, the bot roster in `content/teams/botRoster.ts` (checked by
  `content/validation/BotRosterClassRule.ts` and `BotRosterDifficultyRule.ts`), the profile
  screen's name in `content/profile/profileDisplayName.ts`, the results screen's verdict lines in
  `content/narrative/verdictLines.ts` and each team's sovereign display name in
  `content/sovereigns/sovereignDisplayNames.ts` (game-loop plan GL-5; a stand-in until GL-3 puts
  the name on the `monarch` definition, plan §4.3); core exports the type
  `VerdictLines`.
- **Merge of the phase branch and roofs (2026-11-02).** With the phase branch's buildings (#30),
  `game/prepareMatchWorld.ts` builds the map's presentation and map objects once, and
  `createBrowserMatch.ts` hands the map, the map objects and `request.roster` to the `Simulation`
  (`SessionController.createMatch` builds that roster with `game/session/botRosterSlots.ts`,
  renamed `rosterSlots.ts` by DEC-173);
  `#30`'s `useMatch.ts` changes did not return (DEC-50). The cathedral interior scene, its camera paths and the "Leave cathedral"
  control are gone. New is `game/BuildingRoofs.ts`, the one owner of roof cutaways: the
  player's building and the developer explorer's clicks (DEC-143; [06](06-map-and-minimap.md)
  §10).

Ability framework (`feat/ability-framework`, 2026-11-13, updated 2026-11-14; ADR 0026). Files the branch added:

- **Core.** `abilities/` holds `AbilityRegistry`, `ComposedAbility`, `defaultAbilityRegistry.ts`,
  `CastValidator`, `CastInstance`, `TargetQuery`, `dashReach.ts`, `effects/`,
  `restrictions/` and `shapes/`. The slot state is `components/Abilities.ts` and
  `components/AbilitySlotRuntime.ts`, not an `AbilityRuntime` in `abilities/`, because
  `components/` may not import `abilities/`. `content/abilities/` holds the ability files, the
  catalogue, `loadAbilities.ts`, `aetherRegen.ts`, `knockback.ts` and `loadKnockback.ts`. Also new:
  `commands/handlers/CastAbilityHandler.ts`, `systems/AbilitySystem.ts`,
  `systems/AetherRegenSystem.ts`, `state/SlotReadiness.types.ts`, `state/PlayerSnapshotter.ts`,
  `ai/pickReadySlot.ts` and the two invariants in `diagnostics/invariants/`. `abilities/` imports
  one module beyond its §2 "May import" cell: `entities/unitFamilies` (`DamageEffect.ts`; ADR
  0026, `packages/core/AGENTS.md`). `CastValidator` implements `state/SlotReadiness.types.ts`,
  and `Simulation` builds one per match for the handler, `AbilitySystem`, the snapshot and the
  bots. The one `Aim` type lives in `components/AbilitySlotRuntime.types.ts`;
  `commands/Command.types.ts` re-exports it, as it re-exports `AbilitySlot` from `content/`: two
  type imports outside `commands/`' "May import" cell (ADR 0026 decision 2). The kit rule ("the
  spec's kit, else the class's") is `content/legends/specs/kitOf.ts`, exported for the client's
  kit rows; `Legend` reads specs from the source the `EntityFactory` puts in the spawn context. A
  dash reaches the walls through `state/CollisionQuery.types.ts` (`GameState.collisions`): the
  match's one `CollisionResolver`, which `CollisionSystem` shares, on the index
  `map/staticCollisionIndexOf.ts` builds for `Simulation`.
- **Client.** `game/AbilityCasts.ts` (the two cast modes), `game/content/kitRows.ts`,
  `game/AimTargeting.ts` (what the overlay draws, with the `MatchDeps.dashReach` port),
  `game/views/AimOverlayView.ts` with `aimShapePainters.ts`, and `ui/components/InfoPanelKit.tsx`
  ([13](13-game-interface.md) §10).

Hamstring (`feat/vanguard-hamstring`, 2026-11-22; DEC-268, DEC-269). Files the branch added:
`abilities/effects/ProjectileEffect.ts`, `abilities/AbilityImpact.ts` (the `ProjectileImpact` of
an ability's shot), `abilities/HitEffects.types.ts`, `entities/ProjectileLauncher.ts` and its port
`state/ShotLauncher.types.ts` (a port in `state/`, as `HitRunner.types.ts` is, because
`abilities/` may not import `entities/`), and `content/projectiles/hamstringBlade.ts`
([05](05-abilities-weapons-and-loadouts.md) §18, "Hamstring").

## Related

- [01-layered-oop-model.md](01-layered-oop-model.md): layers, ports and the rules the tree implements.
- [03-game-model.md](03-game-model.md): what lives in `state/`, `commands/`, `config/`.
- [04-entity-architecture.md](04-entity-architecture.md): `entities/`, `components/`, the registries.
- [05-abilities-weapons-and-loadouts.md](05-abilities-weapons-and-loadouts.md): `abilities/`, `loadout/`, the content families.
- [16-agentic-harness.md](16-agentic-harness.md): the skills that automate these placements.
- [17-extension-recipes.md](17-extension-recipes.md): one recipe per row of the decision table.
- [../process/guardrails.md](../process/guardrails.md): knip, ESLint and the coverage ratchet.
- `CONTRIBUTING.md` §2–§3 and `packages/core/AGENTS.md`, `apps/client/AGENTS.md`: the short versions.
