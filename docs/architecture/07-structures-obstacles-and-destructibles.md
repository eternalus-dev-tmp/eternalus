---
title: Structures, obstacles and destructibles
description: The Structure entity family (strongholds, towers, walls, gates, turrets, camps, the Cathedral), layered shield health, data-driven breakability, spawners, capture points, obstacles and the destructible-terrain pipeline. Read this before adding or changing any building, wall or breakable object.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-12-06
tags: [architecture, structures, obstacles, destructibles, combat]
paths:
  [
    'packages/core/src/entities/structures/**',
    'packages/core/src/entities/Obstacle*',
    'packages/core/src/components/{Health,Spawner,Capturable,Carry,CathedralGemState}*',
    'packages/core/src/systems/{Structure,Spawn,Capture,CathedralGem}System*',
    'packages/core/src/content/{structures,obstacles}/**',
    'packages/core/src/systems/ZoneLevelUpSystem*',
    'packages/core/src/content/zones/loadZoneLevelUp*',
  ]
related:
  [
    'docs/architecture/04-entity-architecture.md',
    'docs/architecture/06-map-and-minimap.md',
    'docs/architecture/10-physics.md',
    'docs/architecture/15-diagnostics-and-runtime-testing.md',
    'docs/reference/game-design/03-structures-and-defenses.md',
  ]
---

# Structures, obstacles and destructibles

**Purpose.** Read this when you implement or change anything that stands still and can be
damaged: a building, a wall, a gate, a turret, a camp, a capture point, a tree or a bridge. It
defines the `Structure` family (D4, D10), the `Health` component with layered shield bars, the
data-driven breakability rules, the spawner and capture mechanics, obstacles, and how destruction
flows into `WorldMap` and the minimap. Every code block is a sketch; the numbers quoted from the
game doc are `TUNE` values that live in `content/`, never in systems.

## 1. The `Structure` family

`Structure` is the abstract child of `Entity` for static things with health. Subclasses exist only
where lifecycle differs; everything tunable comes from a `StructureDefinition` (Type Object) keyed
by kebab-case id, and behaviour that varies per kind is a component or a strategy chosen from data.

```ts
// packages/core/src/entities/structures/Structure.ts (sketch)
export abstract class Structure extends Entity {
  readonly health: Health; // base + layered shield bars
  readonly collider: Collider; // ConvexPolygon footprint, isUnbreakable from BreakabilityRule
  readonly team: Team; // 'light' | 'dark' | 'neutral' (D10)
  protected constructor(
    id: EntityId,
    readonly definition: StructureDefinition,
  ) {
    super(id);
  }
  /** Template Method hook: subclasses register extra components. */
  protected abstract attachComponents(): void;
}
```

| Class          | Extra components                     | Responsibility                                                                                                                                  | MVP status                          |
| -------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `Stronghold`   | `Spawner`, `Aura`                    | Holds the King, its throne room and its Host (DEC-71, DEC-72); its death does not end the match; spawns initial hordes and later waves          | MVP                                 |
| `SpawnerTower` | `Spawner`, `Combat` (self-defence)   | Front line; spawns light hordes every 60 s after the countdown; guards                                                                          | MVP                                 |
| `BuffTower`    | `Spawner`, `Aura`, `Combat`          | Second line; damage aura for allies and against enemies (DEC-315 (4)); shield source; its team's King takes no damage while one stands (DEC-73) | MVP                                 |
| `WallSegment`  | none                                 | Ring collider; unbreakable until the rule in §3 passes                                                                                          | MVP                                 |
| `Gate`         | `GateState`, `Combat` (fire defence) | Opens for allies/hordes, closes otherwise; burns enemies passing through                                                                        | MVP (fire: MVP-if-time)             |
| `Turret`       | `TurretState`, `Combat`              | Auto-fires bolts; Warrior Legends may take manual control                                                                                       | MVP (manual: MVP-if-time)           |
| `Camp`         | `Spawner`                            | Neutral spawner for forest/corner camps; activates when the match countdown ends (DEC-167)                                                      | MVP (corner: MVP-if-time)           |
| `Cathedral`    | `Spawner` (gem), `Aura`              | Middle capture point's building; summons the `GreaterBoss` mid-match                                                                            | MVP (boss summon: per plan phase 3) |
| `CathedralGem` | `CathedralGemState`                  | Its own unbreakable body (DEC-292); stuns and burns hitters; blocks movement (DEC-346)                                                          | MVP                                 |

Not a structure: `CapturePoint` is a `Zone` (no collider, §7). Anti-air buildings and form-change
stations (Ascendance/Enchantment) are **post-MVP** (§14).

## 2. `Health` with layered shield bars

The game doc: per living allied buff tower, a spawner tower gains 125% of its base health, another
buff tower 150%, a wall 200%, each as a separate bar that absorbs damage before the base bar (all
`TUNE`, from "How Buff/Debuff Towers ... Buff Walls and Friendly Structures").

```ts
// packages/core/src/components/Health.ts (sketch)
export type ShieldBar = { readonly sourceId: EntityId; current: number; readonly max: number };
/** Where one hit's damage went (DEC-23): shields, base, and what was left once both were empty. */
export type DamageBreakdown = {
  readonly toShields: number;
  readonly toBase: number;
  readonly overflow: number;
};
export class Health {
  base: number; // current base health
  readonly baseMax: number;
  readonly shields: ShieldBar[]; // one per living allied BuffTower, in tower id order
  get total(): number; // base + sum(shields.current)
  /** Drains shields first (newest bar last), then base, and says where the damage went. */
  applyDamage(amount: number): DamageBreakdown;
  addShield(sourceId: EntityId, max: number): void;
  removeShield(sourceId: EntityId): void; // drops the bar; never touches base or other bars
}
```

Worked example (game doc): a structure with 1000 base health, three allied buff towers alive and a
150% bar each has three bars of 1500. Its total is 1000 + 3 × 1500 = **5500**. The game doc's own
example says 4500, which is the sum of the bars alone; flagged in `reference/suggestions/discrepancies.md`
so the product owner can confirm which reading is intended. Damage of 2000 empties one bar and
takes 500 from the next; base stays 1000. When a buff tower dies, `StructureSystem` calls
`removeShield(towerId)` on every allied structure: the bar vanishes with whatever it had left, base
is untouched, so a tower with low base health is never destroyed by another tower's death (the
doc's stated goal). Bar sizes come from `StructureDefinition.shieldFractions[targetKind]` and are
computed on the base max, not compounded (`1.5 × base` per bar). `DamagePipeline` (combat) calls
`applyDamage`; `Health` is the single place that knows the bar order (SRP).

## 3. Breakability as data

Walls and gates are unbreakable until at least two of the defender's three buff towers are down
(game doc). Because `buffTowersPerLane` and `numLanes` are config, the threshold is a fraction:

```ts
// packages/core/src/content/structures/breakability.types.ts (sketch)
export type BreakabilityRule =
  | { readonly kind: 'always' }
  | { readonly kind: 'never' } // corner-camp crystals
  | { readonly kind: 'allied-buff-towers-down'; readonly fraction: number } // TUNE: 2/3
  | { readonly kind: 'all-of'; readonly rules: readonly BreakabilityRule[] };
```

`StructureSystem` evaluates each structure's rule each tick against `GameState`
(`updateBreakability`, through `isBreakableUnder`):
threshold = `ceil(fraction × buffTowersPerTeam)` (2 of 3 today; 4 of 5 with five lanes). The result
sets `Collider.isUnbreakable` and is emitted as `structure-breakability-changed`, so the
`DamagePipeline` rejects damage to unbreakable targets and `CollisionSystem` runs swept tests
against them (`10-physics.md` §7). New rules are new union members plus one evaluator in the
breakability registry, `BREAKABILITY_EVALUATORS` in `content/structures/breakability.ts`, not a
branch in `StructureSystem` (OCP; DEC-168 B7). The evaluators judge a rule on facts the system
gathers once per team per tick (how many of the team's BuffTowers are lost,
`LaneStructures.lostCount`).

**Sentinel sprint-through** (MVP-if-time): a Sentinel at full speed (`Movement.speed >=
maxSpeed × sprintThrough.fullSpeedFraction`, TUNE 1.0; the doc says up to 1 minute of straight
running) may pass a _breakable_ wall segment: it takes `selfHealthCost` (TUNE 50%) of its own max
health and deals `segmentDamageFraction` (TUNE 50%; "10,000 health → 5,000 damage") of the segment's
base max health through the normal pipeline (shields absorb first; **Recommendation**, the doc is
silent on shields here). The rule is an `AttackStrategy` on the Sentinel, not a special case in
`CollisionSystem`: the resolver asks `collider.onContact(other)` and the Sentinel's strategy answers
`pass-through` or `block`.

## 4. Gates

```ts
// State pattern; ticks per transition come from content
export type GateState = 'closed' | 'opening' | 'open' | 'closing';
```

- `StructureSystem` opens a gate when an allied unit or horde is within `openRadius` and closes it
  when none is (hysteresis via `closeDelayTicks`); transitions take `transitionTicks` (the doc says
  "slowly"; TUNE).
- While `open` or `opening`, the gate's footprint is cleared from `WorldMap` (§10); while `closed`
  or `closing` it is stamped as blocked and is a swept-test collider.
- Fire defence (MVP-if-time): an enemy inside an open gate's footprint takes `fireDamagePerTick`
  through `DamagePipeline` with source = the gate, so deaths have a cause.
- Damage multipliers per attacker class live in `StructureDefinition.damageMultipliers`
  (`{ 'heavy-mob': 1, sentinel: 1, 'magus-ability': 1, default: 0.1 }`, TUNE from "Heavy Minions,
  Sentinels, and Magus' damage abilities do the most damage to gates"). The pipeline reads them by
  the attacker's `definition.damageClass`; nothing in code names a class.

## 5. Turrets

```ts
export type TurretControl = 'auto' | { readonly kind: 'manual'; readonly legendId: EntityId };
export type AmmoDefinition = {
  readonly id: string; // 'bolt-default' | 'bolt-heavy'
  readonly cooldownTicks: number; // TUNE: default 1 bolt / 5 s (150 ticks), heavy 1 / 10 s (300)
  readonly projectileId: string;
  readonly preferredTargetClasses: readonly string[]; // heavy: ['sentinel', 'heavy-mob']
};
```

`TurretController` (in `ai/`) drives auto mode: acquire the first enemy in range, keep it while
alive and in range, prefer by a data priority list, switch ammo to the first `AmmoDefinition`
whose `preferredTargetClasses` includes the target's class, and aim predictively (target position

- velocity × time-to-impact, solved in two iterations with deterministic vector math, no `atan2`).
  Manual mode (MVP-if-time): an Warrior Legend issues the `turret-toggle-control` and
  `turret-switch-ammo` `InputAction`s (bound to P and T by default, rebindable, never hard-coded);
  the turret then fires where the player aims until they leave, and auto resumes. Ammo is data:
  changing rates or adding a third ammo is a content entry, matching the doc's "couple lines" wish.

## 6. Spawners

```ts
// packages/core/src/components/Spawner.ts (sketch)
export type SpawnTable = readonly { readonly mobId: string; readonly count: number }[];
export type SpawnWave = {
  readonly afterTick: number; // first eligible tick (the 60 s countdown for towers)
  readonly everyTicks: number; // cadence (60 s = 1800 ticks for towers, TUNE)
  readonly table: SpawnTable;
};
export type GuardPlan = {
  readonly table: SpawnTable;
  readonly leashRadius: number;
  readonly respawnTicks: number; // TUNE: 2 minutes = 3600 ticks
};
export class Spawner {
  readonly waves: readonly SpawnWave[];
  readonly guards: GuardPlan | null;
  nextWaveTick: number;
}
```

`SpawnSystem` processes spawners in id order and fulfils each horde batch together with its horde
record through `EntityFactory` ([18](18-minion-system.md) §3.2). Timeline actions emit
`spawn-requested`, and `SpawnSystem` fulfils it (DEC-136, [12](12-game-story-and-match-director.md)
§1). The King does not use this path: `Simulation` creates him before any other unit (DEC-435).

| Source          | Waves                                                                                   | Guards                                    | MVP status  |
| --------------- | --------------------------------------------------------------------------------------- | ----------------------------------------- | ----------- |
| `Stronghold`    | 3 light hordes of 16 at match start (48 units); later light swarms and heavy mobs       | ranged + melee guards, leash to the walls | MVP         |
| `SpawnerTower`  | 1 light horde every 60 s after the 60 s countdown (TUNE)                                | light mob guards                          | MVP         |
| `BuffTower`     | light and medium swarms (TUNE cadence)                                                  | numerous medium guards                    | MVP         |
| `Camp` (forest) | none; a fixed group once the match countdown ends (DEC-167)                             | the group itself, leashed to the camp     | MVP         |
| `Camp` (corner) | a `MiniBoss` + support every 5 min after its death (TUNE); crystal is `never` breakable | boss guards                               | MVP-if-time |
| `Cathedral`     | the gem summons the `GreaterBoss` mid-match via `MatchTimeline`                         | none                                      | phase 3     |

**Implementation status (2026-10-30, #38 fix).** The wave timings in the sketch and table above
predate the owner's spawn timeline, DEC-87 as amended by DEC-127 (FR-005), which the code follows.
Each wave's clock starts when the countdown ends, with no countdown offset. The SpawnerTower sends
light hordes, the BuffTower medium hordes and the Stronghold heavy hordes down the team's
most-struggling lane (DEC-89). The opening hordes are one light horde per lane from the lane's
base at load-in (DEC-87 (e), [18](18-minion-system.md) MS-30), not 3 hordes from the Stronghold.
The values live in `content/structures/spawnWaves.ts`; a wave there carries `firstAtSeconds` and
`everySeconds` in place of `afterTick` and `everyTicks`. The design text above is the owner's to
update.

Guards use `GuardController` with `leashRadius` ("don't leave the tower's perimeter") and respawn
after `respawnTicks` (TUNE: 2 minutes = 3600 ticks). A zone (§7) can be a guard home too: its
plan is keyed by the zone's definition id, posts and leash are measured from its anchor, and it
always stands ([18](18-minion-system.md) §7.1). A home may have more than one plan: a second plan
names its `home`. The Stronghold has two (DEC-454): its palace guards stand round the palace, and
its throne-room Host is anchored on the team's Sovereign, so those guards stand in the throne room
round the King with the room's box as their leash (DEC-461, [18](18-minion-system.md) §7). A plan may activate a set time after the countdown
ends and may never respawn (a once-per-match guard). Horde sizes are
`GameConfig.match.hordeSizes` (FR-037) and cadences are spawner data (DISC-10); the owner may move
either ([18-minion-system](18-minion-system.md) §10), and the `Stronghold` and `BuffTower` rows
above follow that answer.

## 7. Capture points

`CapturePoint` is a `Zone` with a `ZoneArea` and a `Capturable` component. A zone covers the floor
of the building its map feature stands for (DEC-145 (a)): an outer capture point the court inside
its fort's walls (a unit in a gateway counts once past their inner face), the middle one the whole
floor of the `Cathedral` to its walls (nave, transept with both chapels, apse). A unit counts when
its centre is on that floor.

```ts
export class Capturable {
  owner: Team; // the last locking state: 'neutral' at match start
  progress: number; // -1..1, negative = dark, positive = light; ±1 = fully captured
  checkpoint: 0 | 1 | 2 | 3;
  lockedBy: EntityId | null; // a living MiniBoss locks the zone
  presence: Record<Team, number>; // each side's summed weight inside this tick
  reached: Record<Team, number>; // each side's highest checkpoint since the last owner change
}
```

`CaptureSystem` applies the owner's capture rules (DEC-86) while `lockedBy === null`:

- **Who counts.** Every living `Unit` whose centre is on the zone's floor counts for its team:
  Legends, minions and neutral-team units. Structures and projectiles never count.
- **Weighted majority.** A side's presence is the sum of its units' weights, and a Legend weighs
  more than any other unit. The side with the highest presence moves `progress` toward itself, at
  a rate that grows with its margin over the next side, up to a cap. When the two highest
  presences are equal, `progress` does not change.
- **Locking states.** Neutral, fully light and fully dark. `owner` holds the last one. A zone
  stays in its locking state until a capture changes it, so an owned zone with nobody inside
  stays owned.
- **Taking an owned zone.** The owner's progress drains to 0 before the taker's fills, and the
  zone stays the owner's until the capture completes.
- **Neutral re-take.** Neutral units with the majority drain the owner's progress to 0, and the
  zone becomes neutral again.
- **Revert.** With no counted unit inside, an unfinished capture slowly moves back to the last
  locking state.
- **Checkpoints.** A side's push on a zone it does not own announces each checkpoint it passes
  (`checkpoint-reached`), once per side until the zone changes owner (DEC-145 (b), (g)): a capture
  that reverts and is pushed again announces only the checkpoints that side had not reached, so
  the assist mobs cannot be farmed for XP. Each announcement names that side's living Legends whose
  centre is on the zone, from the same pass that weighs the sides (`presentLegendIds`, DEC-223
  (4a)): the Legends that win the checkpoint. A drain, a revert and an owner refilling its own zone
  announce none. `capture-progress` reports every checkpoint the progress crosses, either way.
- **Density.** Each side's presence is published with the zone's state, and the client shows each
  side's share of the total (DEC-145 (c)): in the world under the progress bar, and on the HUD
  while the player's Legend stands in the zone.

The weights, the rate cap and the revert rate are `TUNE` values in
`GameConfig.match.capturePoints` (DEC-146). A zone's floor comes from its building's geometry,
looked up by map feature kind in `map/zoneArea.ts` (the fort's size and the Cathedral's floor are
in `content/maps/buildingGeometry.ts`); the zone definition has no size.

Reaching a checkpoint (`checkpoint-reached`) with a Legend of the reaching side on the zone
(DEC-259) spawns that checkpoint's defenders from its defender table (1: medium assist mobs; 2:
heavy plus light assist mobs; 3: one massive "Balrog-type" mob; DEC-260), held by
`GuardController` with the zone as home, leashed to the zone's reach and fighting for the team
that owns the point, or neutral while no team does ([18](18-minion-system.md) MS-28, §7.1;
DEC-257). They never respawn. A change of owner keeps the ones still alive: they fight the new
owner's units inside the zone and count as presence for their own side, so the new owner must
kill them to keep the point (DEC-261). Defenders level from their kills like tower guards
(DEC-260). A capture point holds at most `CHECKPOINT_DEFENDER_LIMIT` defenders, living (of any
side) or waiting for room under the unit cap: a reached set that does not fit adds only the
defenders that fit, in table order, and a team's waiting defenders are cancelled when the point
changes owner (DEC-350). Each reached checkpoint's defenders are one set; when a set's last
defender is lost, the roster announces `checkpoint-cleared`, and `ProgressionSystem` shares the
checkpoint's XP among the clearing team's living Legends near where it fell, biased toward the
damage each dealt to the set (`xpSources.checkpointCleared`; the damage is kept in
`GameState.defenderDamage`); DEC-376 fixes how the sources' silent points are read. Holding a zone applies
`StatusEffects` from content: ability/ultimate cooldown reduction, removed on loss. Every capture
point has a zone level-up (DEC-258): once a side has held it for the hold time without a break,
that side's hordes spawned on its lane gain minion levels, and losing the point takes them back on
the same tick. `ZoneLevelUpSystem` hears `CaptureSystem`'s ownership events and announces the levels
with `minion-levels-granted`; `MinionLevelSystem` applies them on its pass as the one minion level of
its two sources (DEC-168, DEC-353), so a lost zone never costs a level the kills earned (DEC-279). The hold
time and the levels are fields of each capture point's `ZoneDefinition` (`levelUp`, DEC-353), and `loadZoneLevelUp` turns the hold time into ticks once, at load (DEC-241); the cap is the minion level cap. Mini-bosses at the quarter mark
lock the outer zones (`lockedBy`) until they die (`MatchDirector` timeline).

## 8. Structure destruction effects

| Event                          | Effect (all data in content)                                                                                                                                                                      | MVP status |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| any lane structure destroyed   | `enraged` status on enemy minions in that lane (lane gets harder)                                                                                                                                 | MVP        |
| `SpawnerTower` destroyed       | stronghold guard table shrinks; walls lose a bar if it was a shield source                                                                                                                        | MVP        |
| `BuffTower` destroyed          | its shield bars removed everywhere; team buff and enemy debuff aura end; the fall of the team's last one lets its King take damage (DEC-73; a damage step reads the living count, not a listener) | MVP        |
| `Gate`/`WallSegment` destroyed | footprint cleared; flow fields rebuilt; minimap terrain dirty                                                                                                                                     | MVP        |
| `Stronghold` destroyed         | the match goes on (DEC-71: only the King's death ends it); its posts are not refilled (DEC-162)                                                                                                   | MVP        |

Every effect is a listener on `structure-destroyed` in the owning system; `StructureSystem` never
calls another system (rule 12).

## 9. Obstacles

`Obstacle` is a concrete entity whose kinds are data:

```ts
// packages/core/src/content/obstacles/ObstacleDefinition.types.ts (sketch)
export type ObstacleDefinition = {
  readonly id: string; // 'oak-tree' | 'boulder' | 'bridge-segment'
  readonly kind: 'tree' | 'rock' | 'bridge-segment';
  readonly footprint: ConvexPolygon;
  readonly health: number | null; // null = unbreakable (isBreakable false)
  readonly isBurnable: boolean;
  readonly fell: FellEffect | null; // { length, damage, trunkWeight }; null = does not fall
  readonly weight: number; // for Carry capacity checks
  readonly minimapGlyph?: MinimapGlyph;
};
```

- Breakable vs unbreakable is the `health` field; unbreakable obstacles are swept-test colliders.
- Burnable obstacles take `burning` status damage (post-MVP unless fire abilities land).
- A fellable tree that dies falls away from its killer: units in the fall capsule take
  `fell.damage`, cells under the trunk are re-flagged (`terrain-changed`, "breaks the ground"), and
  the obstacle becomes a `felled-trunk` obstacle with `weight = trunkWeight` that a unit with
  `Carry.capacity >= weight` can pick up (`Carry` component, `PickUpStrategy` per class:
  Warrior low, Magus medium, Sentinel high; **MVP-if-time**).

## 10. Destructible terrain pipeline

```mermaid
flowchart LR
  D[DeathSystem: RemovalCause] --> E[structure-destroyed / obstacle-destroyed / gate-state-changed]
  E --> W[WorldMap.clearFootprint or stampFootprint]
  W --> F[PathingSystem: mark lane fields dirty, rebuild with a cell budget]
  W --> S[SnapshotSystem: terrainVersion++]
  S --> V[TerrainView and MinimapView redraw dirty chunks]
```

The rebuild is time-sliced (Emerson, [research §3](../research/game-architecture-and-performance-research.md#what-this-means-for-eternalus-a-pipeline-for-300-units));
until a field is rebuilt, units keep following the old field and the collision system keeps them
out of the still-stamped cells, so nothing tunnels during the gap.

## 11. Events and invariants

Emitted (typed `GameEvents`): `structure-damaged`, `shield-bar-removed`,
`structure-breakability-changed`, `structure-destroyed`, `gate-state-changed`,
`turret-control-changed`, `turret-fired`, `capture-progress`,
`checkpoint-reached`, `checkpoint-cleared`, `capture-point-captured`, `obstacle-destroyed`, `tree-felled`,
`terrain-changed`, `entity-removed { cause: RemovalCause }`.

| Invariant (`diagnostics/`)             | Kind  | Checks                                                                         |
| -------------------------------------- | ----- | ------------------------------------------------------------------------------ |
| `NoPassThroughUnbreakableInvariant`    | light | no `collision-anomaly` for colliders with `isUnbreakable`                      |
| `NoRemovalWithoutCauseInvariant`       | light | every `entity-removed` carries a `RemovalCause` (killer, despawn rule, script) |
| `ShieldBarsMatchLivingTowersInvariant` | heavy | bars on each structure = living allied buff towers                             |
| `HealthWithinBoundsInvariant`          | light | `0 <= base <= baseMax`, every bar `0 <= current <= max`                        |
| `BreakabilityMatchesRuleInvariant`     | heavy | `isUnbreakable` equals the rule evaluated from scratch                         |
| `GateFootprintMatchesStateInvariant`   | heavy | closed gates are stamped in `WorldMap`, open ones are not                      |

These are the requirements doc's runtime checks ("entity passes through an unbreakable object",
"despawns without something else removing it") expressed as `Invariant` classes run by
`InvariantRunner` (see `15-diagnostics-and-runtime-testing.md`).

## 12. Minimap appearance

Every `StructureDefinition` and `ObstacleDefinition` carries an optional `minimapGlyph`
(`06-map-and-minimap.md` §8). `WallSegment`s and towers use team-coloured glyphs; camps neutral
dots; capture points the glyph of the map feature that places them, coloured by
`Capturable.owner`. No view code per kind: `MapView.drawMinimap` draws every feature's glyph. The
default entity view draws no minimap marker; only Legends and mobs have one, from their own views
(06 §8, DEC-187).

## 13. Extension recipe: a new structure type

1. Add a `StructureDefinition` entry in `content/structures/` (health, `shieldFractions`,
   `breakability`, footprint, `damageMultipliers`, optional `spawner`, `minimapGlyph`).
2. Add a subclass under `entities/structures/` **only** if its lifecycle differs (otherwise reuse
   an existing class with the new definition). Depth stays ≤ 3 below `Entity`.
3. Add the kind to `MapFeatureKind` and one `EntityRegistry` line (feature kind → factory).
4. Add a `MapBuilder` step so the generator places it (presets never place features, DEC-14).
5. Optional: an `EntityView` in `ViewRegistry` for the main canvas; the minimap needs nothing.
6. Tests: the definition validates, the mirror test still passes, the minimap glyph test counts it.

Nothing in `StructureSystem`, `DamagePipeline`, `SpawnSystem` or `MinimapView` changes.

## 14. Post-MVP items

- **Anti-air defence** (orange in the game doc): a `Combat` targeting filter on `height > 0` once the
  Flying class exists; the `Turret` class does not change, only an `AmmoDefinition` and a
  `TargetingStrategy`.
- **Form change at buildings** (yellow): an `Interactable` component on `Stronghold`/`BuffTower`
  that emits `form-change-requested`; the Legend side is a `LegendSpecDefinition` swap (D11).
- **Bridges** across the rift as `bridge-segment` obstacles are MVP-if-time; until then the rift
  gaps are plain walkable ground.

## 13. Implementation status

Sprint 1.2 (PR #14) ships the `Structure` base, the `Obstacle` class and layered shields on
`Health`, with these interim differences:

- `Structure` and `Obstacle` use a circle `Collider` from `footprintRadius`; convex polygon
  footprints arrive with the structures in Phase 2. No concrete structure kind or content existed until the minion slice below.
- `Health` keeps `current`/`max` for the base bar and adds `shields`, `total`, `addShield` and
  `removeShield`; bars stay in source id order.
- **Minion slice (`feat/minion-structures`, 2026-10-30).** The lane structures exist as entities:
  `Stronghold`, `SpawnerTower`, `BuffTower` and `Gate`, with `content/structures/structureCatalogue.ts`
  (base health from `balancing.md`) and their registry lines. `Simulation` builds one per map
  feature with a structure definition, in feature id order, carrying the feature's lane
  (`Structure.laneId`) and id (a `MapFeatureLink` component, DEC-231; the snapshot carries it as
  `EntitySnapshot.mapFeatureId`, so the HUD structure strip binds each tile to its structure,
  DEC-212). `BreakabilityRule` (§3, without `all-of`) is evaluated by `StructureSystem`,
  which also emits `structure-destroyed`; `BreakabilityStep` blocks damage to unbreakable targets.
  The BuffTower total is `numLanes × buffTowersPerLane` from config. Not built yet: shield bars
  from BuffTowers, the `all-of` rule, the §11 invariants (`BreakabilityMatchesRuleInvariant`,
  `NoPassThroughUnbreakableInvariant`), the gate state machine, damage multipliers, walls,
  turrets and the Cathedral as entities, and clearing a destroyed structure's footprint from
  `WorldMap`; the main view draws a lane tower's kind marker through `StructureView` (DEC-315) and the other structures from the map layer.
  Minion plan M6 adds `Camp` (forest camps, rule `never`, circle radius 1 `TUNE`, since camp
  features have no footprint); its group is a guard plan (18 §7.1), not a `Spawner` component yet.
- **BuffTower aura (`feat/map-work-forts-towers`, DEC-315 (4), DEC-318, DEC-323 (3), 2026-11-21).** A
  `StructureDefinition` may carry `aura` (`radius`, `allyStatusId`, `enemyStatusId`); only
  `buff-tower` has one (`content/structures/structureCatalogue.ts`). `Structure` adds an `Aura`
  component that holds the whole definition. `StructureAuraSystem` (after `VeterancySystem`) runs
  every `STRUCTURE_AURA_CADENCE.everySeconds` (loaded to ticks by `loadStructureAuraCadence`):
  each living entity with an `Aura` on a playable team gives its ally status
  (`content/status-effects/towerAuraBuff.ts`) to units of its team and its enemy status
  (`towerAuraDebuff.ts`) to units of the other playable team inside the radius, measured beyond
  its outline box (`state/outlineBoxOf`: its `Footprint` box, so the court, the doorways and the walls
  are at distance 0; a source without a `Footprint` measures from its centre), through the match's
  one `StatusEffectApplier`. Neutral camp mobs and bosses are neither
  side and get nothing. The system keeps no state: each pass ends, unit by unit in store order,
  every aura status that no living source covers now (`remove`; the status's short duration is
  the backstop). Not built: a max-health change and a Stronghold aura (DEC-315 (4)). The snapshot
  carries `EntitySnapshot.aura` (`radius` and that `box`; `null` without an `Aura`), and
  `StructureView.drawGround` draws the field the aura covers while the tower stands: the box grown
  by the radius with rounded corners, faintly filled and ringed in the team colour, with a few
  light particles drifting along the ring, under every unit (08 §8).
- **Minion follow-ups (`fix/minion-stack-followups`, 2026-11-05).** Lane towers and the
  Stronghold also carry a `Footprint` component: the polygons of their map object of the same id
  (a tower's fort, the Stronghold's palace outline), which `Simulation` copies for a definition
  with `hasMapFootprint`. Attack reach to the structure is measured to those outlines, and a chase
  aims at their nearest point, or holds inside them (DEC-234), so a hit on a fort wall is a hit on the tower and melee at the
  palace wall reaches the Stronghold (DEC-185, DEC-185 (D)). The circle `Collider` stays. A lane
  tower's fort map objects, which block, are the tower's body: they have no health of their own,
  so damage to the fort goes to the tower (one pool, DEC-185 (B)). Only towers share one pool
  with their fort (DEC-217 (13)): the Stronghold's palace map object and a gate's map object do
  not block, so both keep their own health. `Simulation` takes the structure
  definitions from one injected source (`SimulationOptions.structures`, default
  `STRUCTURE_DEFINITIONS`) for the structures it builds and for `StructureSystem` (DEC-168 B8).
- **Gate reach (`feat/gate-reach`, 2026-11-13).** A gate's definition has `hasMapFootprint` too, so
  reach to a gate is measured to its polygon (DEC-217 (17)); `hasFortBox` keeps a gate's box out of
  the chase rule's fort boxes, which the towers and the palace keep (DEC-217 (16)).
- **Tower ruins (`feat/tower-ruins-and-routes`, 2026-11-05).** Each of a lane
  tower's 11 fort wall pieces, its 7 walls and its 4 corner towers (DEC-227 (Q-C), 2026-11-09), is
  its own `wall` map object, `partOf` the tower (`MapObject.partOf`); the tower's own object of the
  same id holds its keep, and the tower's `Footprint` is all of them. When the tower dies, its fort
  becomes ruins (DEC-217 (12), DEC-219 (a)). `StructureRuins` holds that rule, and
  `MapDestructionSystem` runs it from its `entity-died` and `entity-removed` listeners;
  `WorldObjectStore` keeps only object identity and destroyed state. The tower's own object and
  the wall piece that took the killing hit are destroyed (the piece nearest the killer when the
  hit lands; none when the keep is nearer, or the killer has no position). The system reopens
  their cells and the court's through `MatchWorld.reopen`; `MatchGrid` (`map/`) holds the rule
  that stamps the grid and undoes it. Each other piece stands as teamless scenery with half a wall's own health
  (`RUINED_FORT_WALL_DEFINITION` in `content/maps/mapObjectDefinitions.ts`) and blocks until it is
  destroyed on its own.
- **Court routes and fort spacing (`feat/tower-ruins-and-routes`, 2026-11-09).** Routes into and
  out of a standing tower's court are built (DEC-217 (15)): the court is court ground in the nav
  grid (06 §6), which lane flow fields treat as blocked and A\* walks, so every route through a
  court uses its doorways, and a mob in a court leaves by the nearest doorway (10 §9). Court
  ground needs nav cells thinner than every fort wall piece, so the cells are 2.5 m, down from
  5 m (DEC-227 (Q-A); the value is `config.map.navCellSize`). Lane towers of one kind stand at
  least a fort box's diagonal apart along their lane, so their forts do not overlap (DEC-227,
  06 §3).
- **Bigger forts, lane through the court (`feat/map-work-forts-towers`, 2026-11-20).** Lane tower
  forts grow so every way through a court is at least 2 nav cells wide (DEC-315, DEC-185 (A)
  option (b)), and the lane runs through each fort by its west and east doorways: court ground is
  routable for the lane flow fields as for A\*, and no lane corridor holds a fort's north or
  south wall band, so hordes march through the court round the keep (DEC-315, amending DEC-185
  (A); 06 §6). At the default world a tower's footprint radius follows its fort
  (`LANE_TOWER_FOOTPRINT_RADIUS`; a larger world stretches the fort, not the radius), and no
  blocking object of another building (a house, a camp's stones, a lake, a scattered rock or tree)
  stands in a lane fort's box or its clearance (`laneFortKeepOuts` in `map/fortInWorld.ts`).
  Generation moves a camp clear of those boxes (`clearCampOfForts`, DEC-318 (BTD4)); the scenery
  builder still drops a piece that overlaps one, for the one tested layout whose camp cannot move.
- `ObstacleDefinition` keeps `kind: 'obstacle'` (the entity class) and moves tree/rock/bridge to
  `obstacleType`; `fell` and `minimapGlyph` arrive with felling and the minimap work.

**2026-10-27 (PR #30, map objects).** Generated map objects currently reuse the `Obstacle`
entity with a `MapObjectBody` component while the full structure family remains planned.
`WorldObjectStore` retains health and destruction records after entity removal. Definitions live
in `content/maps/mapObjectDefinitions.ts`; scenery health is the owner ruling DEC-121 (b), 100 HP
for this sprint. Terrain and the Cathedral remain indestructible. Destroying a main building also
destroys its owned walls and furnishings through the damage pipeline. Ruins remain in snapshots
and rendering but release their collision footprints.

The Structure family replaces this stand-in in Phase 2 sprint 2.1. Until then a side's map
objects carry its team (`MapObject.team`), so only the other side can attack them (DEC-121 (a)).
A Legend's weapon hit takes the structure level rate on a map object whose kind is in
`STRUCTURE_MAP_OBJECT_KINDS` (DEC-405, 05 §18). Each entry there is dead data once a `structure`
entity replaces that kind's map objects (`WallSegment` and `Turret`, 07 §1, are the planned ones).
Blocking footprints already block the pathing grid and a destroyed one reopens its cells; the
`terrain-changed` event follows in sprint 2.5. The game-loop integration uses `GameState.livingBuffTowerCount(team)`:
only living `structure` / `buff-tower` entities with the owning team's membership count.
Decorative obstacle proxies never grant King immunity. The King's victory and immunity damage
step remain owned by the game-loop work. The hall's throne anchor and room bounds are content
in `buildingGeometry.ts`; the hall rotates toward the middle entrance before ring scaling.
`Simulation` places the room bounds once, when it spawns the King (`throneRoomBounds`), and the
King keeps them (`ThroneRoom`): they are his throne room and his Host's leash (DEC-461).

Capture points (PR #64, DEC-86 and DEC-145 rules) ship as `CapturePoint` zones with a `ZoneArea`
and a `Capturable` component, one per `capture-point` and `cathedral` map feature
(`content/zones/`), moved by `CaptureSystem` with the weights and rates of
`GameConfig.match.capturePoints`. `Simulation` computes each zone's floor from the map alone
(`map/zoneArea.ts`) instead of taking it as an explicit placement (06): zones come from the map,
so a replay or a match without map objects rebuilds the same zones. Each zone carries its
feature's `MapFeatureLink` (DEC-231), so the client binds a HUD capture point to its zone by the
snapshot's `mapFeatureId`, not by position. Interim differences:

- **Zone lock (2026-11-12).** `CaptureSystem` sets `lockedBy` every tick from the zone's guard
  posts: a living guard of a mob in `content/zones/zoneLocks.ts` (the capture point boss) locks
  the zone, and a locked zone publishes its presence but its progress does not move, so it is
  neither captured, drained nor reverted. 12 clears the lock on the boss's `entity-died`; reading
  the posts each tick needs no listener and unlocks in the same tick. `LockedZoneOwnerInvariant`
  (15 §3) is not built.
- **Capture point mini-boss (`feat/capture-point-boss`, 2026-11-11).** The `MiniBoss` is not an
  entity class yet: each outer capture point (definition `capture-point`; the Cathedral has none)
  keeps one `capture-point-boss` through its zone guard plan (§6 status, 18 §7.1), a `heavy-mob`
  with `GuardController` and balancing.md's MiniBoss health and hit. It appears at the
  default timeline's quarter mark through its guard plan's delay after the countdown (not yet the
  `MatchDirector`'s timeline, `INBOX.md` interim (a)), sees and attacks an enemy anywhere in the
  court, and never respawns. Its leash, post gap and aggro range come from the fort's geometry
  (`content/zones/capturePointCourt.ts`). Its kill pays balancing.md's 500 XP to the killer's
  team, at most 2 levels each (DEC-237, 05 §13 status). Its support mobs (the `capture-point` plan's table in
  `content/structures/guardPlans.ts`, `INBOX.md` interim (e)) share its plan, activation and
  `never` respawn, with the court's own aggro profile (`capture-point-guard`: the court's leash less
  its post gap, AI56-F4; the boss is exempt from that rule, `INBOX.md`), and it takes only its share of a lane minion's hit (`BossMinionDamageStep`,
  shares in `content/mobs/minionModifiers.ts`). Its moves, regeneration and permanent team buff come
  later.
- Scheduled later, through the two capture events: holding buffs (Phase 3 sprint 3.3), checkpoint
  defender spawns (Phase 3) and checkpoint XP (Phase 4). Capture scoring is built (12 §5): from
  `checkpoint-reached` and from each zone's `Capturable` owner at the director's fold. The minimap glyph
  does not follow the owner yet (the minimap entity markers, SCRUM-151).
- The density numbers on the HUD arrive with the HUD work (`feat/hud-and-character-select`, its
  capture tracker); this PR publishes the presence and draws the split bar in the world.
- **Cathedral gem (`feat/cathedral-gem-hittable`; DEC-291, DEC-292, DEC-346).** The gem is its own
  body, apart from the building: a neutral `CathedralGem` structure built on the `cathedral` map
  feature, `never` breakable, so `BreakabilityStep` blocks every hit. `DamagePipeline` announces a
  blocked hit (`damage-blocked`); `CathedralGemSystem` answers each one that has an attacker by
  landing `CATHEDRAL_GEM`'s statuses on that unit as environment damage (the gem is no team's, so it
  hurts neutrals too): a stun and its tick damage. A touch strikes nobody (DEC-346): the gem blocks
  movement instead, through an unbreakable plinth of the gem's own radius under it (a `cathedral`
  map object, built by `CathedralInteriorBuilder`), so collision and the lane paths go round it.
  A death by the gem's statuses counts for the victim's last enemy damager within the assist
  window, or nobody (DEC-346): `KillCredit`, called by `DamagePipeline` before `entity-died`, so
  every reader of the killer agrees; the last enemy hit is the hashed `LastEnemyHit` component.
  Weapons reach the gem today, and the player's aim picks the gem before the plinth (`findGemAt`
  before `findMapObjectAt`). The projectile PR (#148) stops a shot on static shapes: whichever of
  #132 and #148 merges second must let a shot aimed at the gem reach the gem's circle before the
  plinth around it (and make a stray shot strike it, DEC-292: contact "by accident" strikes).
  Bots and minions never pick the gem as a target: perception sees only units, and a lane's
  objectives are playable-team structures only (`LaneStructures`). The gem's content id is
  `cathedral`, because `spawnStructures` builds one structure per map feature, matched by the
  feature's definition id; the planned `Cathedral` building (§1) cannot share that id, so its PR
  changes the spawn link (or renames the gem's id, which no save stores yet, ADR 0023). Its
  `CathedralGemState` (the Cathedral's holder from `capture-point-owner-changed`, and its glow) is
  in the snapshot, and `CathedralGemView` draws it in the holder's colour (DEC-291). To find the
  holder, the gem system takes the capture zone whose area covers the gem's position; the next PR
  that changes the gem matches the zone by its `MapFeatureLink` instead (DEC-403). The gem system
  is off in a Duel until the follow-up PR builds the owner's Duel design (DEC-346). The `Cathedral`
  building is not an entity yet: its `Spawner` and `Aura` (§1, §6), and the gem's look over time
  are not built.
- **Gem eruption and the Greater Boss (2026-11-22, `feat/cathedral-eruption-boss`).** The
  `summon-greater-boss` timeline action (12 §3) erupts the gem at mid-game. On the next tick, each in its own
  pass after `greater-boss-summoned` (03 §Events), `SpawnSystem` fills the Greater Boss's post and
  `CathedralGemSystem` removes the gem entity (`despawned`); its plinth is the map object the
  gem carries (`carriedObjectId`), so it is destroyed with the gem and collision, the path grid
  and the lane fields reopen there (§10). Earlier on that tick, with the other damage systems,
  `GemEruptionSystem` kills every unit standing in the capture zone the gem stands in, Legends
  too, as environment damage that credits no one (DEC-371 "BOSS guards").
  Interim for the Cathedral's `Spawner` (§1, §6): the boss is a guard of the Cathedral capture
  zone's guard plan (`content/structures/guardPlans.ts`, `cathedral-capture-point`), one post at
  the zone's centre with `activation: { at: 'gem-eruption' }` (posts that `GuardRoster.activate`
  fills for the summoned `bossId`) and `respawn: never`; `SpawnSystem` then emits
  `boss-summoned`. Its leash is balancing.md's 25 m centre zone (`GUARD_LEASH.greaterBossZone`).
  The boss is a neutral `heavy-mob` definition (`content/mobs/greaterBoss.ts`) on
  `BossController` with six moves, not doc 04's `GreaterBoss` class (11's implementation status),
  built by #160 and #164 (DEC-370); its guard post spawns it and its circle is the boss's zone,
  but it has no movement strategy, so `PathingSystem` does not steer it to the post. It locks the
  Cathedral's capture while it lives (`ZONE_LOCKING_MOBS`, DEC-371 E4), so no checkpoint is
  reached and no defenders come. Its health and hit are multiples of the shared
  `refHealth(level)` and its movement and reach the shared `HEAVY_MOB_BASE`
  (`content/mobs/bossReference.ts`, DEC-371 E6), as the capture point boss's. Minions deal it a
  quarter of their hit (`BOSS_MINION_DAMAGE_TAKEN`); its kill lifts the killer's team 2.5 levels
  and the last hitter 5 (DEC-237, DEC-371 E8, DEC-416, `XP_SOURCES.teamKills`). The blast kills
  every unit with no kill credit and the cut-scene's reach is 50 m (DEC-415). Every move number
  is `TUNE`; the questions are in `INBOX.md` (the Greater Boss items). In a Duel the action does
  nothing (DEC-36), so the gem stays and no boss comes.

**2026-11-09 (`feat/bosses-p3`, corner camp boss, interim; updated 2026-11-17).** DEC-236
approves corner camps for Phase 3, with the corner boss on `GuardController` as an interim
stand-in until it moves to the `Boss` family with `BossController` in Phase 3 sprint 3.6.
`corner-camp` is a `Camp` structure definition like the forest camps (rule `never`, circle radius
1 `TUNE`), and its guard plan `corner-camp` (`content/structures/guardPlans.ts`) spawns one
`corner-boss` at match start: a `heavy-mob` with the MiniBoss row's stats from `balancing.md`,
held over the camp's ring by `GuardController` and respawned 5 minutes after it dies (DEC-12).
Its kill pays every Legend of the killer's team, at most 2 levels each (DEC-237,
`XP_SOURCES.teamKills`). Not built yet: the `MiniBoss` entity and its `BossController` moves, the
MiniBoss row's 5%/s regeneration and its 25% cut to damage from minions, the support units, the
crystal, the heavy side wave on a kill and the GreaterBoss buffs. The camp's ring is core content
(`CORNER_CAMP_RING`, `content/structures/cornerCampRing.ts`): the guard plan's leash and post gap,
the boss's acquisition and vision radius (the ring's diameter, so from any post it sees an enemy
anywhere in the ring) and the ring the client draws all derive from it. Gap until sprint 3.6: the
boss sees the whole ring but cannot always reach it. Its `leashed-chase` movement steers straight
and stops on the camp's own objects, so a Legend standing behind the camp is safe.

## Related

- [04 Entity architecture](./04-entity-architecture.md)
- [06 Map and minimap](./06-map-and-minimap.md)
- [10 Physics](./10-physics.md) (colliders, swept tests, `unbreakable` semantics)
- [11 Game AI](./11-game-ai.md) (`GuardController`, `TurretController`)
- [12 Game story and match director](./12-game-story-and-match-director.md) (timeline, bosses)
- [15 Diagnostics and runtime testing](./15-diagnostics-and-runtime-testing.md)
- [17 Extension recipes](./17-extension-recipes.md)
- [Reference: structures and defences](../reference/game-design/03-structures-and-defenses.md)
- [Reference: objectives, capture points and bosses](../reference/game-design/04-objectives-capture-points-and-bosses.md)
