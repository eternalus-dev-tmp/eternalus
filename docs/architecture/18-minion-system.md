---
title: Minion system
description: The owning design for lane hordes, tower guards, camp mobs, checkpoint defenders and the lanes of bot Legends - spawning from the schedule, the lane assessment that picks the worst lane, the Horde composite and its formation, lane following, minion and leashed-guard behaviour and disengaging; its plan also schedules the Rover and bot-Legend controllers of doc 11 (bosses stay outside it). Read this before working on mobs, hordes, guards, camps, spawning or bots.
audience: [humans, agents]
status: draft
owner: SamarjitBhogal
last-reviewed: 2026-12-07
tags: [architecture, minions, hordes, guards, camps, spawning, ai, core]
paths:
  [
    'packages/core/src/ai/MinionController*',
    'packages/core/src/ai/GuardController*',
    'packages/core/src/ai/decideLeashed*',
    'packages/core/src/systems/{GuardRoster,EachGuardRespawn,GroupGuardRespawn,StuckSystem,clearGuardPost,spawnPlanProblems,ringTurns}*',
    'packages/core/src/state/guardLeashArea*',
    'packages/core/src/components/ChaseWatch*',
    'packages/core/src/content/ai/stuckDetection*',
    'packages/core/src/content/structures/guardLeash*',
    'packages/core/src/state/Horde*',
    'packages/core/src/state/LaneAssessment*',
    'packages/core/src/state/LaneRoutes*',
    'packages/core/src/state/assignLanes*',
    'packages/core/src/state/formationSlot*',
    'packages/core/src/systems/HordeSystem*',
    'packages/core/src/systems/SpawnSystem*',
    'packages/core/src/systems/PathingSystem*',
    'packages/core/src/systems/EnragedSystem*',
    'packages/core/src/systems/{MinionLevelSystem,veterancyOf}*',
    'packages/core/src/combat/MinionStrengthStep*',
    'packages/core/src/entities/strategies/LaneFollowMovementStrategy*',
    'packages/core/src/content/mobs/**',
    'packages/core/src/content/ai/hordeSteering*',
    'packages/core/src/content/ai/laneAssessmentWeights*',
    'packages/core/src/content/structures/spawnWaves*',
  ]
related:
  - docs/plan/minion-system-plan.md
  - docs/architecture/03-game-model.md
  - docs/architecture/04-entity-architecture.md
  - docs/architecture/07-structures-obstacles-and-destructibles.md
  - docs/architecture/10-physics.md
  - docs/architecture/11-game-ai.md
  - docs/architecture/12-game-story-and-match-director.md
  - docs/architecture/13-game-interface.md
  - docs/architecture/15-diagnostics-and-runtime-testing.md
  - docs/reference/game-design/02-entities-and-units.md
---

# Minion system

**Purpose.** Read this before you touch mobs, hordes, tower guards, spawning or the lanes bot
Legends play. It owns how a horde comes to exist, marches up its lane in formation, fights and
dies; how guards hold their towers; and how match setup gives bot Legends their lanes. The build
order is the [minion system plan](../plan/minion-system-plan.md). Doc [11](11-game-ai.md) still
owns the `Controller` contract, perception, determinism, cost control and the bot Legend behaviour
tree; this doc builds on them and never restates them.

**Entity legend.** The entity types this system implements, with their `EntityKind` and family
from doc [04 §1](04-entity-architecture.md#1-the-family-tree):

| Entity type        | `EntityKind`                            | Family   | What this system does with it                                                                                                                                                         | Controller               |
| ------------------ | --------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Light lane minion  | `light-mob`                             | `Mob`    | Spawned in hordes by the Stronghold (opening hordes) and SpawnerTowers; marches, fights, dies                                                                                         | `MinionController`       |
| Medium lane minion | `medium-mob`                            | `Mob`    | Spawned in hordes by BuffTowers                                                                                                                                                       | `MinionController`       |
| Heavy lane minion  | `heavy-mob`                             | `Mob`    | Spawned in hordes by the Stronghold down the worst lane                                                                                                                               | `MinionController`       |
| Tower guard        | a `Mob` kind with a guard definition    | `Mob`    | Light guards at SpawnerTowers, medium at BuffTowers, ranged and melee at the Stronghold; spawned and respawned by the structure's `GuardPlan`; hold its perimeter; belong to no horde | `GuardController`        |
| Camp mob           | a `Mob` kind with a camp definition     | `Mob`    | Forest camps (corner: MVP-if-time) spawn their group when the match countdown ends (DEC-167, 07 §6); held by `GuardController` with the camp as home (§7.1); in no horde              | `GuardController`        |
| Zone defender      | a `Mob` kind from a checkpoint table    | `Mob`    | Spawned when a capture point crosses a checkpoint (07 §7); held by `GuardController` with the capture point as home (§7.1); in no horde                                               | `GuardController`        |
| Bot Legend (laner) | every playable class (`LEGEND_CLASSES`) | `Legend` | Gets a lane at match setup (§8); the doc 11 laner tree plays it                                                                                                                       | `BotLegendController`    |
| Horde              | none (not an entity)                    | —        | The composite that groups lane minions: members, leader, formation, lane progress                                                                                                     | `HordeSystem` (a system) |

**Scheduled here, designed elsewhere (MS-28).** The Rover (11 §4.7; it takes no lane, §8), the
bot Legends' behaviour tree and ability use (11 §4.2) and A\* for Legends (10 §9) are built by the
[minion system plan](../plan/minion-system-plan.md) (M3, M8), but this doc does not restate their
design.

**Not handled here: bosses (MS-28).** The minion system never controls a boss. `MiniBoss`,
`GreaterBoss` and their `BossController` (11 §4.6) are built in Phase 3 sprint 3.6, and their
spawns come from the `MatchDirector` timeline and the `Cathedral` spawner (docs 07 and 12).

**Not handled here.** Turrets and `TurretController` (built with the `Turret`, 07 §5, Phase 2
sprint 2.3), projectiles, zones and capture logic, and the human player's Legend. Structures
(`stronghold`, `spawner-tower`, `buff-tower`, `gate`) are only consumed: they host spawners and
guards and are the lane objectives (§6.2), but doc 07 implements them. The minion modifiers **zone
level-up** (MVP, a `CaptureSystem` reward, 07 §7) and **Ascend** (MVP-if-time, a Legend-kill
reward) belong to their reward systems, not to this doc.

**Implementation status (2026-11-12).** Minion plan phase M1 (marching) is built: the three lane
minions (`content/mobs/`), the `ranks` formation, `HordeStore`, `LaneRoutes` and the team spawn
counters on `GameState`, `assessLanes`, `HordeSystem`, `SpatialHash`, `LaneFollowMovementStrategy`
with `PathingSystem`, and `SpawnSystem` with the DISC-10 waves and the one-step fulfilment;
`Simulation` takes the map as an option. The PROTO-01 escort, its `AiSystem` and its `Brain` are
deleted (DEC-35). Pull request M2a adds brains, the `Controller` contract and `AiSystem`,
`state.space` with `Perception`, `HordeMembershipConsistentInvariant` and developer-menu horde
spawns (§3.5). Phase M4's lane flow fields are built as well (`map/LaneFlowFields`, the
Stronghold-to-gate ground included), and `LaneFollowMovementStrategy` follows them where the line to
its target is blocked (§5.2). Pull request M2b adds `MinionController` (§6.1) with the `lane-minion`
aggro content and the shared ranking helper `ai/aggroRank`, minion attacks from `balancing.md`,
`stop` clearing the attack target (MS-26), the chase in `PathingSystem` (§5.2) and the anchor
holding while the leader engages (§4). Pull request M3 adds the bot laners (§8):
`SimulationOptions.roster` (the bot Legends, spawned when the match is built at their own end of
their lane, in ranks), `assignLanes` for MS-20 (bots in roster order, up to `legendsPerLane`), a
spawn's own controller and starting memory (`Placement.controller`, holding the lane) and
`BotLegendController` playing doc 11 §4.2's laner tree. The Rover waits for its controller (M8; doc
11 §10).
Pull request M5a adds the MVP minion modifiers (MS-16): `MinionStrengthStep` in the damage steps
(strength by distance, floored at base stats per DISC-24, its base-stat point moving toward the
enemy for each lane tower the enemy has lost there; lane progress is the path cost on the lane's
flow field, gate to gate as the polyline measured it (DEC-280), read only through the injected
`LaneProgressOf` port; the lane polyline is a second implementation of the port
(`LaneRoutes.progress`), and `DefaultSystemPipeline.laneProgressOf` composes "field, else
polyline" for points off the corridor, DEC-384) and `EnragedSystem`, its own system right after
`SpawnSystem` (one `enraged` stack per lost SpawnerTower or BuffTower on the lane; the losses are
kept per team and lane in `TeamState.towersLostByLane`, which the strength step reads too). The
damage pipeline (`combat/DamagePipeline`) is built. Pull request `feat/minion-structures` adds the
Stronghold, tower and gate entities with breakability and `structure-destroyed` (07, Implementation
status). Pull request M2c adds the lane objectives (`state/LaneStructures`, indexed from the
structure entities once they spawn, in the same lane order as §6.2), the anchor holding at the next
standing objective, gate holding, spawning from the structure entities, `assessLanes`' structure
terms, and the guards: `content/structures/guardPlans.ts`, one post per guard in `state.guards`
laid out and refilled by `SpawnSystem`, `GuardController` sharing `ai/LeashBehaviour` with
`MinionController`, `LeashedChaseMovementStrategy` and `GuardWithinLeashInvariant`. Interim: a
horde gathered at its objective acquires it from every rank, and attacking the objective ignores
the leash (in `INBOX.md` for sign-off); the Stronghold, standing off the lane, is gathered at from
the lane's end. The guard's leash measured from its structure's edge is signed off (DEC-163, §7).
Pull request M5b adds minion XP (`VeterancySystem`, `content/mobs/minionVeterancy.ts`, the
`veteran` and `rallied` statuses) and the ghosted first wave (`AggroRuleDefinition.ghostFirstWaveTicks`,
shipped at 0, so off); Tower Guardians wait for ranged attacks and the owner's numbers
(`INBOX.md`). Owner rules for minion XP: each veteran level adds to damage, it does not compound
(DEC-164); tower guards level up and get the rally aura like horde minions, and a kill of a lane
minion, a tower guard or a camp mob counts toward the killer's level; camp mobs never level and
get no aura (DEC-165, changed by DEC-260: forest-camp mobs level, and by DEC-402: the corner boss
levels). Pull request M6 adds the
forest camps: a `Camp`
structure per camp feature, the camp groups in `content/structures/guardPlans.ts` (a `group` plan
activated when the countdown ends), camp mobs held by `GuardController`, and `camp-cleared`
emitted by `SpawnSystem`'s `GuardRoster`; `GuardWithinLeashInvariant` covers camp mobs, since it
checks every post. Pull request M6b adds the checkpoint defenders: `CHECKPOINT_DEFENDERS` in
`content/structures/guardPlans.ts` (checkpoint 1 and 2; checkpoint 3's massive mob is
MVP-if-time), on the light, medium and heavy assist mobs (DEC-260), laid out by
`GuardRoster.defend` on `checkpoint-reached`; a lost point's living defenders stay (DEC-261).
Pull request M6c makes a guard a leveller when its plan's `canLevel` says so (tower guards,
DEC-165; forest-camp mobs and checkpoint defenders, DEC-260; the capture point boss group,
DEC-350; not the corner boss, which levels since DEC-402), adds the defender limit per capture
point and the cancelling of a
lost owner's waiting defenders (DEC-350), and announces `checkpoint-cleared` for its XP (07 §7).
Pull request M10 adds the zone level-up (07 §7, DEC-258): `ZoneLevelUpSystem` and
`minion-levels-granted`, applied with kill levels (`minion-level-earned`) by `MinionLevelSystem`
(DEC-353), after `DeathSystem`, so the aura (`VeterancySystem`) reads a new level from its next
cadence on, at most `aura.everyTicks` later; `Veterancy` keeps the levels kills earned
apart from the levels a zone granted. The minion-stack follow-ups (`fix/minion-stack-followups`) add the shared leash decision
`ai/decideLeashed.ts` (DEC-168 B1), the guard respawn rules `systems/EachGuardRespawn.ts` and
`GroupGuardRespawn.ts` (B4), the ally-damage listener `state/AllyDamageTally.ts` (B6), and
`StuckSystem` with its `ChaseWatch` component (§5.2, DEC-193). A unit that chases a lane tower,
the Stronghold or a gate aims at its `Footprint` (07 §13), so minions that target a tower now
reach its fort wall and hit it (DEC-185), and reach to a gate is measured to its polygon (DEC-217
(17)). A standing tower's court is court ground in the nav grid (06 §6): routable, so a lane's flow
field runs through it from the fort's west doorway to its east one and hordes march through the
court round the keep (DEC-315, amending DEC-185 (A)), and an A\* route to a unit inside a court
goes in by a doorway. A marching horde member in a court follows its field; any other mob in a
court that does not chase a target inside the same fort leaves by the nearest doorway (DEC-217
(15), 10 §9). At the default world a tower's radius, and so its guard ring and where a horde
gathers before it, follows its fort's side (`LANE_TOWER_FOOTPRINT_RADIUS`, DEC-315; a larger
world stretches the fort, not the radius). A fallen
tower's court opens; every wall except the one that took the killing hit stands until it is
destroyed (DEC-217 (12), 07 §13). Pull request A1 (`feat/zone-guard-homes`) lets a zone be a
guard home (§7.1) and adds the `never` respawn (`systems/NeverGuardRespawn.ts`, a third respawn
rule) and an activation `delaySeconds` after the countdown. Pull request A2
(`feat/capture-point-boss`) gives each outer capture point its mini-boss as a zone guard plan,
and `feat/capture-point-boss-guards` adds its support mobs to that plan.
Interim, against "the minion system never controls a boss" above: until Phase 3 sprint 3.6 builds
`MiniBoss` and `BossController` (11 §4.6, 04), the boss is a `heavy-mob` (`capture-point-boss`)
held by `GuardController`, with one melee hit and no moves, roaming or damage-dealer bias, and its
kill gives no team buff (`INBOX.md`, capture point mini-boss interims (c) and (d); (c) awaits
Sam's sign-off). Its kill XP is team-wide, at most 2 levels each (DEC-237), and its zone cannot be
captured while it lives (07 §7 status); it takes only its share of a lane minion's hit (`BossMinionDamageStep`,
05 §9; shares in `content/mobs/minionModifiers.ts`). The pull requests and interim stand-ins are in the
[minion system plan](../plan/minion-system-plan.md) §2–§3.

**Implementation status (2026-11-12, corner camp boss).** DEC-236 approves corner camps for
Phase 3 and lets the corner boss run on `GuardController` as an interim stand-in, against MS-28's
"never controls a boss": `corner-boss` (`content/mobs/`) is a `heavy-mob` posted by the
`corner-camp` guard plan. It moves to the `Boss` family with `BossController` in Phase 3 sprint 3.6
([phase 3 plan](../plan/phase-3-minions-hordes-and-ai.md)); doc 07's implementation status lists
what it lacks until then.

## 1. Decisions

Made in the minion design sessions of 2026-10-14 and 2026-10-15 and in the owner's PR #33 review
of 2026-10-16. MS-5, MS-6, MS-14, MS-17, MS-18, MS-21 and MS-22 were withdrawn in that review
(formation replaced the loose flock; the goal seam and redirection moved to the post-MVP backlog;
the build split moved to the plan). MS-29 to MS-35 come from the owner's review of PR #38
(2026-10-29 to 2026-10-30); MS-34, the chase limit, is recorded with its build in M2c.

| #     | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Where      |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| MS-1  | All minion, horde and bot behaviour is scripted and deterministic in core. No model or network in the loop.                                                                                                                                                                                                                                                                                                                                                                                                                           | all        |
| MS-2  | This doc owns hordes, minion and guard behaviour and the spawn flow; doc 04 §7 and doc 11 §4.3–4.4 point here.                                                                                                                                                                                                                                                                                                                                                                                                                        | all        |
| MS-3  | Superseded by MS-28. Was: lane hordes, tower guards and bot lanes only; camps, bosses, turrets and checkpoint spawns stay in docs 07, 11 and 12.                                                                                                                                                                                                                                                                                                                                                                                      | legend     |
| MS-4  | A horde marches as a group and fights as individuals; survivors re-form and march on.                                                                                                                                                                                                                                                                                                                                                                                                                                                 | §4, §5, §6 |
| MS-7  | Lane following targets the lane's flow field (10 §9).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | §5         |
| MS-8  | Spawning follows the full DISC-10 schedule.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | §3         |
| MS-9  | The worst lane is one `LaneAssessment` over the game doc's terms, shared by every consumer. **Open**: the owner signs off the terms, weights and tie-break (§10). (amended 2026-10-30 by DEC-89: terms and weights settled; tie-break still open)                                                                                                                                                                                                                                                                                     | §3.3       |
| MS-10 | A spawn that only partly fits under the unit cap spawns the members that fit and counts the rest as suppressed.                                                                                                                                                                                                                                                                                                                                                                                                                       | §3.4       |
| MS-11 | Target priority is doc 11's League-style aggro list, as content.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | §6         |
| MS-12 | Hordes attack structures in lane order; a horde holds at a gate that is not breakable yet.                                                                                                                                                                                                                                                                                                                                                                                                                                            | §6.2       |
| MS-13 | Guards follow the doc 11 baseline; the owner's Tower Guardians refinement is guard content plus a second idle rule.                                                                                                                                                                                                                                                                                                                                                                                                                   | §7         |
| MS-15 | No team commander, goal seam or lane redirection in the MVP; all are [post-MVP backlog](../plan/backlog-post-mvp.md) items.                                                                                                                                                                                                                                                                                                                                                                                                           | backlog    |
| MS-16 | Minion modifiers keep their own status: strength by distance (MVP-full, DISC-24) and enraged (MVP) ship with the MVP; minion XP and the ghosted first wave are MVP-if-time.                                                                                                                                                                                                                                                                                                                                                           | plan       |
| MS-19 | Steering follows 10 §9: separation from all neighbours, and obstacle and wall avoidance always outrank keeping a formation slot.                                                                                                                                                                                                                                                                                                                                                                                                      | §5.2       |
| MS-20 | Match setup fills each lane with bot Legends up to `GameConfig.match.legendsPerLane`, counting the human's Legend in its lane; the Rover takes no lane.                                                                                                                                                                                                                                                                                                                                                                               | §8         |
| MS-23 | **Owner, DEC-43.** A horde marches in formation; members break formation to fight and to steer around obstacles, and re-form afterwards. Shape and spacing are content.                                                                                                                                                                                                                                                                                                                                                               | §5.1       |
| MS-24 | **Owner, DEC-44.** A horde advances up its lane toward the enemy from where it spawns; it turns aside only to attack an enemy that is right there.                                                                                                                                                                                                                                                                                                                                                                                    | §3.2, §4   |
| MS-25 | **Owner, DEC-45, DEC-46.** Every lane minion spawns as part of a horde, developer-menu spawns included; no mob exists without its horde record.                                                                                                                                                                                                                                                                                                                                                                                       | §3.2, §3.5 |
| MS-26 | A mob disengages with `stop`, which clears both heading and attack target (03 §3).                                                                                                                                                                                                                                                                                                                                                                                                                                                    | §6.1       |
| MS-27 | Controllers own target selection: minions and guards rank candidates in `ai/`, not through a `TargetingStrategy`.                                                                                                                                                                                                                                                                                                                                                                                                                     | §6.1       |
| MS-28 | **Owner, 2026-10-27 (amends DEC-47).** The minion plan schedules every AI-driven enemy except bosses; camp mobs and zone defenders are leashed guards (§7.1).                                                                                                                                                                                                                                                                                                                                                                         | §7.1, plan |
| MS-29 | **Owner, #38-A.** Horde membership lives only in `state.hordes`: a mob carries no `hordeId`, and the invariant checks the store's records.                                                                                                                                                                                                                                                                                                                                                                                            | §4         |
| MS-30 | **Owner, DEC-84, DEC-87, DEC-127.** One opening horde per lane spawns at the lane's base at load-in; every scheduled wave is timed from the countdown's end.                                                                                                                                                                                                                                                                                                                                                                          | §3.1, §3.2 |
| MS-31 | **Owner, Call 4 B.** A horde spawns at its structure's centre; the lane field leads every reachable blocked corridor cell out the shortest way (10 §9).                                                                                                                                                                                                                                                                                                                                                                               | §3.2, §5.2 |
| MS-32 | **Owner, Call 2 (DEC-128).** Conversion swaps a mob's brain: a converted mob leaves its horde, joins none, and fights on its own.                                                                                                                                                                                                                                                                                                                                                                                                     | §4, §6.1   |
| MS-33 | **Owner, Call 5.** The formation anchor holds while any member fights, not only the leader, so the horde fights as one.                                                                                                                                                                                                                                                                                                                                                                                                               | §4         |
| MS-34 | **Owner, DEC-135.** The aggro duration ends only a chase of a Legend; minions and guards keep any other unit target until it dies or the leash breaks. Superseded by MS-36.                                                                                                                                                                                                                                                                                                                                                           | §6.1, §7   |
| MS-35 | **Owner, 2026-10-30.** A mob that would slide along a wall faces the slide direction and walks that way; a march never stalls at a wall.                                                                                                                                                                                                                                                                                                                                                                                              | §5.2       |
| MS-36 | **Owner, DEC-144.** Distance, then time: a mob fights a target inside its leash with no time limit, a Legend too, and drops it only after chasing it outside the leash for `leashGraceSeconds`; it takes any enemy in reach first, and an enemy attacking a horde-mate within `callForHelpRadius` is in reach. After a leash break it leaves alone only the enemy that escaped, for `aggroCooldownSeconds`. Guards have no grace and no rest, never take or keep a target outside their circle, and defend each other anywhere in it. | §6.1, §7   |

## 2. Where it sits

All of it is layer L2 (`packages/core`). Folders follow
[02](02-code-structure.md): controllers in `ai/`, systems in `systems/`, the horde record and the
lane assessment in `state/`, the movement strategy in `entities/strategies/`, numbers in
`content/` and `config/`, `SpatialHash` in `physics/`.

```mermaid
flowchart LR
  TL[Spawner data] --> SS[SpawnSystem]
  LA[LaneAssessment in state/] --> SS
  SS -- "fulfil: members + Horde record, entity-spawned, horde-spawned" --> ST[(state.hordes)]
  EV[GameEvents] -- "entity-removed / team-changed" --> HS[HordeSystem]
  HS --> ST
  ST --> MC[MinionController]
  MC -- "attack-target / stop, next tick" --> CQ[CommandQueue]
  ST --> PS[PathingSystem: LaneFollow MovementStrategy]
```

- **State is the truth.** Hordes are plain data in `GameState` (`state.hordes`, 03 §2), hashed by
  `StateHasher` and carried in snapshots (rule 10). Systems talk through `GameEvents` (rule 12),
  using the event names of [03](03-game-model.md)'s catalogue.
- **Controllers decide what, systems decide how** (11 §1). `MinionController` picks targets and
  states; `PathingSystem` (10 §9) calls each mob's `MovementStrategy` for next tick's velocity.
- **Every change of intent is a `Command`** (03 §3), so replays, sim mode and the developer menu
  need no special cases.
- **Ids and lanes.** Wherever this doc says "lowest id" or "id order", it means string order of
  `EntityId`, the total order of 03 §2 (never numeric). A lane is always named by `MapLane.id`, as
  in the horde events' payload; `MapLane.index` is used only to order lanes.

## 3. Spawning

### 3.1 Sources and schedule

`Spawner` is a component on the spawning structure; its data shape is doc
[07 §6](07-structures-obstacles-and-destructibles.md#6-spawners). The schedule is the owner's
DISC-10 as amended by DEC-87 and DEC-127 (decisions log): SpawnerTower light hordes, BuffTower
medium hordes, Stronghold heavy hordes down the worst lane. The opening hordes are the `countdown`
row of doc
[12 §2](12-game-story-and-match-director.md#2-matchphase-and-the-state-pattern): one per lane
(`map.numLanes`) at load-in, and every scheduled wave is timed from the countdown's end (MS-30).
Horde sizes per weight class are `GameConfig.match.hordeSizes` (FR-037) and cadences are spawner
data (`SpawnWave.everyTicks`, DISC-10); the owner may move either (§10). This doc names where the
numbers live and never copies them.

### 3.2 `SpawnSystem` and the spawn pipeline

Each tick, in `Spawner` id order: when `tick >= nextWaveTick`, `SpawnSystem` picks the lane (the
spawner's own lane, or §3.3 for the Stronghold's heavy horde), checks the cap (§3.4), queues one
**horde request** `{ hordeId, team, laneId, weightClass, origin, members }` and advances
`nextWaveTick`. A suppressed batch is never queued, so the schedule does not drift.

The request is fulfilled at the end of the tick (deferred spawns, 07 §6) in **one step**: the
members are created through `EntityFactory`, the `Horde` record (§4) is inserted into
`state.hordes`, and only then are `entity-spawned` (per member) and
`horde-spawned { hordeId, lane, team, memberIds }` emitted. No listener creates the record, so no
mob ever exists without its horde (MS-25).

**Pipeline positions.** `CommandApplySystem` → `AiSystem` → `HordeSystem` → `StatusEffectSystem`
→ `MovementSystem` → `CollisionSystem` (10 §9, DEC-121 (c)) → `SpaceSystem` → `StuckSystem`
(§5.2, DEC-193) → `PathingSystem` → … → `SpawnSystem` (schedule and fulfilment) →
`EnragedSystem` (MS-16) → `OutOfCombatHealingSystem` (DEC-188) → `RespawnSystem` (FR-051,
DEC-295: in every match, after the Duel round, so a fallen Duel Legend is never queued) →
`DeathSystem` →
`CaptureSystem` (07 §7) → `CathedralGemSystem` (07 §1) → `ZoneLevelUpSystem` (07 §7, DEC-258) → `MinionLevelSystem` (every minion level change, DEC-353) → `MatchDirectorSystem` (12 §1) → `InvariantSystem` → `SnapshotSystem`.
A horde spawned on tick N has its members and record when the invariants and the snapshot of tick
N run, and its first decisions in tick N+1.

**Where a horde starts.** An opening horde spawns at its lane's base (MS-30). Every other horde
spawns at the origin, the spawning structure's centre, inside its footprint, and the lane field
leads its members out (MS-31, 10 §9). The horde's `progress` (§4) starts at the point of its
lane nearest the origin, so a horde spawned at a tower partway along the lane advances from there
toward the enemy and never walks back to its own gate (MS-24). For a Stronghold horde the nearest
lane point is the lane's start at the team's gate, so its members first walk from inside the wall
ring out through the gate to their slots. The lane's flow-field corridor (10 §9) therefore
includes the ground between the Stronghold and its gates.

**Guards** use the same system: `GuardPlan` (07 §6) spawns and respawns guards (§7).

### 3.3 The worst lane (MS-9)

The owner's DEC-89 (2026-10-30) defines it as the "most-struggling lane (wherever the towers have
taken the most damage, or enemy is pushed up the most, or is where most allies have died or been
harmed)", where allies are both Legends and minions. Its three signals replace the game doc's terms
("lowest structure damage, lost the most structures, pushed furthest back"; reference 04 §"Outer
camps") that this section used from 2026-10-15. This is one query,
`assessLanes(state, team, weights)` in `state/LaneAssessment.ts`, a pure function over `GameState`;
lane lengths and the per-lane structure lists come from `state.world` (03 §2),
and the weights are a parameter, so it imports only `state/` and content types (which `state/`
may import); a caller in `match/` types its weights by `assessLanes`' parameter. It lives there so both of its consumers can reach it: `SpawnSystem`
(`systems/`, the Stronghold's scheduled heavy horde, DISC-10) and the corner-camp boss reward wave
(`match/`, doc 12 §7), whose allowed imports are listed in 02 §2; a `match/` caller receives its
weights from the composition root (`Simulation`), never by importing `content/`.

Every term runs from 0 (best) to 1 (worst) and is computed per lane from the team's point of view:

```ts
// packages/core/src/state/LaneAssessment.ts (sketch)
score(lane) =
  weights.structureDamageTaken * structureDamageTaken(lane) + // 1 - own lane structures' remaining effective health / their starting total
  weights.pushedBack * pushedBack(lane) + //                     how far past the midpoint the deepest enemy horde is, / half the lane length
  weights.alliesHurt * alliesHurt(lane); //                      this lane's share of the damage the team's Legends and mobs took
```

- **structureDamageTaken** captures "the towers have taken the most damage": the team's own towers
  and wall gate on that lane. It reads their `Health` (with shield bars) against their starting
  total in `state.laneStructures`; a destroyed one counts as 0 remaining, and a lane with none
  scores 0. A ratio, so lanes that started with different structures compare fairly.
- **pushedBack** captures "enemy is pushed up the most", the front line now:
  `max(0, deepest enemy horde progress − L/2) / (L/2)` for lane length `L`, from the enemy hordes
  on that lane in `state.hordes`. It is 0 while every enemy horde is on its own half. It reads
  horde positions, not unit counts, so weight classes count the same. Enemy Legends are left out:
  they roam between lanes.
- **alliesHurt** captures "most allies have died or been harmed": the lane's share of all the
  damage the team's Legends and mobs took, so the lane shares sum to 1 (0 on every lane while the
  team took none). `GameState` keeps the tally in `state.allyDamage`, fed from `damage-applied`
  by its own listener, `state/AllyDamageTally.ts` (DEC-168 B6): each hit goes to the lane nearest
  the victim (`LaneRoutes.nearestLane`). Only a hit from the enemy team counts: not one with no
  attacker, from a forest camp or from the team itself (the owner accepted these rules as built,
  DEC-161). A death
  counts through the damage that caused it; there is no separate death term. The **window** is
  each team's own: it starts at match start, and `SpawnSystem` clears the team's tally right after
  it picks the lane of that team's Stronghold heavy horde.
- **Choice** (`Recommendation:`, part of §10 item 1; DEC-89 does not cover it). The highest score
  wins; ties go to the lane nearest the middle (`floor(numLanes / 2)` by `MapLane.index`), then to
  the lower index. At match start every lane ties (each term is 0), so the first heavy horde goes
  down the middle lane with no extra config value.
- **Weights** are content (`TUNE`, DEC-89: equal to start), passed in by the caller.
- **numLanes 3 and 5.** Every term is per lane and normalised, so the lane count only changes how
  many lanes are scored; the middle tie-break uses the actual count.
- **Cost.** Evaluated only on the tick a consumer needs it (a heavy horde every DISC-10 interval, a
  boss reward). It walks each lane's structure list (§6.2), `state.hordes` and the team's ally
  tally once: O(lane structures + hordes + lanes), no unit scan and no spatial query. The tally
  costs one nearest-lane lookup per counted hit.

**Worked example** (equal weights, scores for Light; with `numLanes` 5 the same states on lanes
`L1`–`L3` choose the same lanes shifted by one, and an all-tie picks `L2`). `numLanes` 3, lanes `L0`–`L2`:

| State                                                                                                              | `L0`                        | `L1`                      | `L2`                     | Chosen                                               |
| ------------------------------------------------------------------------------------------------------------------ | --------------------------- | ------------------------- | ------------------------ | ---------------------------------------------------- |
| Match start                                                                                                        | (0 + 0 + 0) / 3 = 0         | 0                         | 0                        | `L1` (tie, middle)                                   |
| Dark took half the health of Light's `L0` towers; a Dark horde is 80 % down `L2`                                   | (0.5 + 0 + 0) / 3 = 0.17    | 0                         | (0 + 0.6 + 0) / 3 = 0.2  | `L2`                                                 |
| As above, and since its last heavy horde Light's Legends and mobs took 3/4 of their damage on `L0` and 1/4 on `L1` | (0.5 + 0 + 0.75) / 3 = 0.42 | (0 + 0 + 0.25) / 3 = 0.08 | (0 + 0.6 + 0) / 3 = 0.2  | `L0`                                                 |
| Dark hordes 75 % down both `L0` and `L2`                                                                           | (0 + 0.5 + 0) / 3 = 0.17    | 0                         | (0 + 0.5 + 0) / 3 = 0.17 | `L0` (tie, equally far from the middle, lower index) |

### 3.4 Unit cap (MS-10)

Before each batch `SpawnSystem` checks `GameConfig.limits.maxUnitsPerTeam`. If only part of the
batch fits, it spawns that many; if none fits, no horde is created. `spawn-suppressed` is a
**counter, not an event**: `TeamState` (03 §2) keeps `unitsRequested` and `unitsSuppressed` per
team, both hashed, which `TeamUnitCapInvariant` (15), the developer menu (13 §4) and the
suppressed-share metric read. A tower guard's refill (§7) counts too: each that succeeds is one
unit requested (DEC-169), and one the cap blocks is one requested and one suppressed, counted once
on the tick its post comes due, not again on each tick it waits (S56-F1). The counts are of
attempts (DEC-219 (b)): a refill blocked when due and filled later is two requested and one
suppressed.

The cap counts every Unit of the team except its Sovereign (DEC-435): the Sovereign takes no
place under the cap and spawns before any other unit, when `Simulation` builds the match, not
through `SpawnSystem`. Every cap check uses the one count in `entities/unitCap.ts`.

### 3.5 Developer-menu spawns

`dev-spawn-mobs { team, definitionId, count, origin }` (13 §4) goes through the same horde
request and fulfilment, so its mobs are one horde too. The lane comes from the origin: a structure
id → that structure's lane; `{ lane, t }` → that lane; the cursor → the lane whose path is nearest
the point (ties by `MapLane.index`). `progress` starts at the lane point nearest the origin, as in
§3.2. The cap clips it like any batch.

## 4. The `Horde` composite

A horde is **not** an entity (04 §7, FR-037); it is a record in `state.hordes`, which is the only
record of membership: mobs carry no `hordeId`, `state.hordes.hordeOf(id)` finds a mob's horde, and
the store refuses to file a mob under two hordes, so there is no back-pointer to drift
(`HordeMembershipConsistentInvariant`, 15, checks the records):

```ts
// packages/core/src/state/Horde.types.ts (sketch)
export type HordeId = string;
export type Horde = {
  readonly id: HordeId;
  readonly team: Team;
  readonly weightClass: 'light' | 'medium' | 'heavy'; // the hordeSizes keys
  readonly lane: string; // MapLane.id
  readonly formationId: string; // content, §5.1
  readonly memberIds: readonly EntityId[]; // string order
  readonly leaderId: EntityId;
  readonly progress: number; // world units along the lane path, measured from the horde's own gate
};
```

`HordeSystem` (SRP: membership, leader and lane progress; it never creates records, §3.2):

- **Membership.** On `entity-removed` (death, `dev-removed` or any other cause) and on
  `team-changed` (a revived or converted mob leaves its old horde) it removes the member on its next pass (03 §4), so a member removed late in tick N leaves
  the record at the start of tick N+1; `HordeMembershipConsistentInvariant` accepts members in
  `entities.removedThisTick`. `AiSystem` runs before that pass, so a controller may see a
  removed id for one tick and treats it as absent. If the leader left, the lowest surviving id becomes leader. At zero members it removes the record and
  emits `horde-dissolved`.
- **Progress.** `progress` is the horde's **formation anchor**, the lane point the formation is
  laid out around (§5.1). While no member has an attack target (`Combat.targetId` empty), `HordeSystem` advances it by the march
  speed (the slowest member's `maxSpeed`, times a `TUNE` content factor), but never past the hold
  distance in front of the horde's next standing objective (§6.2), so the horde gathers there.
  While any member has one, the anchor holds, so the horde fights as one (MS-33). It also holds while
  the countdown freezes every unit (`state.match.isIdleHeld`, 12 §2, DEC-88), so the formation
  leaves together when the countdown ends. At the lane's end the horde stays
  until it dies or the enemy Stronghold falls.

## 5. Movement

### 5.1 Formation (MS-23)

A formation is content by id (`content/mobs/formations/`, `TUNE`), named by the horde. The
default, `ranks`, is a block: the leader at the front centre, the other members in ranks of
`ranksWidth` abreast behind it, `slotSpacing` apart.

- **Slots are derived, never stored.** A member's slot comes from its index in `memberIds` (the
  leader excluded): rank `floor(i / ranksWidth) + 1`, file `i % ranksWidth − (ranksWidth − 1) / 2`, so
  the block is centred on the lane. The offset is `−forward × rank × slotSpacing + right × file × slotSpacing`, where `forward` is
  the lane's direction at `progress` and `right` its perpendicular, as vectors (ADR 0012). When a
  member dies the ranks close up on the next tick, with no bookkeeping. The slot function lives in
  `state/formationSlot.ts`, the one folder that `systems/` (`PathingSystem`) and `ai/`
  (`MinionController`, which checks arrival at the slot) may both import.
- **Another shape** (wedge, column) is a new formation entry and its slot function, not a change to
  `HordeSystem` or the strategy.

### 5.2 Lane following and steering

`LaneFollowMovementStrategy` is a `MovementStrategy` (04 §4), chosen by the mob definition and
called by `PathingSystem` (10 §9). `PathingSystem` reads the mob's `Combat.targetId`, which only
`attack-target` sets and `stop` clears, and hands the strategy the target and an arrival radius
(the attack reach), so the strategy never reads components:

| Mob state (§6.1) | `Combat.targetId` | Steering target                                                                  |
| ---------------- | ----------------- | -------------------------------------------------------------------------------- |
| marching         | none              | its formation slot around the anchor, with arrival; after a fight, the walk back |
| engaging         | set               | the target, with arrival at attack reach; formation is broken                    |

- `PathingSystem` combines the strategy's target with the rest of 10 §9 by priority: **obstacle
  and wall avoidance**, then **separation from all neighbours** (through `SpatialHash`,
  [10 §5](10-physics.md#5-broad-phase-spatialhash), id-ordered), then the strategy's target, then
  the lane flow field when the straight line to the slot is blocked (MS-19); a march the field
  cannot route there holds. Separation alone never stalls a mob that is still pulled toward its
  target: when the push cancels the pull (a unit ahead that does not give way), the mob steps a
  quarter turn to the same side of its pull every time, so two mobs that meet head-on pass; a mob with no pull
  settles. A crowd pressed into a gap may shuffle; 10 §9's `AvoidanceStrategy` is the upgrade if
  playtests show it. An engaging mob on walkable ground never follows the lane field,
  which leads to the lane's end rather than to its target: where the line to its target is
  blocked it holds, keeping obstacle avoidance first. The final heading, separation
  included, is checked the same way, so no push steers a mob onto unwalkable ground: a heading
  that would turns along the wall, and the mob faces the slide direction and walks that way,
  never sideways; a march never stalls at a wall, and a chase that cannot turn holds (MS-35). A
  held chase does not hold for ever: `StuckSystem`, just before `PathingSystem`, finds a chaser
  that has come no closer to its target for a while and gives it the next A\* waypoint round,
  which `PathingSystem` steers it to (DEC-193, DEC-217 (14); the numbers, with the cap on A\*
  plans a tick, are `STUCK_DETECTION` in `content/ai/stuckDetection.ts`). A detour planned
  before the map changed (a wall opened or closed since: `PathQuery.version`, 06 §6) is planned
  again at once (owner, DEC-392). A chase of a target
  with an outline (a map object, or a structure with a `Footprint`: a lane tower's fort, the
  Stronghold's palace, a gate, 07 §13) aims at the nearest point of its outline, the point attack
  reach is measured to (`EntityStore.aimPointOf`); a mob that stands inside the outline is in reach
  already, so it holds there, as every chase stops at reach (DEC-234); it faces the building's
  centre (DEC-220 (1)). A unit with a body shape (a big boss) reaches from its drawn body, so its
  chase holds once the target is in that reach (DEC-421). The blocked
  ground under the target (a fort's cells, under the structure or under a unit inside its court,
  or a map object's cells)
  never holds or turns a chase: the mob closes in until collision stops it at a wall, in reach
  (DEC-185). A
  mob standing on unwalkable ground, such as a horde member spawned inside its structure's
  footprint (§3.2), follows the lane field out, chasing or not (MS-31, DEC-126). A mob blocked
  by terrain leaves its slot and returns to it once clear, because keeping the slot is never the
  top priority.
- Vectors only, no angles (ADR 0012). All distances and factors are content (`TUNE`). The
  strategy never queries the whole entity list; steering cost per mob is one bounded neighbour
  query.

## 6. Minion behaviour

### 6.1 `MinionController`

A state machine per mob, `marching ⇄ engaging`, with memory
`{ fsm, targetId, breakAtTick, cooldownUntilTick, escapedId, leashX, leashY }` in its brain
(11 §2; `leashX, leashY` is the leash anchor). It runs at the minion cadence of 11 §6. Target
selection lives here (MS-27): the ranking is a pure helper in `ai/` that `GuardController` shares;
it is not a `TargetingStrategy`.

The rule is "distance, then time" (MS-36): a mob fights its target for as long as the target stays
inside its leash, and drops it only after chasing it outside the leash for a grace time.
It never walks on past an enemy in reach, except, for a short cooldown, the enemy that just
escaped its leash (DEC-144 F).

- **marching:** no command; the movement strategy keeps the mob in its slot, or walks it back
  there after a fight. There is no separate returning state (DEC-155).
- **acquire** (at cadence, in every state): candidates from `Perception.unitsWithin(pos, radius,
{ hostileTo: team, neutralAttackersOf: id })` plus the horde's next objective (§6.2). A unit counts when it is within
  `acquisitionRadius`, or within `callForHelpRadius` while it attacks a horde-mate ("call for
  help"), and when it lies inside a leash anchored where the mob stands. A neutral camp mob is a
  candidate only while it attacks the mob itself, so a mob fights back but does not farm a camp
  (DEC-166). Candidates rank by the
  aggro priority list, then distance, then id. The list and its numbers are the
  `AggroRuleDefinition` content of 11 §4.3 (League's order, Dota's cooldown, all `TUNE`).
- **engaging:** one `attack-target { targetId }` on entering and on each switch; each time, the
  leash anchor moves to where the mob stands. Only a switch to another target moves it: while the
  target stays the same, the anchor and the grace stay, even while the target attacks the mob
  (DEC-160). From then on the attack is `CombatSystem`'s job (05)
  and the chase is the movement strategy's (§5.2).
  - While the target is inside `leashRadius` of the anchor, the mob fights it with no time limit,
    a Legend too, and switches only to a strictly higher priority. The lane minion's leash, and
    with it its `callForHelpRadius`, is `LEASH` in `content/ai/aggro/laneMinion.ts`, grown by
    15 percent on the owner's word (DEC-193).
  - When the target leaves the leash, the mob takes the best other enemy in reach at once. With
    none, it keeps chasing and attacking the target for `leashGraceSeconds` (DEC-144 E): a target
    back inside in that time is fought on; otherwise the leash breaks, the mob emits one `stop` and
    is `marching` again.
  - When the target dies, the mob takes the next enemy in reach at once; with none it is
    `marching` again, with one `stop` and no cooldown.
- **after a leash break:** the `stop` cleared the attack target (MS-26), so the mob neither keeps
  hitting nor keeps chasing. The strategy steers it back to its slot, and it fights any enemy in
  reach on the way. For `aggroCooldownSeconds` from the leash break it leaves alone the enemy that
  escaped (`escapedId`), Legend or minion, so that enemy cannot pull it out again at once
  (DEC-144 F). It fights every other enemy in reach, and the escaped enemy too while that enemy
  attacks the mob or a horde-mate from inside the old anchor's leash, so a Legend that kites the
  mob cannot drag it along in steps (DEC-160).

The leash anchor is where the mob stood when it took its target, so a mob never chases a Legend
across the map.

A converted mob (one whose team changes) gets a new brain in place of `MinionController` and
leaves its horde (§4); it joins no other horde and picks and attacks its targets on its own
(MS-32).

### 6.2 Lane-order objectives (MS-12)

Each lane has an ordered list of each team's structures along it (towers, then the wall gate, then
the Stronghold). The list is part of the structures index of `state.world` (03 §2), built once when the
map is built and read by `HordeSystem`, `MinionController` and `LaneAssessment`. A horde's **next
objective** is the first enemy structure on its lane, in its marching direction, that still stands.
It ranks as `lane-objective`, the last entry of the aggro priority list (11 §4.3), so minions
in range attack it when no unit outranks it.

- **A gate that is not breakable yet** (the DISC-09 threshold, 07 §3): the horde holds in front of
  it and minions fight whatever comes in range. When `structure-breakability-changed` makes it
  breakable, it becomes the objective.
- When the objective falls (`structure-destroyed`), the next one in the list takes over and the
  anchor advances again.

## 7. Guards

Tower guards (light guards at a `SpawnerTower`, "numerous" medium guards at a `BuffTower`, ranged
and melee guards at the `Stronghold`, per the game doc) are Mobs owned by their structure's
`Spawner`; they belong to no horde.

- `GuardController` runs `holding ⇄ engaging`. It reuses the acquire and engage logic of §6.1
  through a shared `LeashBehaviour` helper (DRY), including `stop` to disengage; with no target,
  the movement walks it back to its post. Both controllers call one small decision function,
  `ai/decideLeashed.ts`, not a shared base class (DEC-168 B1).
- The differences are data: the leash is measured from the anchor's edge (the home structure's by
  default, see the next bullets), its radius is the
  structure's `GuardPlan.leashRadius` (07 §6; game doc: guards "don't leave the tower's
  perimeter") and the idle state holds the guard's post near the structure. A post on blocked
  ground or inside a map object (a fort's walls reach past its structure's collider) moves to the
  nearest clear point inside the leash, straight out first, then around the ring (DEC-138). Posts
  spread over the part of their ring inside the leash: a ring inside the leash keeps the even
  ring, and a ring the leash cuts (the throne room's) spreads its posts evenly over the arcs inside
  it (`systems/ringTurns.ts`, DEC-461). The guard plans and the guard aggro profiles read the leash
  radii and the post gap from one place, `GUARD_LEASH` in `content/structures/guardLeash.ts`.
- A plan is keyed by its home's definition id, or by its own id when it names its `home`, so a
  home can have more than one plan. `loadGuardPlans` fills each loaded plan's `home` with its key
  when it names none, so every reader takes the home from that one field (DEC-480 (7)(b)). Each
  post keeps its plan's key (`GuardSlot.planId`), and its respawn, activation and shrink rules
  come from that plan. The Stronghold has two plans
  (DEC-454): `stronghold`, its palace guards round the palace, and `stronghold-throne-room`, its
  throne-room Host round the King.
- A plan may name an `anchor`: what its posts ring and its leash is measured from. Each anchor
  gives a centre point, a box and a radius; the anchor's edge is the box grown by the radius. The
  default, `home`, is the home structure: its centre, a box of no size there and its collider
  radius. `sovereign` is the throne room of the team's Sovereign (`ThroneRoom`, kept from his
  spawn, DEC-461): its throne point, the room's box and no radius. The throne-room plan uses it,
  so the Citadel Host stands in the throne room round the King and its leash is the room's box
  (DEC-72, DEC-454, DEC-461, [11](11-game-ai.md) §4.8). The home stays the Stronghold, so the
  respawn, shrink and fallen-home rules below do not change. A team with no Sovereign, or whose
  Sovereign has no throne room, has no throne room, so a `sovereign` plan lays out no posts for
  it. Each anchor is one entry of the registry `GUARD_POST_ANCHORS`
  (`systems/GuardRoster.constants.ts`).
- A guard's leash is every point within `leashRadius` of the anchor's edge: a circle round a
  home's edge, or the throne room's box for the Host (DEC-461). One value holds it: the
  `LeashArea` of the post (`GuardSlot.leash`: the anchor's box, its radius and `leashRadius`;
  `state/guardLeashArea.ts`). A circle home's box is a point at its centre. Every guard and boss
  reads its leash only through it (DEC-486), for example a stuck guard's detour and a boss's zone
  ([11](11-game-ai.md) §4.6). It is not a
  leash anchor where the guard stood (MS-36; signed off, DEC-163), and its aggro content gives it no grace (DEC-144 E). A guard never takes or keeps a target outside it,
  and takes the next enemy inside it. When its target leaves the leash it stops at once and
  walks back to its post, so an enemy that follows is fought nearer
  the structure, under its fire once towers shoot. A stuck guard (§5.2) takes an A\* waypoint
  only when it lies inside the leash; otherwise it chases straight (DEC-193).
- A guard has no rest after a leash break either, and the guards of one structure defend each
  other: an enemy that attacks any of them, anywhere in the leash, is in reach of all of them
  (DEC-144). The two Stronghold groups are mates too: `GuardController` compares the home, not
  the plan. `GuardController` supplies this as its `LeashRules` (who is a mate, how far help
  reaches); the minion's are its horde and `callForHelpRadius`.
- Guards move with `LeashedChaseMovementStrategy` (04 §4; 10 §9's "seek/arrival inside their
  leash"): chase the target `PathingSystem` hands it (from `Combat.targetId`, §5.2) while one is
  set, otherwise return to the post. Back at its post with nothing to chase, `PathingSystem` turns
  the guard to face outward again (DEC-220 (3); the facing rules are in 04 §3).
- `GuardWithinLeashInvariant` (15 §3) checks that no guard is farther than `leashRadius` plus a
  `TUNE` tolerance from its anchor's edge (the home's circle, or the throne room's box): the distance it can cover between two decisions, plus the
  farthest it stands from a target in reach, since a guard fighting a target at the leash's edge
  can stand beyond it (DEC-144), plus the walk of the ticks a decision can wait for the per-tick
  budget at the unit cap (11 §6). The tolerance is the plan's `leashTolerance`
  (`content/structures/guardPlans.ts`), widened for that wait while the budget stays (DEC-181).
- Spawning and respawning are the structure's `GuardPlan`, run by `SpawnSystem`, never controller
  logic (SRP). How a lost guard's post comes back is the plan's respawn rule, a strategy chosen by
  the plan's `respawn` id: `each` refills each post on its own, `group` refills all of its plan's
  posts together after the plan's last guard falls (DEC-168 B4; another plan on the same home is
  not in the group). A guard that changes team (MS-32)
  leaves its post, and the post refills by its rule. A lost SpawnerTower shrinks the Stronghold's
  guard table (DISC-21, 07 §8). When a structure falls, its posts are not refilled; its living
  guards stay at their posts until killed and still count against the unit cap (DEC-162).

The owner's Tower Guardians refinement (four specialised heavy guards per tower, ranged and melee,
a fixed radius, never chase, replacement after a delay; decisions log, MVP-if-time) is guard
content plus a second idle rule, not a new controller.

### 7.1 Camp mobs and checkpoint defenders (MS-28)

Forest camp mobs (corner camps are MVP-if-time) and checkpoint assist defenders are leashed
guards too, so they reuse `GuardController`, `LeashBehaviour` and `LeashedChaseMovementStrategy`
without a new controller. Only the home changes, and it is data on the spawning `Spawner`'s
`GuardPlan` (07 §6):

- **Camp mobs.** The home is the `Camp` structure and the leash its `GuardPlan.leashRadius`. When
  the group spawns and respawns is the camp's spawner data (07 §6), never controller logic. The
  group first spawns when the match countdown ends; a camp has no cooldown setting of its own
  (DEC-167). When
  the last one dies, the match learns of it through `camp-cleared` (Phase 3 sprint 3.4), which M6
  adds to 03's event catalogue; `Recommendation:` `SpawnSystem` emits it, since it owns the
  camp's spawner. It names who killed the last mob and that killer's team. A home with more than
  one `group` plan sends it once: when no `group` plan of the home holds a guard at that moment (a
  refilled group counts; DEC-480 (7)(d)). Its rewards belong to `ProgressionSystem`, not to AI.
  One event pays one award. A minion, a guard or a bot Legend on a team fights back against a
  camp mob that attacks it, but does not seek one out (§6.1, 11 §4.2; DEC-166).
- **Zone defenders (checkpoint assist spawns).** `CaptureSystem` announces `checkpoint-reached`,
  and `SpawnSystem`'s `GuardRoster` adds that checkpoint's posts from its defender table
  (`CHECKPOINT_DEFENDERS`, 07 §7), filled on the next tick like any other post. Only a push with
  a Legend on the zone wakes them (the event's `presentLegendIds`, DEC-259), so a horde marching
  through a capture point does not. The home is the `CapturePoint`. Defenders fight for the team
  that owns the capture point when the checkpoint is reached (owner, 2026-10-27), and are neutral
  at a point no team owns (DEC-257). Their leash is the zone's reach from its centre (DEC-257), so
  a capture cannot be dragged away from its defenders. They are the assist mobs: minion stats,
  with an aggro profile that takes any enemy inside the leash (DEC-260). A defender never
  respawns: a checkpoint is reached once per side per owner (07 §7). When the point changes
  owner, its living defenders stay: they fight the new owner's units inside the zone and count as
  presence for their own side, so the new owner must kill them to keep the point (DEC-261). A
  defender post the unit cap blocks waits, as any post does (§3.4), until the point changes
  owner: then the old owner's waiting defenders are cancelled. A point holds at most
  `CHECKPOINT_DEFENDER_LIMIT` defenders, living or waiting; a reached set that does not fit adds
  only the defenders that fit, in table order (DEC-350). Each reach's defenders are one set
  (`GuardSlot.defenceId`); `CheckpointGuardRespawn` announces `checkpoint-cleared` when a set's
  last defender is lost (07 §7).
- **Zone homes.** A guard plan keyed by a zone's definition id makes the zone a home, like a
  structure's. A zone has no collider edge, so its home radius is 0: posts and the leash are
  measured from its anchor. A zone has no `Health`, so it always stands. Zones exist before the
  systems are built, so `SpawnSystem` finds them and validates their plans.
- **Posts on the floor (content rule).** A zone plan's `postGap` and `leashRadius` are chosen so
  its posts stay on the zone's floor. The roster does not enforce it (a blocked post searches out
  to the leash edge), so each zone plan's tests check that its posts are inside its `ZoneArea`.
- **A home's plans, plus checkpoint posts.** A home's guard plans are the plans whose `home` is
  its definition id (§7). A capture point's checkpoint defenders are not a plan: their posts are
  marked with their checkpoint (`GuardSlot.checkpoint`), never refill, are never looked up in
  a plan and are not in a `group` plan's group (its timer and `camp-cleared` count only
  the home's own posts), so they sit beside the zone's own plan (#99's mini-boss and support mobs) on
  the same home. Every guard of a home and team counts as a mate of the others
  (`GuardController`), so neutral defenders and the neutral boss group answer each other's calls.
- **Activation and respawn.** A plan activates at match start, or `delaySeconds` after the
  countdown ends (0 for camps); its guards respawn `each` on their own or as a `group` after their
  respawn time, or `never` (a guard that dies once leaves its post empty for the match). The
  values are content.
- Neither kind joins a horde (MS-25 covers lane minions only). A mob on a team counts against that
  team's unit cap (§3.4).
- `GuardWithinLeashInvariant` (15 §3) checks every post: tower guards, camp mobs, zone guards and
  checkpoint defenders, each measured from its home's edge (a zone's anchor).

## 8. Bot Legends: lane assignment (MS-20)

The laner behaviour tree, its utility scoring and difficulty data stay in doc
[11 §4.2](11-game-ai.md#42-botlegendcontroller-mvp); its `Push` branch needs a lane, and this is
where it comes from.

- At match setup each team's lanes are filled in `MapLane.index` order up to
  `GameConfig.match.legendsPerLane`. The human's Legend is a roster slot like the bots' (DEC-173)
  and follows the same rule. Laners are placed in roster order (the order match setup lists
  them; ids sort as strings, so `entity-10` would come before `entity-9`) into the lane with the
  fewest Legends, lowest index first.
- A Rover takes no lane: the bot Rover (`RoverController`, 11 §4.7), and the human's Legend, which
  the client gives the Rover role (DISC-51).
- The bot difficulty each role plays (lane bots `normal`, the Rover `rover`) is the bot roster's
  `difficulties` field in core `content/teams/botRoster.ts`, checked against the loaded bot
  difficulties at content load by `content/validation/BotRosterDifficultyRule.ts` (DEC-149).
  `game/session/rosterSlots.ts` takes it per bot role from the session's injected catalogue; the
  client's `contentSlice` default holds empty placeholders only.
- The lane is stored as the `MapLane.id` in the bot-Legend `AiMemory` (11 §2) and does not change
  during the match.

## 9. Tests

Per doc 11 §8, plus:

- Spawn pipeline: a horde request yields its members and its record in the same tick, with
  the horde record in `state.hordes` before `entity-spawned`; developer-menu spawns form a horde for each origin kind.
- `HordeSystem`: member removal on `entity-removed` and `team-changed`; leader promotion in string
  order; dissolve at zero; the anchor holds at a standing objective and while the leader engages;
  a tower-spawned horde advances from the tower, never back toward its own gate.
- `SpawnSystem`: every DISC-10 source fires on its tick; a partial batch at the cap spawns what
  fits and counts the rest in `unitsSuppressed`.
- `LaneAssessment`: the worked-example states give the chosen lanes above, for `numLanes` 3 and
  their shifted versions for 5.
- `LaneFollowMovementStrategy`: a horde walks a lane in formation with no overlap beyond a
  tolerance and no allocation per unit; a member blocked by an obstacle leaves its slot and
  re-forms.
- `MinionController` and `GuardController`: table-driven transitions; a leash break emits `stop`,
  clears the target and rests the mob; gate holding until `structure-breakability-changed`.
- `GuardWithinLeashInvariant`: a test that deliberately drags a guard past its leash triggers it.
- Camp mobs and checkpoint defenders (§7.1): a camp is inert until the countdown ends (DEC-167) and emits
  `camp-cleared` when emptied; each checkpoint spawns its listed composition; a camp mob or
  defender pulled past its home's leash returns.
- Lane assignment: `legendsPerLane` is respected with the human counted and the Rover excluded.
- Determinism: the same seed and command log give the same hash with hordes, guards and bots.

## 10. Open questions for the owner

1. **The worst lane (MS-9).** Sign off the three terms, their weights and the middle-lane
   tie-break in §3.3 (the first heavy horde goes down the middle lane), or name others.
   Answered in part on 2026-10-30 by DEC-89: the three terms and their equal `TUNE` weights are
   the owner's (§3.3). The middle-lane tie-break is still open.
2. **Horde size and cadence.** Size: (a) `GameConfig.match.hordeSizes` only,
   (b) counts in each spawner's wave table only, or (c) a horde definition in content (composition,
   size and formation per horde type) referenced by spawners. Cadence: per spawner
   (`SpawnWave.everyTicks`, DISC-10) or one `MatchConfig.hordeSpawnIntervalSeconds` (03 §10, 12 §2).
   §3.1 and 07 §6's source table rows follow the answer.
3. **PROTO-01, part 2 (`INBOX.md`).** May `AiSystem` live in `systems/`, or must it stay in `ai/`?
   It bears on §2's folder list.
4. **Checkpoint defenders' leash (§7.1).** Does a defender's leash follow the capture zone (its
   radius), or a radius of its own in the checkpoint table? And a point no team owns yet: are its
   defenders neutral (`Recommendation:`)? MS-28 itself and the defenders' team are decided.
   Answered on 2026-11-15 by DEC-257: the zone's reach, and neutral (§7.1).

## Related

- [Minion system plan](../plan/minion-system-plan.md): the build phases, blockers and interim stand-ins.
- [03-game-model](03-game-model.md): the event catalogue, commands, determinism.
- [04-entity-architecture](04-entity-architecture.md): the `Mob` family, strategies, the factory.
- [07-structures-obstacles-and-destructibles](07-structures-obstacles-and-destructibles.md): `Spawner`, `GuardPlan`, breakability, gates.
- [10-physics](10-physics.md): `SpatialHash`, collision, steering and pathing interplay.
- [11-game-ai](11-game-ai.md): the controller contract, perception, determinism, cost, the bot tree.
- [12-game-story-and-match-director](12-game-story-and-match-director.md): the match phases and the opening hordes.
- [15-diagnostics-and-runtime-testing](15-diagnostics-and-runtime-testing.md): the horde, guard-leash and unit-cap invariants.
- [Entities and units (reference)](../reference/game-design/02-entities-and-units.md)
- [Owner decisions log](../reference/game-design/13-owner-decisions-log.md): DISC-09, DISC-10, DISC-21, DISC-24, DEC-35.
