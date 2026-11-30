---
title: Game AI
description: How every non-player entity decides what to do (the Controller contract, bot Legends, minions, guards, turrets, bosses, the Rover; minion and guard behaviour: see doc 18) and the determinism and cost rules controllers obey; read before adding, changing or tuning any bot behaviour.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-11-30
tags: [architecture, ai, bots, controllers, core]
paths: ['packages/core/src/ai/**', 'packages/core/src/content/ai/**']
related:
  - docs/architecture/04-entity-architecture.md
  - docs/architecture/10-physics.md
  - docs/architecture/12-game-story-and-match-director.md
  - docs/architecture/15-diagnostics-and-runtime-testing.md
  - docs/architecture/18-minion-system.md
  - docs/research/game-architecture-and-performance-research.md
---

# Game AI

**Purpose.** Read this when you add, change or tune anything that decides on behalf of a
non-player entity: bot Legends, minions, tower guards, turrets, bosses and the enemy Rover. It
defines the `Controller` contract in `packages/core/src/ai/`, how controllers perceive the world,
how they stay deterministic and cheap, how sim mode works, and the recipe for adding a controller
without touching the existing ones. No AI code exists yet; every snippet below is a sketch.

## 1. Where AI sits

- Layer L2 (Domain), folder `packages/core/src/ai/`. Import rule (02 §2, core `AGENTS.md`): `ai/` may
  import only `state/`, `commands/`, `content/` and `teams/` types and `utils/`. Spatial queries and flow fields
  reach a controller through `GameState`; its content values (aggro rules, formations,
  difficulties) come through its constructor, injected by `Simulation` when it fills the
  registry. Never through value imports (DIP); only `content/` types are imported.
- One system, `AiSystem`, runs second in the `SystemPipeline`, right after `CommandApplySystem`.
  It asks each due controller for decisions and enqueues them in the `CommandQueue` for the next
  tick. Controllers never mutate state, never call systems and never compute paths.
- Controllers decide _what_ (attack X, move to Y, cast Z); systems decide _how_ (`PathingSystem`,
  `MovementSystem`, `AbilitySystem`, `CombatSystem`). The human and every bot share one `Command`
  vocabulary (Command pattern), which is why replays, sim mode and the developer menu need no
  special cases [research §7](../research/game-architecture-and-performance-research.md#7-game-ai-for-bots).

```mermaid
flowchart LR
  CQ[CommandQueue] --> CAS[CommandApplySystem]
  CAS --> AI[AiSystem]
  AI -- "decide({ state, entityId, brain, perception })" --> C[Controller]
  C -- "commands for tick + 1, brain after" --> CQ
  AI --> REST[AbilitySystem, MovementSystem, ...]
```

## 2. The Controller contract

```ts
// packages/core/src/ai/Controller.types.ts (sketch)
export type ControllerId =
  'player' | 'bot-legend' | 'minion' | 'guard' | 'turret' | 'boss' | 'rover';

export type DecisionInput = {
  state: GameState;
  entityId: EntityId;
  brain: Brain;
  perception: Perception;
};
export type Decision = { commands: readonly Command[]; memory: AiMemory; rngState: RngState };

export interface Controller {
  /** Kebab-case id used by content definitions and by the ControllerRegistry. */
  readonly id: ControllerId;
  /** Decide for one entity. Reads state only; returns next tick's commands and the brain after. */
  decide(input: DecisionInput): Decision;
}
```

- Controllers are **stateless strategies**: one shared instance per `ControllerId` (Flyweight).
  Everything a controller remembers between decisions lives in `state.ai.brains` as plain data,
  so it is hashed by `StateHasher`, snapshotted and replayed like any other state ("state is the
  single source of truth", rule 10). A controller never writes it: `decide` returns the memory and
  RNG state after the decision and `AiSystem` writes them back, so controllers stay pure.

```ts
// packages/core/src/state/AiState.types.ts (sketch)
export type Brain = {
  readonly controllerId: ControllerId;
  readonly profileId: AiProfileId; // content: aggro rules, cadence, difficulty
  readonly memory: AiMemory; // controller-specific plain data: FSM state, target, timers
  readonly rngState: RngState; // this brain's own seeded stream (see §5)
};
```

- `ControllerRegistry` (Registry pattern) maps `ControllerId` to the instance. `EntityFactory`
  attaches a `Brain` when the definition names a controller (`LegendDefinition.controller`,
  `MobDefinition.controller`, `StructureDefinition.controller` for a turret (DEC-335),
  `BossDefinition.controller`).
- `AiProfileDefinition` in `content/ai/profiles/` carries every number a controller uses (aggro
  rules, cadence, difficulty). Controllers contain no numbers.
- SOLID: `AiSystem` depends only on the `Controller` abstraction (DIP); each controller has one
  reason to change (SRP); a new controller is a class plus a registry line (OCP); any controller
  can stand in for another inside `AiSystem` (LSP).

## 3. Perception: SpatialHash queries only

Controllers never scan `state.entities`. They query `state.space`, the read-only query interface
that `SpatialHash` exposes on the state (see [10-physics](./10-physics.md)), through a thin
`Perception` helper in `ai/perception/`:

```ts
// packages/core/src/ai/perception/Perception.types.ts (sketch)
export type UnitFilter = {
  readonly hostileTo?: Team;
  readonly neutralAttackersOf?: EntityId; // with hostileTo: also a neutral unit attacking this one (DEC-166)
  readonly kinds?: readonly EntityKind[];
  readonly aliveOnly?: boolean;
};

export interface Perception {
  /** Ids sorted ascending, so iteration order never depends on hash layout. */
  unitsWithin(center: Vec2, radius: number, filter: UnitFilter): readonly EntityId[];
  structuresWithin(center: Vec2, radius: number, filter: UnitFilter): readonly EntityId[];
  nearest(center: Vec2, radius: number, filter: UnitFilter): EntityId | null;
}
```

Rules: radii come from the entity's `Vision` component or its profile, never "everything"; a
query touches at most the 9 surrounding cells
[research §4](../research/game-architecture-and-performance-research.md#4-spatial-partitioning-and-collision);
results are id-sorted. A `hostileTo` query keeps only units an enemy may pick
(`EntityStore.isTargetable`: alive, and no status sets `untargetable`), so it leaves out a Veiled
unit and a dead one; the leashed mobs and the bot memory use the same rule, so `ai/` reads no
components for it (DEC-327). Fog of war is **post-MVP**; `Vision` is its extension point.

## 4. Controllers

The build order of every controller below except `PlayerController`, `TurretController` and
`BossController` is the [minion system plan](../plan/minion-system-plan.md) §1.1 (MS-28 of doc 18);
this section stays their design. Bosses are not controlled by the minion system: `BossController`
is built in Phase 3 sprint 3.6.

### 4.1 PlayerController (MVP)

The human's Legend has a brain too. The client's `InputMapper` turns device state into an
`InputIntent` (movement axes, aim point, edge-triggered actions) and enqueues it as one `intent`
command per tick, only when it changes. `CommandApplySystem` stores it in the brain's memory;
`PlayerController.decide` reads it and emits the same gameplay commands a bot would (`move`,
`attack-aim` (DEC-184; a player has no locked target, DEC-319 (6)), `cast-ability` (gadget slots included), `pick-up`, `throw`). Why: one place validates what a
Legend may do (`applyCommand`), the replay log records device-agnostic intents, and sim mode is
a one-line controller swap. The cost is one tick (33 ms at 30 Hz) between intent and effect.
`Recommendation:` accept it for the top-down MVP; if playtests notice it, translate `intent`
inside `CommandApplySystem` for the human only, as a documented special case.

### 4.2 BotLegendController (MVP)

A behaviour tree ticked at about 5 Hz: `AiSystem` evaluates it when
`(tick + entityId) % 6 === 0`, so 20 Legends cost roughly 3–4 tree evaluations per tick
[research §7](../research/game-architecture-and-performance-research.md#7-game-ai-for-bots).
The node library in `ai/bt/` stays small: `Sequence`, `Selector`, `ActiveSelector` (re-checks
higher-priority branches), `Condition`, `Action`, `Cooldown` decorator; nodes return
`'success' | 'failure' | 'running'`. Conditions read state; actions emit commands. The `laner`
tree (root `ActiveSelector`):

1. `Survive`: health below `retreatHealthFraction` → move to the nearest allied tower or the
   Stronghold; use a defensive ability if it scores.
2. `Fight`: a hostile unit inside `engageRadius` → the `UtilityScorer` picks target and action.
   A neutral camp mob counts only while it attacks the bot; bot camp farming comes later
   (DEC-166). An enemy that stands inside a tower is chased in, not waited for at the edge
   (DEC-189).
3. `Defend`: a hostile unit attacks one of the bot's own towers or its gate on its lane → the bot
   fights the enemies within `engageRadius` of that structure's box (`LaneStructureEntry.box`: a
   tower's whole fort), picked as in `Fight`, wherever on the lane it stands (DEC-323 (2)). `Fight` comes first, so a near enemy is fought
   before a far structure is defended. The Stronghold, which has no lane, is not defended by this
   step.
4. `Push`: advance with the lane's horde toward the next enemy structure; attack structures when
   no units are in range. The bot approaches a structure from the side that faces it (DEC-189).
5. `Regroup`: return to the lane corridor.

A bot whose chase of its target is stuck goes round on the A\* waypoint that stuck detection gives
it (18 §5.2, DEC-193). If the grid shut the bot in a small pocket, that waypoint first leads out of
the pocket (DEC-436). A bot's normal `moveTo` search does not do this.

Utility scoring (`ai/utility/`): `Consideration`s (distance, target health fraction, threat,
cooldown ready, aether cost, allies nearby) return 0..1; a `UtilityScorer` combines them with
weights from a `BotDifficultyDefinition`. Weighted-random picks use the brain's RNG stream.
Difficulty is data in `content/ai/difficulties/` (`easy`, `normal`, `hard`, `rover`):
`reactionDelayTicks`, `aimErrorRadius`, `abilityUseChance`, `retreatHealthFraction`,
`utilityWeights`, all `TUNE`. Roles: `laner` (**MVP**); `jungler` and `support` (**post-MVP**)
are additional trees selected by data, not new controllers.

### 4.3 MinionController (MVP)

The minion state machine, lane movement and lane objectives are owned by
[18-minion-system](18-minion-system.md) §6. This section keeps the aggro content it reads.

Aggro rules are content (`AggroRuleDefinition` in `content/ai/aggro/`), seeded from published MOBA
rules as `TUNE` starting points
[research §7](../research/game-architecture-and-performance-research.md#7-game-ai-for-bots):
acquisition radius 500 units in both League and Dota (our world units differ, so scale to the
map); League's priority list (1) enemy Legends attacking an allied Legend, (2) enemy minions
attacking an allied Legend, (3) enemy minions attacking an allied minion, (4) enemy turrets
attacking an allied minion, (5) closest enemy minion, (6) closest enemy Legend; Dota's aggro
cooldown 3 s (90 ticks). Dota's 2.3 s aggro duration is not used: the owner's leash rule,
"distance, then time" (18 §6.1, DEC-144), replaces it. "Call for help": an enemy Legend that
attacks (a basic attack or an ability, DEC-322 (2), DEC-344 (2)) an allied Legend inside the radius becomes priority 1, and an enemy that attacks a
horde-mate is in reach out to `callForHelpRadius` (DEC-144). A unit "attacks" another while that
is its locked target, and while that body was hit by its last attack (both count, not one or the
other), for one attack interval, or the slowed cooldown when that is longer, so at least through
the tick its next attack may land (DEC-322 (2), DEC-333 (1)): a player aims and has no lock, so
its hits are what the AI sees
(`EntityStore.victimsOf`, `isAttacking`). Only a mob that is not already fighting answers a call
for help or turns to a better-ranked enemy: a busy mob finishes its own fight (DEC-326 (2),
18 §6.1). The cooldown, after a leash break, leaves alone only the enemy that escaped (DEC-144 F).

Each aggro profile names the one controller that reads it (`controller`), and a controller
accepts only its own profiles. The shared fields are `AggroRuleDefinition`; a horde minion's
profile (`HordeAggroRuleDefinition`) adds `leashRadius` and `callForHelpRadius`, and a guard's,
camp mob's or guard-post boss's (`GuardAggroRuleDefinition`) adds nothing, since its leash and its
mates come from its post's guard plan (18 §7; DEC-168 B2). Durations are seconds in content (the
`Authored…` forms of these types) and are turned into ticks once, at load, with the match's tick
rate by `loadAggroRules`, which `Simulation` calls before it builds the controllers (03 §8), so the
controllers read only ticks; `ghostFirstWaveTicks` is the exception, already in ticks.

```ts
// packages/core/src/content/ai/aggro/lane-minion.ts (sketch)
export const laneMinionAggro = {
  controller: 'minion', // only MinionController reads it
  acquisitionRadius: 500, // TUNE: League/Dota reference; world units to be scaled
  priority: [
    'legend-attacking-ally-legend',
    'minion-attacking-ally-legend',
    'minion-attacking-ally-minion',
    'turret-attacking-ally-minion',
    'closest-minion',
    'closest-legend',
    'lane-objective', // the horde's next standing structure (18 §6.2)
  ],
  reevaluateEveryTicks: 15, // TUNE
  leashRadius: 805, // TUNE: 700 × 1.15, DEC-193: +15 % for lane minions (laneMinion.ts `LEASH`)
  leashGraceSeconds: 3, // TUNE: owner DEC-144, 3 s of chase outside the leash before it breaks
  aggroCooldownSeconds: 3, // TUNE: Dota 3 s
  callForHelpRadius: 805, // TUNE: owner DEC-144; the leash
  ghostFirstWaveTicks: 0, // 0 = off; League ghosts the first wave for 18–28 s
} satisfies AuthoredHordeAggroRule;
```

Ghosted first wave (**MVP-if-time**, `Recommendation:`): while `ghostFirstWaveTicks` runs after
the countdown, minions ignore Legends as targets, so the three opening hordes meet mid-lane before
a Legend can bait them. Minion strength scaling with distance from home and the "enraged" buff
after a structure falls (game doc) are `CombatSystem`/`StatusEffectSystem` content, not AI.

### 4.4 GuardController (MVP)

Owned by [18-minion-system](18-minion-system.md) §7.

### 4.5 TurretController (MVP; manual control MVP-if-time)

Memory `{ targetId }` (DEC-335): the loaded ammo is the turret's `TurretState` (07 §5), and its
`Combat` cooldown is the one shot clock. `occupantId` joins with manual control. Rules from the
game doc and League's turret behaviour
[research §7](../research/game-architecture-and-performance-research.md#7-game-ai-for-bots):

- First-in-range stickiness: keep the target until it dies or leaves range; on re-acquire use the
  profile's priority list.
- Defend-ally override: an enemy Legend that damages an allied Legend within `defendAllyRange`
  (`TUNE`, League uses 1400) becomes the target immediately.
- Predictive aim: `aimPoint = targetPos + targetVel * (distance / projectileSpeed)`, one
  refinement iteration, vectors only (no `atan2`).
- Ammo choice: `heavy` when the target kind is listed in `preferredAgainst` (Sentinel, HeavyMob),
  else `default`; 1 bolt per 10 s heavy, 1 per 5 s default (`TUNE`, game doc). Ammo is content:
  each ammo is a `RangedAttack` plus `preferredAgainst` in the turret ammo table
  (`content/structures/`, DEC-335), so "ammo specifics can change" is a data edit, and a bolt
  flies and lands through the same path as any shot.
- Manual control (**MVP-if-time**): when an Warrior Legend occupies the turret (`occupantId`), the
  controller yields; the occupant's `PlayerController` emits `fire-turret` and `switch-ammo`.

### 4.6 BossController (MiniBoss MVP, GreaterBoss MVP, corner-camp bosses post-MVP)

One controller serves `MiniBoss` and `GreaterBoss` ("Eternal", rename pending); the differences
are `BossDefinition` data (Type Object). Multi-move FSM `roam → telegraph → execute → recover`;
moves are `BossMoveDefinition[]` (`telegraphTicks`, `cooldownTicks`, `range`, `effectId` → an
`AbilityEffect` strategy) chosen by utility (distance, targets inside the area, cooldown ready)
with a seeded weighted pick. "Never stands still" (game doc): `roam` picks a new point inside the
zone every cadence. Zone-restricted: the brain's `zoneId` binds it to a `CapturePoint` area and
it leashes back like a guard. Targets anyone: the filter is `team !== 'neutral'` with a bias
toward the highest recent damage dealer. `CaptureSystem`, not AI, blocks capture while a bound
boss lives.

### 4.7 RoverController (MVP, enemy Rover)

The hard bot (game doc: "reacts to structure health and mirrors or targets the player"; ideas in
[mechanics-ideas](../reference/suggestions/mechanics-ideas.md)). It composes the
`BotLegendController` node library with a Rover root and extra considerations:
`StructurePressure` (allied structure health per lane → defend the weakest lane),
`HumanProximity` and `HumanVulnerability` (the human's id is `state.match.humanLegendId`; hunt
when the advantage score clears a threshold, otherwise mirror the human's lane), `LaneAdvantage`
(push where the enemy is thinnest). Difficulty preset `rover`: lowest reaction delay, zero aim
error, highest weights; cadence every 3rd tick. `Recommendation:` the allied Rover runs
`BotLegendController` with role `rover` (defend the weakest lane) rather than the mirroring tree.

## 5. Determinism

- Every brain owns an RNG stream: `rngState` is seeded from `hash(matchSeed, entityId)`
  (splitmix32 seeding an sfc32 stream in `utils/SeededRandom`, behind the `Rng` port) and advanced
  only by that brain, so adding a bot never shifts another bot's rolls. The stream state is part
  of `GameState` and therefore of the state hash.
- No wall clock, no `Date`, no timers: every delay is a tick count (`reactionDelayTicks`).
- Decisions become next-tick commands through `CommandQueue`; nothing is applied mid-decision.
- `AiSystem` iterates brains in ascending `EntityId`; perception results are id-sorted;
  comparators break ties by id; steering and aim use vectors, never angles, because
  transcendental `Math` functions are engine-dependent
  [research §1](../research/game-architecture-and-performance-research.md#1-fixed-timestep-interpolation-and-determinism).
- Two runs with the same seed and command log produce the same bot commands; a test asserts it
  (§8).

## 6. Cost control

| Controller   | Cadence (ticks) | Why                                                                     |
| ------------ | --------------- | ----------------------------------------------------------------------- |
| `player`     | 1               | Latency                                                                 |
| `bot-legend` | 6 (5 Hz)        | Behaviour-tree literature: "every other frame or at 5 Hz" [research §7] |
| `rover`      | 3               | One per team; the hard bot may think faster                             |
| `minion`     | 5               | Targets re-evaluated between windups; movement is per-tick in systems   |
| `guard`      | 10              | Mostly idle                                                             |
| `turret`     | 2               | Predictive aim wants fresh velocity                                     |
| `boss`       | 3               | Few instances                                                           |

All cadences are `TUNE` values in `content/ai/cadence.ts` (`Recommendation:` starting points).
Staggering: a brain is due when `(tick + entityId) % cadence === 0`, which spreads the mobs and
20 Legends across ticks instead of bunching them. Budget: `AiSystem` takes `maxDecisionsPerTick`
(`TUNE`; `Recommendation:` 96, since 288 mobs / 5 plus Legends and turrets is about 70) and stops
when it is spent; the round-robin cursor lives in `state.ai.cursor`, so deferral is deterministic
and the skipped brains go first next tick. At the unit cap (`GameConfig.limits.maxUnitsPerTeam`
per team, DEC-137, plus the camp mobs) more brains are in play than that estimate, so a deferred
brain can wait up to `floor((brains − 1) / maxDecisionsPerTick)` ticks. The owner kept the budget;
the guard leash tolerance covers the wait instead (DEC-181, 18 §7). A decision is atomic and
cheap: radius-bounded queries, no allocation in hot paths, scratch vectors reused. A bot's A\* is
the exception: bots steer by `move` commands, so A\* is a `PathQuery` (`state.paths`) its leaves
call when the straight line is blocked. Its cost is inside the decision budget, and
`GameConfig.map.pathMaxSearchArea` (DEC-243) caps each search. The brain caches the last search's
destination and waypoint as plain memory and reuses the waypoint, without a new search, while the
bot heads to the same place (within its `arrivalDistance`), the straight line to that place is
still blocked, the waypoint is not yet reached and is still on the way (nearer than the
destination), and the bot still sees it in a straight line (`PathQuery.isLineClear`). A clear line
to the destination caches nothing, so a moving destination is followed live; arriving, or a search
that finds no way, clears the cache. The cache also holds the version of the map it was searched
on (`PathQuery.version`, which changes whenever the grid is stamped or cleared: `WorldMap.version`,
06 §6), and a cache from an older version is searched again: a way that opens, or closes, while
the bot walks a cached leg is found at its next decision (owner, DEC-379 and DEC-392, which
replace DEC-373). `StuckSystem` is a second A\* consumer, outside the decision budget:
`STUCK_DETECTION.maxPlansPerTick` caps its plans a tick, and `pathMaxSearchArea` caps each plan.
Its detour waypoints follow the same map-version rule as the bot's cache: one planned on an older
version is planned again at once (`ChaseWatch.isWayStale`, owner, DEC-392).
Requests over the cap wait (`ChaseWatch.isPlanDue`), served in store order; the upgrade path is a
round-robin cursor. Other heavy work (flow
fields) belongs to `PathingSystem`, which time-slices its rebuilds
[research §3](../research/game-architecture-and-performance-research.md#3-pathfinding-and-movement-for-lane-minions-and-large-unit-counts).

## 7. Sim mode (MVP)

The human is the roster's one `human` slot (a `RosterSlot` with `pilot: 'human'`,
`Simulation.types.ts`; DEC-173), on `MatchConfig.playerTeam` (`config/GameConfig.types.ts`); the
client gives it its team's Rover role (DISC-51). `state.match.humanLegendId: EntityId | null` is the
Legend `Simulation` spawns for that slot when the match is built, from the same roster and by the
same role rule as the bots (18 §8) but with no controller, so it needs the map. A human slot that
names no Legend definition leaves `humanLegendId` `null` and logs an error; the match plays on.
With no human slot, `humanLegendId` is `null` and every Legend gets `bot-legend` (or `rover`) and
nobody reads input: the match plays itself. This is a first-class feature, not a
debug hack. Soak tests ([15-diagnostics](./15-diagnostics-and-runtime-testing.md)) run sim mode
headless in Node for thousands of ticks; balancing runs many seeds and compares `MatchResult`s;
the developer menu's "remove/add user-controlled Legend" (requirements: "sim game") is a
`dev-set-controller` command `{ entityId, controllerId }` applied by `CommandApplySystem`, so the
switch is recorded in the replay like everything else. `controllerId` is `player` (the human
plays the Legend), a bot's id (that bot plays it; for a lane bot the game picks the lane) or
`null` (the bot its team lacks, 18 §8); a Legend the human leaves for another Legend also becomes
the bot its team lacks (DEC-356).

## 8. Testability

- Unit tests per controller with fake state: `ai/testing/buildTestState()` builds a minimal
  `GameState` with a handful of entities and a stub `Perception`; tests assert the returned
  decision, e.g. `expect(minion.decide(input).commands).toEqual([{ type: 'attack-target', actorId, targetId }])`.
- FSM transition tests are table-driven (`from`, event, expected `to`); BT tests cover each node
  class and the tree with stub conditions; considerations are pure functions of numbers.
- Scenario tests in `ai/scenarios/*.test.ts` drive a real `Simulation` in sim mode: "a minion
  within acquisition radius of an enemy Legend attacks within N ticks", "a guard returns after
  leaving its perimeter", "a turret switches to a Legend that hits an ally".
- Determinism test: the same seed twice yields identical command logs and `StateHasher`
  checkpoints.
- Tests read `TUNE` numbers from content too; no duplicated constants.

## 9. Extension recipe: a new controller

1. Add `packages/core/src/ai/<Name>Controller.ts` implementing `Controller`, with
   `<Name>Controller.types.ts` for its `AiMemory` shape.
2. Add the content: an `AiProfileDefinition` in `content/ai/profiles/<name>.ts` and the definition
   field that names it (`controller: '<kebab-id>'`).
3. Add one line to `ControllerRegistry`.
4. Add `<Name>Controller.test.ts` and, if match behaviour changes, a scenario test.

Nothing else changes. A new aggro rule is content only; a new BT node is `ai/bt/<Node>.ts` plus
a test; a new consideration is `ai/utility/<Name>Consideration.ts` plus a weight in the
difficulty data. Reserved extension points (**post-MVP**): `canTargetAir` in aggro data for the
Flying class, the `Vision` component for fog of war, `jungler`/`support` trees, mounts as a
`MovementStrategy`. GOAP and HTN are not planned: a small fixed action vocabulary suits FSM, BT
and utility better
[research §7](../research/game-architecture-and-performance-research.md#7-game-ai-for-bots).

## 10. Implementation status

`dev-set-controller` (2026-11-13, FR-099) is applied by `DevSetControllerHandler` from the queue, not
by a `CommandApplySystem`; it moves the `ControllerBinding` and drops the brain (03, status). The
human's controller id is `player` (§2); taking control while a human exists swaps the seat (DEC-294).
A Legend the human leaves takes the bot the developer picks (the Rover, or a laner on the lane
the game picks), or with no pick the role its team lacks (the Rover, else a laner on the free lane;
DEC-356). Both choosers are in `state/missingRoleChooser.ts`, injected by `Simulation`, and
`AiSystem` gives the Legend a fresh brain.

Minion plan pull request M2a builds §1–§3, §5 and §6 with these differences, each closed by the
work named:

- §4.6 `BossController` is built for the Greater Boss only (below). Until the `MiniBoss` class
  lands the capture point mini-boss runs on `GuardController`; the interim is recorded in
  [18's implementation status note](18-minion-system.md#minion-system).

- `BossController` (§4.6) drives the Greater Boss only (sprint 3.6, owner 2026-11-15); no
  `MiniBoss` exists on this line yet, and every other mob keeps its controller. Its profile is a
  `BossProfileDefinition` (`content/ai/bosses/greaterBoss.ts`: entrance, roam cadence, arrival,
  zone margin, moves), its memory the FSM (`entrance`, then `roam → telegraph → execute → recover
→ roam`, one state per decision), timers, roam point and a ready tick per move. Its zone is its
  Cathedral capture zone guard post's circle (home edge plus leash, the 25 m centre zone); the boss still
  spawns through the guard plan (07's Implementation status), but `PathingSystem` steers only
  `GuardController`'s guards, so the boss steers itself with `move`. Differences from §4.6, each
  closed by the work named: the six moves (balancing.md: two sweeps, slam, beam, charge, roar)
  rotate in profile order, one after another (2026-11-20, so every move comes up), and the next
  move waits, the boss chasing, until a target is in its range and it is off cooldown; the
  rotation's place is the brain's `next` memory (the utility pick and the seeded weighted pick
  are not built); the target is
  the nearest non-neutral unit inside the zone, with no damage-dealer bias (no window or weight in
  the docs; `INBOX.md`); a move is not cast through `cast-ability` and an `AbilityEffect`
  (abilities are Phase 4) but through the interim `boss-move { actorId, moveId }` command:
  `BossMoveHandler` accepts it only from a boss and only for a move of its own profile, records a
  `BossMoveCast` landing the move's telegraph later and emits `boss-telegraph`, and
  `BossMoveSystem` lands it on that tick exactly (`boss-move-executed`), so the telegraph's lead
  time does not depend on the AI cadence. Moves and the profile are authored in seconds and turned
  into ticks with `TickRate` where they are read, not as §4.6's `telegraphTicks`/`cooldownTicks`.
  A move's `effect` is §4.6's `effectId`: `BossMoveSystem` hands the move to the strategy
  registered under it (`systems/defaultBossMoveEffects.ts`, `BossMoveEffect`), not to a doc 05
  `AbilityEffect` yet. `area` (the slam) hits every unit within `radius`, with no knockback or
  knockup; `cone` (the sweep, 2026-11-20) hits every unit within `radius` and
  `halfAngleDegrees` of the boss's facing and pushes each `knockback` metres away (10's
  Implementation status); `charge` (2026-11-20) dashes the boss `length` metres along its facing
  (a push on itself, cut short at its zone's edge) and hits every unit on that path, within
  `width / 2` of its line (`unitsAlong`); `line` (the beam, 2026-11-20) hits every unit on a line
  `length` long and `width` wide from the boss, which does not move, and walls do not stop it.
  The second sweep is the sweep with a wider cone. `roar` lands with no effect (only
  `boss-move-executed`): balancing.md gives the GreaterBoss's roar none. The facing is the boss's own at landing: it last walked toward its
  target and stands still through the telegraph. The entrance roar is
  `boss-entrance` from `SpawnSystem` on its spawn pass and an `entranceSeconds` pause with no
  gameplay effect: balancing.md gives the GreaterBoss's roar none. The pause counts from the
  boss's first decision, at most one cadence after the spawn tick. Its numbers are `TUNE`
  (`INBOX.md`, the BossController item).
- `AiSystem` lives in `ai/` and fits the `System` contract by shape; `Simulation` puts it first in
  the pipeline, because `systems/` may not import `ai/` (where it lives is the owner's open
  PROTO-01 question). It is second, after `CommandApplySystem` (§1), once that system heads the
  pipeline; until then, `Simulation.step()` applies the queued commands before it (03,
  implementation status).
- `EntityFactory` cannot reach the state, so a unit whose definition names a `controller` gets a
  `ControllerBinding` component at spawn, and `AiSystem` creates its brain the first tick it sees
  it.
- The stagger hashes the string id (`(tick + fnv1a(id)) % cadence`); a budget-deferred queue in
  `state.ai` replaces the round-robin cursor, with the same order (deferred first, then id order).
- The registry holds `MinionController` (M2b), `GuardController` (M2c), `BotLegendController`
  (M3), `RoverController` (M8) and `TurretController` (`feat/wall-turrets`); the other controllers
  are absent until their phases, so it is a partial map.
- `TurretController` (§4.5, `feat/wall-turrets`, 2026-11-22) drives a wall turret in auto mode. A
  `Turret` structure whose definition names a controller gets a `ControllerBinding` from
  `Structure`, as a unit does. Its brain keeps only the target (`TurretMemory`), so `StateHasher`
  hashes it. The loaded ammo is the turret's `TurretState` and the aim point is on its `Combat`
  (07 §13); the controller reads them through `TurretAmmoRule.ammoOf` and
  `EntityStore.attackAimOf`. There is no `occupantId` and no `nextShotTick`: manual control is not
  built, and `Combat`'s cooldown is the one shot clock. Its content is a turret profile
  (`content/ai/turret.ts`, `wall-turret`) and the ammo table (`content/structures/turretAmmo.ts`),
  loaded by `loadTurrets` and injected by `Simulation`. The controller ranks its candidates
  (`rankTurretTargets`). The profile's `overrides` come first: an enemy Legend that damaged an
  allied Legend within the defend-ally window becomes the target at once, also over a held target
  (DEC-341, HC-Q94 A). The hits come from
  `GameState.legendHits` (`LegendHitLog`), which keeps a hit after its victim dies, so the turret
  still sees the Legend that killed its ally; the assist record (`ScoringState.recentHits`) forgets
  them at the death. balancing.md's window ("a Legend that damaged an allied Legend in the last
  3 s") replaces `defendAllyRange`: no number for that range exists, and only the hurter must be in
  turret range, since the ally it hit is near it by its weapon's reach. Then the target is kept
  while it lives and stays in range. Then the profile's `priority` list applies (heavy units, then
  the nearest enemy). The turret takes the first candidate in that order that its shot can reach
  (`LineOfFireQuery`, the match's one `LineOfFire`, the bots' rule of the DEC-317 addendum). It
  picks the ammo for each candidate first and tests the line with that ammo's attack (DEC-335), so
  the test uses the shot the turret will fire. It
  tests the line only until one is clear, and a held target whose line closes is dropped as one
  that leaves range. A wall turret's line starts inside its pylon and wall, which do not block it
  (DEC-334). Range runs from the
  turret's edge to a target's centre, so a target is also in the attack reach `Combat` will use.
  Neutral units count as enemies, so the controller filters teams itself (no `Perception` filter
  for that). Ammo is the first of the profile's ammo whose `preferredAgainst` fits the target's
  kind. Predictive aim is `ai/predictiveAim.ts` (one refinement, vectors only). It reads a
  structure's place and a target's velocity through `EntityStore.placeOf` and `velocityOf`. Each
  decision with a target sends `switch-ammo` when the chosen ammo is not the loaded one, then
  `attack-aim` at the predicted point, so the aim stays fresh (wall turrets part 2, 2026-11-22).
  With no target and an aim still set, it sends `attack-aim { aim: null }` once. The bolts are arc
  shots (DEC-341 (4), 05 §10): the shot lands at its aim point, so `predictiveAim` adds the ticks
  between the decision and the shot's first move (`ai/TurretController.constants.ts`) to the
  flight time, and a line of fire is always clear for an arc shot (`LineOfFire`).
  The lane towers use this controller too (DEC-302, DEC-342; 07 §13). Their profile is
  `lane-tower` (`content/ai/turret.ts`, `LANE_TOWER`): the defend-ally override and window of the
  wall turret, then the nearest enemy, and one ammo, `tower-orb`. The controller measures range
  from the footprint's edge, so the profile's `range` is `LANE_TOWER_REACH_FROM_CENTRE` (the reach
  from the tower's centre, DEC-366) less the footprint radius, which comes from the map
  feature definitions. The profile and the ammo numbers are the owner's answers (DEC-366).
- `BotLegendController` (M3) plays the `laner` tree of §4.2 with the nodes it needs
  (`ai/bt/`: `Sequence`, `ActiveSelector`, `Condition`, `Action`; `Selector` and `Cooldown` join
  with their first use) and a `UtilityScorer` (`ai/utility/`) over two considerations, closeness
  and weakness, picking the best score with an id tie-break (no weighted-random pick yet). A
  `BotDifficultyDefinition` (`content/ai/difficulties/`) holds only the knobs the tree reads;
  `reactionDelayTicks`, `aimErrorRadius` and `abilityUseChance` join with aiming and abilities.
  A bot gets its controller from its spawn (`Placement.controller`), with its lane in the brain's
  starting memory, rather than from its Legend definition.
- `RoverController` (M8) plays §4.7 on the laner's leaves (`ai/BotLeaves`): `Survive`, `Hunt`
  (the human within `huntRadius` while the Rover leads on health by `huntAdvantage`), `Fight`,
  then `Lane`: one utility pick over the lanes between `StructurePressure` (the lane's
  `laneScores` score, counted from the team's calmest lane) and `HumanProximity` (1 on the
  human's lane), weighted by `ROVER_TACTICS.laneWeights`; on the human's lane it mirrors the
  human, on another it defends with that lane's lead horde, and a full tie goes to the lane
  nearest the middle. Until the match state names the human (12 §4), the human is the enemy
  Legend no controller drives, sensed through `Perception` within the `senseRadius` of
  `content/ai/rover.ts`. No `LaneAdvantage` push yet. Its numbers are `TUNE` (`INBOX.md`).
- Bots cast at their enemy when `abilityUseChance` comes up on the brain's own RNG stream, at
  most every `castIntervalTicks` (DEC-205, `feat/ability-framework`): `ai/pickReadySlot.ts` picks
  one of the Legend's filled slots that the `SlotReadiness` port accepts now
  (`state/SlotReadiness.types.ts`, implemented by the match's one `abilities/CastValidator` and
  injected by `Simulation`; ADR 0026 decision 2), with the turn's seeded RNG, and casts nothing
  when no slot is ready. §4.2's utility pick of a defensive ability is not built: situational
  casting is a follow-up PR (DEC-205; `INBOX.md` HC-S12). A bot never casts an ability authored
  `canBotCast: false` (`SlotReadiness.canBotCast`): the Zealot's Weapon Swap, so bot Zealots keep
  the talons (`feat/zealot-weapon-swap`, PR 9; `INBOX.md` HC-Q83).
- A\* for Legends (M8, §6) is `map/AStarPathfinder` behind the `PathQuery` port (`state.paths`).
  One `WorldMap` serves it and the lane flow fields. The path cache (§6) is `BotMemory`'s
  `pathGoal*`, `pathStep*` and `pathVersion` fields, kept by `BotMovement.moveTo`;
  `PathQuery.isLineClear` and `PathQuery.version` are port members rather than reads of
  `state.world.grid` so the leaves' tests stub one object.
- The bot leaves also read the nav grid directly (`state.world.grid`). A bot sent to a point on
  blocked ground (a tower's centre) stops at the edge of that ground on its side
  (`BotMovement.moveTo`, the leaves' navigation in `ai/BotMovement.ts`). To fight an enemy on
  blocked ground, or to push a structure, it goes by A\* to that edge and then straight in
  (`closeIn`), so the collision system stops it at the real walls (DEC-189). While stuck
  detection has a detour waypoint for it, a fighting or pushing bot heads there
  (`EntityStore.detourWaypointOf`, DEC-193). A bot that already stands still sends no new halt
  (`isHalted` in its memory).
- A bot with a ranged attack holds, in `fight` and in `siege`, only when it is in reach and its
  shot would reach the target before something stops it: a wall (`GameState.collisions`) or a
  body that stops a shot by the shot's own rule (`AreaHitQuery.stopsShot`, so a body that takes
  no damage blocks too; `state/LineOfFire`, DEC-317 addendum). Else it drops its lock and keeps
  closing in for a clear shot. `CombatSystem` itself fires without a line-of-fire check, for every
  unit (DEC-317 addendum): the bot's own rule keeps it from shooting into a wall. `Simulation` builds the one `LineOfFire` from the projectile
  definitions and injects it (`BotLegendControllerContent.lineOfFire`, the `LineOfFireQuery` port,
  required), because `ai/` may not import content values.
- A brain's `profileId` names the controller's own content directly: an aggro profile
  (`content/ai/aggro/`) for `MinionController` and `GuardController`, each accepting only a profile
  whose `controller` names it, and a `BotDifficultyDefinition`
  (`content/ai/difficulties/`) for `BotLegendController`. The `AiProfileDefinition` of §2, which
  would group aggro, cadence and difficulty under one id, arrives when a controller needs more
  than one of them. `AiSystem.assertRegistered` checks each definition's profile at construction.
- A definition that names an unregistered controller stops `Simulation` at construction (shipped
  content) or the first tick `AiSystem` sees the entity (injected content).
- `Perception` has `unitsWithin` and `nearest`; `structuresWithin` waits for a controller that
  needs it (M2c reads lane objectives from `state.laneStructures`).
- Veil (DEC-266, DEC-327): §3 states the targeting rule; how each AI controller drops a target
  that turned untargetable is in
  [05 §18, "Veil"](05-abilities-weapons-and-loadouts.md#18-implementation-status).
- **2026-11-12 (corner camp boss).** §4.6 places corner-camp bosses post-MVP; DEC-236 approves
  corner camps for Phase 3 instead. Until `BossController` (Phase 3 sprint 3.6), the corner boss
  (`corner-boss`) is a guard of the `corner-camp` guard plan held by `GuardController` (§4.4),
  with no moves or roaming; doc 07's implementation status lists the rest it lacks.

**Implementation status, 2026-11-23 (branch `refactor/query-injection`, DEC-344 (3)).**
`ai/BotLaneLeaves` holds the lane leaves (`findHorde`, `findLanePoint`). The laner tree and the
Rover both use them. The bots' content bag also carries `reach`, the match's one `ReachQuery`,
next to `lineOfFire`.

## Related

- [03-game-model](./03-game-model.md)
- [04-entity-architecture](./04-entity-architecture.md)
- [10-physics](./10-physics.md)
- [12-game-story-and-match-director](./12-game-story-and-match-director.md)
- [15-diagnostics-and-runtime-testing](./15-diagnostics-and-runtime-testing.md)
- [17-extension-recipes](./17-extension-recipes.md)
- [Entities and units (reference)](../reference/game-design/02-entities-and-units.md)
- [Structures and defences (reference)](../reference/game-design/03-structures-and-defenses.md)
- [Objectives, capture points and bosses (reference)](../reference/game-design/04-objectives-capture-points-and-bosses.md)
- [Mechanics ideas (suggestions)](../reference/suggestions/mechanics-ideas.md)
- [Research: game AI for bots](../research/game-architecture-and-performance-research.md#7-game-ai-for-bots)
- [Plan: phase 3, minions, hordes and AI](../plan/phase-3-minions-hordes-and-ai.md)
