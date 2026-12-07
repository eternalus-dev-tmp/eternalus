---
title: Game model
description: The domain model of a running match, from GameState and the Command and GameEvents contracts to snapshots, the fixed-timestep and determinism rules, replays and the injected GameConfig; read this before touching core state, commands, events or config.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-12-06
tags: [architecture, game-model, state, commands, events, determinism, config]
paths:
  [
    'packages/core/src/state/**',
    'packages/core/src/commands/**',
    'packages/core/src/config/**',
    'packages/core/src/Simulation.ts',
  ]
related:
  [
    'docs/architecture/01-layered-oop-model.md',
    'docs/architecture/04-entity-architecture.md',
    'docs/architecture/15-diagnostics-and-runtime-testing.md',
  ]
---

# Game model

**Purpose.** Read this when you work on anything that reads or changes match state: it defines the
`GameState` aggregate, the `Command` and `GameEvents` contracts through which state changes and is
observed, the `Snapshot` the client renders, the `Simulation` facade, the fixed-timestep and
determinism rules that make every match replayable, and the `GameConfig` that shapes the world.
Everything here is a **sketch** of planned code; the exact names are the ones to use when the code
is written. The existing loop, command and event design from the old `docs/architecture.md` is
carried over unchanged.

## 1. One tick, end to end

```mermaid
flowchart LR
  IN[InputMapper / controllers / DeveloperMenu] -->|Command| Q["CommandQueues (bots', external)"]
  Q -->|next tick| APPLY[CommandApplySystem]
  APPLY --> SYS[SystemPipeline: AiSystem ... MovementSystem, CombatSystem, DeathSystem ... InvariantSystem]
  SYS -->|mutates| STATE[(GameState)]
  SYS -->|emits| EV[GameEvents]
  SYS --> SNAP[SnapshotSystem]
  SNAP -->|Snapshot| MATCH[Match: previous + current]
  MATCH --> VIEWS[views interpolate]
  MATCH -->|throttled| STORE[Redux store]
```

`Simulation.step()` runs the systems in the fixed order of the `SystemPipeline` (the list in
[02-code-structure.md](02-code-structure.md) §9), advances `tick`, and emits `tick-completed`.
Nothing outside core mutates state; nothing inside core reads the wall clock.

## 2. `GameState`, the aggregate root

```ts
// Sketch: packages/core/src/state/GameState.ts
export class GameState {
  public readonly config: GameConfig;
  public readonly rng: SeededRandom; // the only source of randomness
  public readonly entities: EntityStore; // deterministic, creation-order iteration
  public readonly world: MatchWorld | null; // definition, lane routes, WorldMap (grid, cost field, flow fields), structures index; null without a map
  public readonly teams: Readonly<Record<Team, TeamState>>; // structures alive, buffs, spawn counters (18 §3.4); the score is `TeamStats` (12 §5)
  public readonly hordes: HordeRegistry; // Horde aggregates (not entities)
  public readonly events: GameEvents;
  public readonly recentCommands: RingBuffer<TimedCommand>; // post-mortem context; recent events: events.recentEvents() (§4)

  public readonly match: MatchRecord; // the director's memory (12 §4) and its only writers (DEC-177); `phase` is `match.phase`

  public get tick(): number;
  public advanceTick(): void; // called once per step(), by Simulation only
}

// Sketch: packages/core/src/state/MatchRecord.ts — GameState.match (DEC-177)
export class MatchRecord implements MatchState {
  // the MatchState fields (12 §4) as read-only getters; only these five write them (DEC-172)
  public setPhase(next: MatchPhase): void; // MatchDirector only; stamps `phaseEnteredTick`, emits 'phase-changed'
  public holdIdle(isHeld: boolean): void; // the countdown phase only (DEC-88)
  public endMatch(result: MatchResult): void; // MatchDirector only, once; a second call throws
  public seatHuman(legendId: EntityId): void; // Simulation only, once, when the human slot's Legend spawns
  public reseatHuman(legendId: EntityId | null): void; // DevSetControllerHandler only (sim mode, DEC-294); emits 'human-reseated'
  public advanceTimeline(): void; // MatchDirector only, once per fired timeline entry
  // the scoring data's only writer (DEC-211): written by Scoring only, in its fold (12 §5)
  public readonly scoreBook: ScoreBook; // addRow, award, awardTeam, recordHit, takeAssists
  public get scoring(): ScoringState; // the book's data, read-only at every depth
}
```

`EntityStore` keeps entities in insertion order (DEC-20), which is creation order, except that a returning Legend is appended at the end (DEC-295): every `EntityId`
comes from a monotonically increasing counter (`utils/IdGenerator`) and is never reused: a Legend
that respawns is the same entity, not a new one with an old id (DEC-295). `forEach`
visits in that order, which is the iteration order every system uses (research
[§1](../research/game-architecture-and-performance-research.md#1-fixed-timestep-interpolation-and-determinism)).
Ids are strings (`entity-12`), so code that needs a total order compares them as strings or keeps
store order; it never sorts them as numbers. `remove(id, cause)` retires an entity for good, and
`withdraw(id, cause)` takes a dead Legend that waits to respawn out without retiring it, so the same
object can be added back (FR-051, DEC-295). Both are the only ways out and always carry a
`RemovalCause` (`'died' | 'despawned' | 'consumed' | 'dev-removed' | 'match-ended'`, plus the killer
for `'died'`); an invariant checks no entity disappears any other way. The store never
exposes a `Map` for iteration. `isTargetable(id)` is the one rule for whether an enemy may pick a
unit as a target: it is alive, and no status sets `untargetable` (Veil, DEC-266, DEC-327).

`GameState` is mutable only inside `Simulation.step()`, and only through component methods that
guard their own invariants (`Health.applyDamage` clamps; `Team.setTeam` emits `team-changed`).
It stores **ids of content**, never definition objects, so hashing, snapshots and replays see plain
numbers and strings ([§11](#11-content-by-id-never-embedded)).

## 3. Commands

Every change of intent enters as a `Command`: a plain, serialisable, discriminated object with the
actor's id. Player input, bots and the developer menu produce the same union, so the recorded
command log is a complete replay and cheats are replayable too.

```ts
// Sketch: packages/core/src/commands/Command.types.ts (fields per type in `CommandPayloads`)
export type Command =
  | { readonly type: 'move'; readonly actorId: EntityId; readonly direction: Vec2 }
  | { readonly type: 'stop'; readonly actorId: EntityId } // clears heading, attack target and aim point (18 §6.1)
  | {
      readonly type: 'attack-target';
      readonly actorId: EntityId;
      readonly targetId: EntityId;
      readonly mode?: AttackMode; // absent = 'basic'; 'melee' (DEC-308), later 'heavy' (05 §10)
    }
  | {
      readonly type: 'attack-aim'; // attack towards a point with no target (DEC-184, DEC-319)
      readonly actorId: EntityId;
      readonly aim: Vec2 | null; // null stops the aimed attack
      readonly mode?: AttackMode;
    }
  | {
      readonly type: 'cast-ability';
      readonly actorId: EntityId;
      readonly slot: AbilitySlot;
      readonly aim: Aim;
    }
  | { readonly type: 'intent'; readonly actorId: EntityId; readonly intent: InputIntent } // the human's per-tick input (11 §4.1)
  | { readonly type: 'pick-up'; readonly actorId: EntityId; readonly targetId: EntityId }
  | { readonly type: 'throw'; readonly actorId: EntityId; readonly aim: Aim }
  | { readonly type: 'interact'; readonly actorId: EntityId; readonly targetId: EntityId }
  | {
      readonly type: 'dev-spawn';
      readonly kind: EntityKind;
      readonly definitionId: string;
      readonly team: Team;
      readonly at: Vec2;
      readonly count: number;
    }
  | {
      readonly type: 'dev-spawn-mobs'; // one horde (13 §4, 18 §3.5)
      readonly team: PlayableTeam;
      readonly definitionId: string;
      readonly count: number;
      readonly origin: SpawnOrigin; // a structure, `{ lane, t }` or a point
    }
  | { readonly type: 'dev-remove-entity'; readonly entityId: EntityId }
  | {
      readonly type: 'dev-spawn-legend';
      readonly team: PlayableTeam;
      readonly definitionId: string;
    }
  | { readonly type: 'dev-remove-legend'; readonly entityId: EntityId }
  | {
      readonly type: 'dev-set-controller';
      readonly entityId: EntityId;
      readonly controllerId: ControllerId | null; // null: the bot the Legend's team lacks
    }
  | { readonly type: 'dev-set-assert-level'; readonly level: AssertLevel };
```

- Two `CommandQueue`s, the bots' (filled during `AiSystem`) and the external one
  (`enqueueCommand`: player, developer menu), are drained once (DEC-20), at the start of each
  `step()`: the bots' first, then the external, each in enqueue order (DEC-156). A command enqueued
  while a step runs (a bot deciding during `AiSystem`, an event handler) waits for the next drain,
  so every command applies exactly one tick boundary after it was issued. Controllers enqueue in
  store order, so the order is deterministic, and a replay, which feeds the external commands
  before each step, reproduces it.
- `applyCommand(command, handlers, ctx)` dispatches to the handler registered for
  `command.type` (DEC-20): one `CommandHandler` class per type in `commands/handlers/`, listed in
  `commands/defaultCommandHandlers.ts` (the single place of change, 02 §9). The registry's type
  needs a handler for every union member, so a new command does not compile until its handler
  exists. A handler validates (actor alive, slot ready, caps such as `maxLegendsPerTeam` not
  exceeded) and returns a `CommandRejectReason` instead of throwing; `applyCommand` announces it
  as `command-rejected`. Once `state.match.result` is set, `applyCommand` refuses every command as
  `match-ended` before any handler runs (FR-002).
- `dev-*` commands are the developer menu (requirements: add/remove Legends, spawn mobs from
  chosen origins, sim mode). They are ordinary commands so they appear in the log, respect the
  caps, and are covered by the same tests. `Match` only forwards them when the developer menu is
  enabled.

## 4. `GameEvents`, the typed channel

```ts
// Sketch: packages/core/src/state/GameEvents.ts
export class GameEvents {
  public on<K extends keyof GameEventMap>(type: K, handler: GameEventHandler<K>): Unsubscribe;
  public off<K extends keyof GameEventMap>(type: K, handler: GameEventHandler<K>): void;
  public emit<K extends keyof GameEventMap>(type: K, payload: GameEventMap[K]): void; // synchronous
  public recentEvents(): readonly TimedEvent[];
}
```

Events are synchronous, emitted during the tick and delivered to listeners in subscription order;
listeners that need to change state defer the change to their own system's pass (Nystrom's Observer
plus a deferred queue, research §2). One exception (DEC-406): an `entity-spawned` listener may
finish, at once, the setup of the entity that the event names. A roster spawns in the `Simulation`
constructor, before any pass, so a deferred change would show the entity unfinished on the first
tick. The table lists each such listener. `GameEvents` keeps the most recent events in a
`RingBuffer` (`recentEvents()`, capacity in `GameEvents.constants.ts`) for invariant reports.
Payload objects for high-frequency events (`damage-applied`) may be pooled (Recommendation, profile
first).

| Event                               | Payload                                                                       | Emitted by                                                                                                                                                                                                          | Typical listeners                                                                                                                                                 |
| ----------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `entity-spawned`                    | `{ entityId, kind, team }`                                                    | Any code that adds an entity (for example `EntityFactory` via `SpawnSystem`, `Simulation` for a roster, `RespawnSystem` for a returning Legend, `RangedProjectileAttackStrategy`, `DevSpawnHandler`, `GuardRoster`) | `SnapshotSystem`, views, `Scoring` (a row per Legend); `ProgressionSystem` raises a Duel Legend to max level at once (05 §18, DEC-406)                            |
| `entity-removed`                    | `{ entityId, cause: RemovalCause, killer? }`                                  | `DeathSystem`; `ProjectileSystem` for a spent shot (`consumed`)                                                                                                                                                     | `HordeSystem`, invariants                                                                                                                                         |
| `damage-applied`                    | `{ targetId, amount, absorbed, source: DamageSource }`                        | `DamagePipeline`                                                                                                                                                                                                    | `ProgressionSystem` (assists), `AiSystem` (aggro), `Scoring` (assists, structure damage)                                                                          |
| `human-reseated`                    | `{ from: EntityId \| null, to: EntityId \| null }`                            | `MatchRecord.reseatHuman` (sim mode, DEC-294)                                                                                                                                                                       | `Scoring`                                                                                                                                                         |
| `damage-blocked`                    | `{ targetId, source: DamageSource }`                                          | `DamagePipeline` (a step took the hit to 0)                                                                                                                                                                         | `CathedralGemSystem` (DEC-292)                                                                                                                                    |
| `entity-died`                       | `{ entityId, killer: DamageSource }`                                          | `DeathResolver`                                                                                                                                                                                                     | `DeathSystem`, `ProgressionSystem`, `Scoring`, `ObjectiveLostCondition`                                                                                           |
| `structure-destroyed`               | `{ entityId, kind, definitionId, team, lane }`                                | `StructureSystem`                                                                                                                                                                                                   | `EnragedSystem` (enraged lane), `StructureSystem` (walls, shields), `Scoring` (DEC-212), `ProgressionSystem` (structure XP, DEC-186; destroyer-only, DEC-341)     |
| `structure-breakability-changed`    | `{ entityId, isBreakable, lane }`                                             | `StructureSystem`                                                                                                                                                                                                   | `HordeSystem` (gate holding), views                                                                                                                               |
| `camp-cleared`                      | `{ entityId, team, killerId }`                                                | `SpawnSystem`                                                                                                                                                                                                       | `ProgressionSystem` (camp reward), `MatchDirector`                                                                                                                |
| `checkpoint-cleared`                | `{ pointId, checkpoint, defenceId, defendersTeam, team, killerId, position }` | `SpawnSystem` (`CheckpointGuardRespawn`)                                                                                                                                                                            | `ProgressionSystem` (checkpoint XP share, 07 §7)                                                                                                                  |
| `shield-bars-changed`               | `{ entityId, bars }`                                                          | `StructureSystem`                                                                                                                                                                                                   | HUD, views                                                                                                                                                        |
| `capture-progress`                  | `{ pointId, team, progress, checkpoint }`                                     | `CaptureSystem`                                                                                                                                                                                                     | HUD, `MinimapView`                                                                                                                                                |
| `checkpoint-reached`                | `{ pointId, team, checkpoint, presentLegendIds }`                             | `CaptureSystem`                                                                                                                                                                                                     | `Scoring` (DEC-214, DEC-223), `ProgressionSystem` (ultimate meter, DEC-273), `SpawnSystem` (checkpoint defenders, DEC-259)                                        |
| `capture-point-owner-changed`       | `{ pointId, from, to }`                                                       | `CaptureSystem`                                                                                                                                                                                                     | `MatchDirector`, `StatusEffectSystem`, `ZoneLevelUpSystem` (DEC-258), `SpawnSystem` (cancels waiting defenders, DEC-350), `CathedralGemSystem` (the gem's holder) |
| `minion-level-earned`               | `{ entityId }`                                                                | `VeterancySystem` (kills, 18 MS-16)                                                                                                                                                                                 | `MinionLevelSystem` (one minion level, DEC-168, DEC-353)                                                                                                          |
| `minion-levels-granted`             | `{ entityId, levels, sourceId }`                                              | `ZoneLevelUpSystem` (07 §7, DEC-258)                                                                                                                                                                                | `MinionLevelSystem` (one minion level, DEC-168, DEC-353)                                                                                                          |
| `phase-changed`                     | `{ from, to }`                                                                | `MatchRecord.setPhase` (called by `MatchDirector`)                                                                                                                                                                  | `Announcer`                                                                                                                                                       |
| `match-ended`                       | `{ result: MatchResult }`                                                     | `MatchDirector`                                                                                                                                                                                                     | client `MatchBridge` (the results flow)                                                                                                                           |
| `ability-cast`                      | `{ casterId, abilityId, slot }`                                               | `AbilitySystem`                                                                                                                                                                                                     | views (VFX), `Announcer`                                                                                                                                          |
| `status-applied`                    | `{ entityId, statusId, sourceId }`                                            | `StatusEffectApplier` (DEC-41)                                                                                                                                                                                      | views, HUD                                                                                                                                                        |
| `status-expired`                    | `{ entityId, statusId, sourceId }`                                            | `StatusEffectSystem`                                                                                                                                                                                                | views, HUD                                                                                                                                                        |
| `status-stacks-lost`                | `{ entityId, statusId, sourceId, stacks }`                                    | `StatusEffectApplier.removeStacks` (DEC-353)                                                                                                                                                                        | views, HUD                                                                                                                                                        |
| `horde-spawned` / `horde-dissolved` | `{ hordeId, lane, team, memberIds }`                                          | `SpawnSystem` / `HordeSystem`                                                                                                                                                                                       | `EnragedSystem`, `MinimapView`, `ZoneLevelUpSystem` (DEC-258)                                                                                                     |
| `level-up`                          | `{ entityId, level }`                                                         | `ProgressionSystem`                                                                                                                                                                                                 | `AbilitySystem` (scaling), HUD                                                                                                                                    |
| `ultimate-charged`                  | `{ entityId, amount, charge, cause }`                                         | `ProgressionSystem` (05 §6)                                                                                                                                                                                         | `GameState.charges` (`ultimate-never-fills-passively`, 05 §16)                                                                                                    |
| `assist-earned`                     | `{ legendId, victimId }`                                                      | `LegendDeathRule` (in `Scoring`)                                                                                                                                                                                    | `ProgressionSystem` (ultimate meter, DEC-272)                                                                                                                     |
| `legend-respawned`                  | `{ entityId, team, position, owedXp }`                                        | `RespawnSystem` (after `entity-spawned`, FR-051, DEC-295)                                                                                                                                                           | `ProgressionSystem` (buffers the owed XP and pays it on the next tick, DEC-186), the `level-matches-xp` invariant (checks the recipient is back in the store)     |
| `team-changed`                      | `{ entityId, from, to, cause }`                                               | `Team` component                                                                                                                                                                                                    | `HordeSystem`, views                                                                                                                                              |
| `greater-boss-summoned`             | `{ bossId }`                                                                  | `MatchRecord.eruptGem` (the `summon-greater-boss` timeline action)                                                                                                                                                  | `GemEruptionSystem` (the blast, DEC-371), `SpawnSystem` (spawns the boss), `CathedralGemSystem` (removes the gem), client `CathedralCutscene`                     |
| `boss-summoned`                     | `{ entityId, kind }`                                                          | `SpawnSystem` (on `greater-boss-summoned`)                                                                                                                                                                          | `Announcer`, `AiSystem` (camps turn aggressive)                                                                                                                   |
| `boss-entrance`                     | `{ bossId }`                                                                  | `SpawnSystem` (the Greater Boss spawn)                                                                                                                                                                              | views and audio (later; the roar, reference 04)                                                                                                                   |
| `boss-telegraph`                    | `{ bossId, move }`                                                            | `BossMoveHandler` (a `boss-move` command from `BossController`, 11 §4.6)                                                                                                                                            | views (later; the move's warning), tests                                                                                                                          |
| `boss-move-executed`                | `{ bossId, move }`                                                            | `BossMoveSystem` (the move lands, 11 §4.6)                                                                                                                                                                          | views (later), tests                                                                                                                                              |
| `command-rejected`                  | `{ command, reason }`                                                         | `applyCommand`                                                                                                                                                                                                      | `DeveloperMenu`, tests                                                                                                                                            |
| `collision-anomaly`                 | `{ entityId, from, to, colliderId }`                                          | `CollisionSystem`                                                                                                                                                                                                   | `InvariantSystem`, `Logger`                                                                                                                                       |
| `invariant-violated`                | `{ invariantId, tick, details }`                                              | `InvariantRunner`                                                                                                                                                                                                   | `Logger`, `PerfOverlay`, tests (throw)                                                                                                                            |
| `tick-completed`                    | `{ tick }`                                                                    | `Simulation`                                                                                                                                                                                                        | `Match` (publish snapshot, throttle to the store)                                                                                                                 |

Systems subscribe in their constructor and never call another system. `Simulation.on()` exposes
the same channel to the client; the bridge re-publishes a throttled subset to React.
`GameEventMap` (`state/GameEvents.types.ts`) lives below `commands/`, so a payload that carries a
higher layer's value types it structurally: `command-rejected.command` is `{ type: string }`,
`ability-cast.slot` a string.

## 5. `Snapshot`

`SnapshotSystem` is the last system of the tick and produces an immutable, structured-clone-safe
DTO: plain objects, arrays, numbers and strings, no class instances, functions or `Map`s, so it
can be `postMessage`d to a Worker later without change (decided, D8; research §8).

```ts
// Sketch: packages/core/src/state/Snapshot.types.ts
export type Snapshot = {
  readonly tick: number;
  readonly match: MatchSnapshot; // phase, phaseEnteredTick, the unfired timeline marks (12 §3), the countdown end tick (DEC-278), humanLegendId
  readonly entities: readonly EntitySnapshot[]; // store (creation) order
  readonly hordes: readonly HordeSnapshot[];
  readonly teams: Readonly<Record<Team, TeamSnapshot>>;
  readonly player: PlayerSnapshot | null; // the human Legend's player-only HUD data (05 §15, DEC-232)
  readonly mapRevision: number; // increments when destructible terrain changed
};

// One group per component; a group is null when the entity has no such component, so a view
// never draws a made-up value (DEC-17).
export type EntitySnapshot = {
  readonly id: EntityId;
  readonly kind: EntityKind;
  readonly family: EntityFamily;
  readonly definitionId: string;
  readonly mapFeatureId?: string; // a structure's or zone's map feature (MapFeatureLink; DEC-212, DEC-231)
  readonly specId?: string; // a Legend's sub-class from its roster slot, so the client draws its sprite (DEC-378 (2), DEC-397)
  readonly combatHitbox?: Polygon; // a big boss's body outline in world units, mirrored to its facing; a click inside it selects the unit (DEC-381)
  readonly team: Team | null;
  readonly isHidden?: boolean; // present, true, while a status sets `hidden` (Veil, DEC-266, DEC-327)
  readonly transform: {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly facing: { readonly x: number; readonly y: number }; // unit vector (10 §10)
  } | null;
  readonly health: {
    readonly current: number;
    readonly max: number;
    readonly shieldBars: readonly number[];
  } | null;
  readonly progression: {
    readonly level: number;
    readonly xp: number; // XP earned inside the current level (resets on level-up)
    readonly xpToNext: number | null; // XP the current level needs to reach the next; null at the cap (DEC-224)
  } | null; // any entity with Progression (every Legend), not only the player (DEC-224)
  readonly aether: {
    readonly current: number;
    readonly max: number;
  } | null; // any entity with an aether pool (every Legend), not only the player (DEC-230)
  readonly statuses: readonly StatusSnapshot[] | null; // oldest first; null without StatusEffects
  readonly projectile: ProjectileSnapshot | null; // a shot's flown share and ending (DEC-306, DEC-322); null for any other entity
  readonly gem: {
    readonly holder: Team; // who holds the Cathedral: the gem shows that team's colour (DEC-291)
    readonly glowTicksLeft: number;
    readonly glowHits: number; // hits since the glow last went dark (DEC-292)
    readonly ticksSinceHit: number | null;
  } | null; // the Cathedral gem's CathedralGemState only
  readonly swing: SwingSnapshot | null; // the unit's latest melee sweep, display only (DEC-304); null when it made none
  readonly anim: AnimState;
};
export type SwingSnapshot = {
  readonly atTick: number; // the tick the swing was made
  readonly direction: { readonly x: number; readonly y: number }; // unit vector
  readonly radius: number; // metres from the attacker's centre
  readonly arcDegrees: number;
};
export type StatusSnapshot = {
  readonly id: StatusEffectId;
  readonly ticksActive: number; // since first applied; a reapplication keeps counting
  readonly ticksLeft: number | null; // null for a status that lasts until removed
};
```

The groups a consumer may read by `mapFeatureId` are core's `FeatureKeyedGroup`, declared beside
`EntitySnapshot`: at most one entity of a feature carries each, which `map-feature-groups-unique`
checks ([15](15-diagnostics-and-runtime-testing.md) §3; DEC-233, DEC-256).

`SnapshotSystem` builds each `EntitySnapshot` through `EntitySnapshotter`
(`state/EntitySnapshotter.ts`), one group per component, so a new component group changes that
class and the `EntitySnapshot` type, never `GameState` (DEC-232).

Core decides what is hidden (ADR 0016 point 1): `isHidden` is one flag for every viewer, made in
core from the statuses, and present only while a status sets `hidden`. The client does not read
the statuses to find it. Its `Viewer` decides how a hidden unit shows to the player
([08](08-game-engine.md) §8), and `findUnitAt` (the unit under a click) skips a hidden unit, so a
click does not pick one (DEC-327).

`Match` keeps the two latest snapshots (`previous`, `current`); `SceneView.draw(previous, current,
alpha)` pairs the entities of both by id (both arrays are in store order; an entity spawned or
removed between them is in one only) and lerps positions and facings (the research's "two positions per
entity, stored in the snapshot, never in the entity"). `mapRevision` lets `TerrainView` and
`MinimapView` rebuild their cached layers only when terrain changed (Dirty Flag).

## 6. The `Simulation` facade

```ts
// Sketch: packages/core/src/Simulation.ts
export type SimulationOptions = {
  readonly config: GameConfig;
  readonly content: ContentCatalogue;
  readonly seed: number;
  readonly logger: Logger;
  readonly debug?: DebugConfig; // { assertLevel: 'off' | 'light' | 'heavy'; heavyEvery: number }
};

export class Simulation {
  public constructor(options: SimulationOptions); // validates config and content, builds the pipeline
  public get tick(): number;
  public enqueueCommand(command: Command): void; // applied at the start of the next step()
  public step(): void; // exactly one tick, never fractional
  public snapshot(): Snapshot;
  public on<K extends keyof GameEventMap>(type: K, handler: GameEventHandler<K>): Unsubscribe;
  public hash(): number; // StateHasher over the canonical state
  public exportReplay(): Replay;
  public dispose(): void;
}
```

The facade is what the client, tests and replays drive; its constructor is the composition root of
core (registries, `SystemPipeline`, `MatchDirector`, `InvariantRunner`). It takes every dependency
through `SimulationOptions`: no globals, no module-level singletons.

## 7. The fixed-timestep contract

The simulation advances only in whole ticks of `TICK_MS = 1000 / config.tickRate` (30 ticks/s,
decided D9). Rendering happens on every animation frame and interpolates between the last two
ticks. The loop lives in the client's `GameLoop` (L1); the contract it must honour is this:

```
requestAnimationFrame(t)
  accumulator += min(t - lastT, MAX_FRAME_MS)   // clamp: a background tab cannot demand thousands of ticks
  while accumulator >= TICK_MS:
      Match.tick()        // human InputIntent → Commands, simulation.step(), rotate previous/current
      accumulator -= TICK_MS
  Match.render(alpha = accumulator / TICK_MS)    // views lerp between previous and current
```

- `MAX_FRAME_MS = 5 * TICK_MS` (`TUNE`, from the existing design; Fiedler caps at 0.25 s and
  four steps per frame, research §1). The game slows down instead of spiralling.
- `step()` is called exactly once per tick and never with a fraction. Core never learns `t`.
- Bots decide during tick N (`AiSystem`) and their commands apply in tick N+1, like the human's.
- Tests drive `GameLoop` with `FakeFrameScheduler` and drive `Simulation` directly with `step()`.

## 8. Determinism rules

Same seed + same command log = same match, bit for bit, on the same machine and browser. The
JavaScript-specific hazards and their rules (research §1, table "Determinism pitfalls"):

| Hazard                                    | Rule in core                                                                                                                                                                                                | Enforcement                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `Math.random()`                           | Only seeded RNGs: `GameState.rng` (`SeededRandom`, sfc32, seeded from the match seed), which systems reach as `SystemContext.state.rng`, and the `Rng` that `MapGenerator` creates from its seed (ADR 0009) | ESLint `no-restricted-properties` (exists)                        |
| `Date`, `performance.now`, timers         | Time is `tick`; durations are ticks converted from seconds at load                                                                                                                                          | tsconfig (no DOM/Node types); planned `no-restricted-globals`     |
| `Map`/`Set`/object iteration order        | Never drive simulation order from a `Map`; iterate `EntityStore` (creation order) or arrays built in tick order                                                                                             | Review; `EntityStore` API exposes no `Map`                        |
| `Array.prototype.sort` comparators        | Comparators are pure and total; ties broken by entity id                                                                                                                                                    | Review; `utils/compareById`                                       |
| Transcendental `Math.*`                   | `sin`, `cos`, `atan2`, `exp`, `pow` only through `utils/deterministicMath.ts`; steering works with vectors, never angles                                                                                    | ESLint `no-restricted-properties` with a file override (ADR 0012) |
| Update order and removal during iteration | Fixed `SystemPipeline` order; spawns and removals are deferred to `SpawnSystem`/`DeathSystem` (`RespawnSystem` also adds entities)                                                                          | Design + `InvariantSystem`                                        |
| Floats                                    | Doubles are fine for single-machine replays; revisit fixed point only for networked lockstep                                                                                                                | None needed                                                       |

## 9. `StateHasher` and replays

`StateHasher` computes a 32-bit FNV-1a hash (offset basis `0x811c9dc5`, prime `0x01000193`,
`Math.imul`; research
[persistence C3](../research/persistence-input-diagnostics-research.md#c3-testing-a-running-game-properties-replays-golden-hashes-soak-tests))
over a canonical serialisation of its own (DEC-20): `tick`, `phase`, the RNG state, then every
entity in store order with its component fields in a fixed order, including state the client never
sees (velocity), then the other match fields once the match has left its initial state (a match
no director runs keeps its hash). It does not hash the snapshot, so the hash covers what the snapshot leaves out; a
component with simulation state adds its fields in `StateHasher`. `Simulation.hash()` is cheap
enough to call every N ticks in tests and on demand from the developer menu.

```ts
// Sketch: `ReplayOf<S>` and `ReplayTargetFactoryOf<S>` are generic, in
// packages/core/src/diagnostics/Replay.types.ts; the concrete types below are in
// packages/core/src/Simulation.types.ts.
// What the match was built with: the required `seed` and `config` and the optional `map`,
// `mapObjects` and `roster` of `SimulationOptions`.
export type ReplaySetup = Pick<
  SimulationOptions,
  'seed' | 'config' | 'map' | 'mapObjects' | 'roster'
>;
export type Replay = ReplaySetup & {
  readonly versions: { readonly core: string; readonly content: string; readonly schema: number };
  readonly commands: readonly { readonly tick: number; readonly command: Command }[];
  readonly checkpoints: readonly { readonly tick: number; readonly hash: number }[];
};
```

A replay is self-contained: its setup (seed, config and, when the match had them, the generated
map, the map objects and the whole roster), the command log and the versions. The setup is plain
data and `exportReplay()` copies it from the options the match was built with, so a replay
reproduces a match whose world the client prepared (the roster can depend on the player's pick)
without the code that prepared it. `runReplay(replay, createTarget)` builds a fresh `Simulation`
through the factory it is given, which receives the replay itself and builds from its setup
fields (so `diagnostics/` never imports `Simulation`), feeds the commands at their ticks, and compares `hash()` at each checkpoint.
Replays are the regression-test format (fixtures under `__fixtures__/`, format in
[15](15-diagnostics-and-runtime-testing.md) §7), the bug-report format (the developer menu can dump
one) and the match-history record persisted by `ReplayRepository`.

## 10. `GameConfig`

The world is generated from config (decided, D7): change `numLanes` and the map, the towers, the
flow fields and the spawn schedule follow. Config is a plain object, validated once, injected into
`Simulation` and never imported as a global (rule A in 01-layered-oop-model.md §4).

```ts
// Sketch of the target: the integration contract §2.2 fields (config/GameConfig.types.ts) plus
// the three planned MatchConfig fields
export type GameConfig = {
  readonly tickRate: number;
  readonly map: MapConfig; // 06 §2: counts, world size, nav cell size, flow-field sizes and preset; lane and rift layout is MapLayout content
  readonly match: MatchConfig;
  readonly limits: LimitsConfig;
};

export type MatchConfig = {
  readonly legendsPerTeam: number;
  readonly legendsPerLane: number;
  readonly countdownSeconds: number;
  readonly hordeSizes: { readonly light: number; readonly medium: number; readonly heavy: number };
  readonly plannedMatchSeconds: number;
  readonly hordeSpawnIntervalSeconds: number;
  readonly capturePoints: CapturePointConfig;
  readonly timeline: readonly MatchTimelineEntry[];
};

export type LimitsConfig = {
  readonly maxLegendsPerTeam: number;
  readonly maxUnitsPerTeam: number;
};
```

The MVP defaults live in `config/defaultGameConfig.ts` (marked `TUNE` where provisional) and the
requirement ceilings in `config/GameConfig.constants.ts`; this table records where each comes from.

| Field                                               | Meaning                                                                      | Source                                     |
| --------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------ |
| `tickRate`                                          | the one supported rate                                                       | decided, D9                                |
| `numLanes`                                          | odd, so the Cathedral sits on the middle lane                                | requirements doc, MVP list; 06 §2          |
| `spawnTowersPerLane`, `buffTowersPerLane`           | per lane and team                                                            | requirements doc                           |
| `campsPerSide`                                      | placed between lanes                                                         | requirements doc                           |
| `cornerCamps`                                       | **MVP-if-time**; 0 disables                                                  | game doc, Outer (Corner) Camps             |
| `legendsPerTeam`, `legendsPerLane`                  | the lane Legends plus the Rover                                              | game doc, Minions and lanes; contract §2.1 |
| `maxLegendsPerTeam`, `maxUnitsPerTeam`              | caps the developer menu and spawners respect                                 | requirements doc, developer menu           |
| `countdownSeconds`                                  | the freeze length: no tower spawns, nothing moves (DEC-81)                   | requirements doc; DEC-81                   |
| `hordeSizes`                                        | per weight class; the opening hordes are one per lane (`map.numLanes`)       | requirements doc; DEC-84                   |
| `plannedMatchSeconds`                               | the target match length; its value: `config/defaultGameConfig.ts`            | DEC-13; DEC-81                             |
| `flowFieldCorridorHalfWidth`, `flowFieldCellBudget` | a lane field's corridor reach; cells rebuilt per tick after a terrain change | 06 §6, 10 §9; Phase 3 sprint 3.2 (`TUNE`)  |
| `pathMaxSearchArea`, `pathSnapCells`                | A\* for Legends: area a search may settle (m²); how far a blocked end snaps  | 10 §9, 11 §6 (`TUNE`); DEC-243             |
| `capturePoints`, `timeline`                         | one capture point per lane, the middle one the Cathedral; timed events       | game doc, Capture zones; 12                |

`validateGameConfig(config: unknown)` throws a `ConfigValidationError` naming the first offending
field (`path`) and its `rule` (integration contract §2.2), and returns the config typed when every
rule holds; `Simulation` validates in its constructor, so it never starts on a bad config. The rules
live in `config/validateGameConfig.ts`, cross-field rules after the fields they read: whole numbers
where counts are meant, `tickRate` the supported rate, caps within the requirement ceilings,
`maxUnitsPerTeam >= map.numLanes * hordeSizes.light`, the map rules of 06 §2; timeline
entries in tick order, the first `enter-phase` entry at the end of the countdown, no `enter-phase`
into `victory` or `defeat`, and `campsPerSide` need not divide by the corridors
(DEC-14). Time fields are authored in seconds and converted to ticks once at construction, so
systems only ever see ticks. `Match` builds the config from `createDefaultGameConfig()` plus
developer-menu overrides (`map.presetId` picks a `MapPreset`, which shapes the ground and the lanes
but never sets a count, DEC-14); tests build it inline with
`createDefaultGameConfig({ map: { numLanes: 5 } })` and assert the derived counts.

## 11. Content by ID, never embedded

Entities carry a `definitionId`; systems resolve it through the injected `ContentCatalogue`
(`content.legend('warrior')`), which returns a shared immutable definition (Flyweight). State,
snapshots, replays and hashes therefore contain only ids, and a definition can be re-tuned (or
hot-reloaded in development, research §9) without touching a running `GameState`. The client
loads the same catalogue through `loadDefaultContent()` for the loadout screen and for sprites, so
a view never needs anything from the entity beyond its `definitionId`.

## 12. Implementation status

The simulation kernel (sprint 1.1, PR #13) implements §2–§10 as written, with these interim gaps,
each closed by the session or phase named:

- `Simulation` takes one `SimulationOptions` object (`SimulationOptions` in
  `packages/core/src/Simulation.types.ts` lists its fields; CONTRIBUTING §4). Its `EntityFactory`
  uses `createDefaultEntityRegistry()`. `exportReplay()` and `recentContext()` exist (ADR 0025 §4:
  a log of the external commands and replay checkpoints, both outside the hashed state); no
  `dispose()` yet. Since `feat/ability-framework` the options take `abilities` (the ability
  registry), a `RosterSlot` may name its Legend spec (`specId`, ADR 0026 decision 1), and
  `dashReach(from, direction, distance, radius)` answers how far a dash may go, for the client's
  aim overlay (ADR 0026 decisions 4 and 7). `GameState` also carries the match's collision rule
  (`collisions`, the `CollisionQuery` port beside `space` and `paths`: the one `CollisionResolver`
  `CollisionSystem` uses; `null` without map objects).
- `move`, `stop`, `attack-target` and `attack-aim` have their own handlers (`MoveHandler`,
  `StopHandler`, `AttackTargetHandler`, `AttackAimHandler`). `boss-move { actorId, moveId }`
  (`BossMoveHandler`) is an interim command, not in the sketch above: a boss's move until bosses
  cast through `cast-ability` (11's Implementation status). Until then `boss-telegraph` comes from
  `BossMoveHandler` and `boss-move-executed` from `BossMoveSystem`. `jump { actorId, isHeld }`
  (2026-11-27, DEC-390; not in the §3 sketch) has `JumpHandler`, which sets the held jump key
  through `EntityStore.holdJump` (rejected `cannot-jump` for an entity without `Jump`);
  `JumpSystem`, before `MovementSystem`, flies each jump and starts the held ones on the ground; a
  stun (`cannot-move`) ends a jump in the air at once (DEC-420), and no jump starts while one of
  the Legend's casts is in progress or a push moves it (DEC-465, DEC-481, 05 §7). `cast-ability` has
  `CastAbilityHandler`, which checks with the `CastValidator` that `Simulation` injects and queues
  the cast for `AbilitySystem`; a cast that fails `AbilitySystem`'s second check is announced with
  `command-rejected` from there (05 §7, ADR 0026 decision 2). `intent` is routed to
  `UnsupportedCommandHandler` (rejected `not-supported`) until their systems exist; `pick-up`,
  `throw`, `interact` and `dev-set-assert-level` are not in the union yet.
- `dev-set-controller` (2026-11-13, FR-099) has `DevSetControllerHandler`: `controllerId` `player`
  makes a Legend of `playerTeam` the human's (no `ControllerBinding`, no brain; the seat moves,
  DEC-294); a bot's id (`rover`, or `bot-legend` on the lane with the fewest of its team's lane
  bots, past `legendsPerLane` if every lane is full) binds that bot, and `null` binds the bot the
  Legend's team lacks: the Rover if the team has no Rover bot, otherwise a `bot-legend` laner on
  the free lane (`assignLanes` with `occupied`). On the human's Legend, a bot id or `null` leaves
  no human (`humanLegendId` null; DEC-356). The Legend a seat move leaves also becomes the bot its
  team lacks. Both choosers are in `state/missingRoleChooser.ts`, built by `Simulation` from
  content. A refused command changes nothing. Refused `unknown-entity`,
  `not-a-legend`, `not-player-team` (DEC-173), `unknown-controller` or, in a Duel,
  `not-supported`. `MatchRecord.reseatHuman` is the second writer of `humanLegendId`; each seat
  move emits `human-reseated`, which `Scoring` folds into the rows' `controller`. A bot re-bound loses its brain memory.
- `dev-spawn-legend` (2026-11-13) is built as `{ team, definitionId }` (a bot Legend at the
  Stronghold, Rover controller); it is in `Command.types.ts`.
  `dev-remove-legend { entityId }` (2026-11-20, DEC-293) removes a Legend through
  `DevRemoveEntityHandler`, which refuses a Legend in a human seat (`human-legend`).
- `dev-spawn` and `dev-remove-entity` spawn and remove directly and emit `entity-spawned` /
  `entity-removed` themselves until `SpawnSystem` / `DeathSystem` exist (session C).
- `CathedralGemSystem` removes the erupted gem (12 §3) itself and emits `entity-removed`
  (`despawned`) until `DeathSystem` takes removal requests.
- `GameState.snapshot()` builds the snapshot, each entity through `EntitySnapshotter`, until
  `SnapshotSystem` exists; `Snapshot` carries
  `tick`, `match`, `entities`, `hordes` and `teams` (the team counters, since minion plan M1),
  and `EntitySnapshot` its identity (with a Legend's sub-class, `specId`, when its roster slot
  names one: DEC-378 (2); the Legend keeps it, and the replay's roster carries it, so
  `StateHasher` does not hash it), `team`, `transform`
  (`x`, `y`, `radius`, `facing`), `health` (`current`, `max`), `elevation` (a Legend's jump
  `height` above the ground, DEC-390; named for what the view draws, DEC-420), `progression` (a Legend's `level`,
  the `xp` inside that level and its `xpToNext`, `null` at the cap; `snapshot(curves)` takes the
  level curves `ProgressionSystem` uses), `aether` (a Legend's `current` and `max` aether, DEC-230),
  `area` (a zone's polygons), `capture` (a capture point's state and presence), `statuses`
  (each active status's id and time, DEC-283 (5); `snapshot` takes the tick to time them), `aura`
  (a structure's aura `radius` and the outline `box` it is measured beyond, `null` without an
  `Aura`, DEC-315 (4), DEC-323 (3)) and `gem` (the Cathedral gem's holder and glow) groups only.
  `Snapshot.player` (05 §15) is built by `PlayerSnapshotter` from the cast rules
  `snapshot(curves, readiness)` takes (`feat/ability-framework`; the match's `CastValidator`); it
  is `null` without a human Legend.
  `MatchPhase` lives in `config/matchPhases.ts`; the match director is built (12 §13).
- `GameState.world` is a `MatchWorld` (the generated definition, its lane `routes` and the
  `WorldMap` grid, stamped and reopened by `map/MatchGrid`, which the composition root builds, so
  `state/` imports `map/` types only) with no structures index yet (minion plan M2c), and the grid keeps no flow
  fields (`PathingSystem` caches them); `GameState` has `hordes` and `teams` (the spawn counters
  only) since minion plan M1, and `ai`, `space` and `hordeRequests` since M2a (11, 18); `EntityFactory` keeps its
  own id counter until session C switches it to `IdGenerator`. `MatchConfig` has no
  `hordeSpawnIntervalSeconds` or `timeline` yet (they arrive with their systems).
- `Simulation.step()` applies the queued commands itself, before the pipeline (Sprint 1 brief),
  until `CommandApplySystem` heads the default `SystemPipeline` (§1).
- `Replay` has no `versions` yet (they arrive with the content catalogue).
- `map/` still reads its own `MapConfig`, `DEFAULT_MAP_CONFIG`, `MapRandom` and
  `validateMapConfig` until session A swaps to `GameConfig` and `SeededRandom` (06 §10).
- Veil (`feat/vanguard-veil-hamstring`, DEC-266, DEC-327): §2 and §5 state the build; the
  systems that keep a held target that turned untargetable (`EntityStore.isUntargetable`) are in
  [05 §18, "Veil"](05-abilities-weapons-and-loadouts.md#18-implementation-status).

**Implementation status, 2026-11-20 (branch `feat/ranged-attacks`, PR 1; DEC-300).**
`ProjectileSystem` removes each shot with cause `consumed`; projectiles are not pooled (04 §11,
DEC-309), so nothing listens for `entity-removed` on a projectile's behalf. No `projectile-hit`
event exists (05 §10, DEC-314). `StateHasher` hashes a shot's payload fields
(`ProjectilePayload.fields`; an ability shot adds its cast level, 05 §18), its end ticks left and a `Movement` speed limit when one is set (10 §2,
DEC-314); a match with no shot keeps its hash.

**Implementation status, 2026-11-22 (branch `feat/wall-turrets`, PR 4; DEC-335).** `StateHasher`
hashes the Legend hit log (`state/LegendHitLog`, `legendHits`) only while it is not empty, as it
hashes the ally damage (DEC-89). A wall turret's target choice reads that log, so two runs that
differ in it show it at the next hash. The golden replay `abilityCastsSeed11` changed at its
checkpoints 350 to 450, once Legends hit Legends; with the new line left out, every old hash
reproduced.

**Implementation status, 2026-11-23 (branch `feat/shots-over-lava`, DEC-345).** A shot can be
lit: it flew over a shape that lights shots (a lava river) and runs its definition's `litOnHit`
steps where it lands (05 §10). `StateHasher` adds a `lit` field for a shot only while the shot is
lit, so a match with no lit shot hashes as before. `ProjectileSnapshot` carries `isLit` for the
client. The `CollisionQuery` port has two more methods beside `reach` (movers and dashes):
`shotReach` (the sweep of a shot, launch point required, DEC-360) and `lightsShot` (whether a
shot's move touches a shape that lights shots, 10 §7). `state/HitRunner.types.ts` has a second port
beside `HitRunner`: `StepRunner` (`runSteps`, run a list of steps for a landed hit, without the
attacker's statuses' steps), which `abilities/HitEffects` satisfies and `ProjectileSystem` uses for
a lit shot. It is apart from `HitRunner`, so a consumer that runs only an attack's own `onHit`
steps does not depend on it.

**Implementation status, 2026-11-23 (branch `feat/sentinel-kit`, lane B PR 6; the Sentinel
kit).** `GameState` has one more part. `walls` is the `PlacedWalls` port beside `collisions`: the
walls placed during the match (a Shield Wall; [10](10-physics.md) §12). A placed body carries its
caster in the `Summoned` component (DEC-382). `EntitySnapshot` may carry `outline`, a placed
body's outline (a Shield Wall), left out for every other entity. `StateHasher` also hashes a
placed body's caster and the form and heading of a steering status (Fear), each only when
present, so a match without them keeps its hash; the radius it hashes is the scaled one
(Berserk). Details:
[05 §18](05-abilities-weapons-and-loadouts.md#18-implementation-status), "Berserk", "Shield
Wall" and "Rip & Tear and Fear".

## Related

- [01-layered-oop-model.md](01-layered-oop-model.md): why core owns no platform code.
- [02-code-structure.md](02-code-structure.md): where `state/`, `commands/` and `config/` sit.
- [04-entity-architecture.md](04-entity-architecture.md): what an entity in the store looks like.
- [06-map-and-minimap.md](06-map-and-minimap.md): how `MapGenerator` consumes `GameConfig`.
- [08-game-engine.md](08-game-engine.md): `GameLoop`, the accumulator and interpolation.
- [12-game-story-and-match-director.md](12-game-story-and-match-director.md): `MatchPhase` and the timeline.
- [15-diagnostics-and-runtime-testing.md](15-diagnostics-and-runtime-testing.md): invariants, hashes and soak tests.
- Research: [game architecture §1, §8, §9](../research/game-architecture-and-performance-research.md), [persistence A3, C3](../research/persistence-input-diagnostics-research.md).
