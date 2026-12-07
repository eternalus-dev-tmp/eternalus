---
title: Entity architecture
description: The entity families, the Entity base class and its lifecycle hooks, the component and strategy catalogues, Type Object definitions, the factory and registry, hordes, the team-as-property decision and a worked example of adding a Legend class; read this before adding any entity, component or strategy.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-11-27
tags: [architecture, entities, components, strategies, type-object, factory]
paths:
  [
    'packages/core/src/entities/**',
    'packages/core/src/components/**',
    'packages/core/src/content/**',
    'packages/core/src/systems/{OutOfCombatHealing,HealingZones}*',
  ]
related:
  [
    'docs/architecture/03-game-model.md',
    'docs/architecture/05-abilities-weapons-and-loadouts.md',
    'docs/architecture/17-extension-recipes.md',
    'docs/decisions/0026-ability-framework.md',
  ]
---

# Entity architecture

**Purpose.** Read this before you add or change anything that lives in a match: a Legend, mob,
boss, structure, zone, obstacle or projectile, a component, a strategy or a content definition.
It fixes the family tree (decided, D4/D10/D11, ADR 0006), the `Entity` base class, what goes in a
component versus a strategy versus a definition, and the one registry that knows concrete classes.
The litmus test for every design here: **a new idea is a new class plus a content entry plus one
registry line; nothing else changes.** All code is a **sketch**.

## 1. The family tree

Shallow inheritance for taxonomy (at most three levels below `Entity`), components for state,
strategies for behaviour that varies by kind, systems for per-tick logic, Type Object definitions
for data. This is the EC hybrid of 0 A.D., OpenRA and Excalibur, not a data-oriented ECS (research
[§2](../research/game-architecture-and-performance-research.md#2-oop-entity-hierarchies-vs-ecs-vs-hybrid)).

```mermaid
classDiagram
  class Entity { <<abstract>> +id +kind +family +definitionId }
  class Unit { <<abstract>> }
  class Legend { <<abstract>> }
  class Mob { <<abstract>> }
  class Boss { <<abstract>> }
  class Structure { <<abstract>> }
  class Zone { <<abstract>> }
  Entity <|-- Unit
  Entity <|-- Structure
  Entity <|-- Zone
  Entity <|-- Obstacle
  Entity <|-- Projectile
  Unit <|-- Legend
  Unit <|-- Mob
  Unit <|-- Boss
  Legend <|-- Warrior
  Legend <|-- Sentinel
  Legend <|-- Magus
  Mob <|-- LightMob
  Mob <|-- MediumMob
  Mob <|-- HeavyMob
  Boss <|-- MiniBoss
  Boss <|-- GreaterBoss
  Structure <|-- Stronghold
  Structure <|-- SpawnerTower
  Structure <|-- BuffTower
  Structure <|-- WallSegment
  Structure <|-- Gate
  Structure <|-- Turret
  Structure <|-- Camp
  Structure <|-- Cathedral
  Zone <|-- CapturePoint
```

| Family (abstract)       | Concrete kinds (`EntityKind`)                                                                                                             | Installs                                                                                                                                                           | Owned per tick by                                               | Status                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- | -------------------------------------------------------- |
| `Unit`                  | (abstract: mobile things)                                                                                                                 | `Transform`, `Health`, `Movement`, `Combat`, `Team`, `Collider` (circle), `StatusEffects`, `Vision`, `Carry`                                                       | `MovementSystem`, `CollisionSystem`, `CombatSystem`             | MVP                                                      |
| `Legend`                | `warrior` (display name in content, DEC-48), `sentinel`, `magus`; `harbinger` reserved (shown as a locked selection card, DEC-48, DEC-59) | plus `Abilities` (3 + ultimate + 2 gadget slots), `Loadout`, `Progression`                                                                                         | `AbilitySystem`, `ProgressionSystem`, controllers               | MVP; `harbinger` **post-MVP** (D12)                      |
| `Mob`                   | `light-mob`, `medium-mob`, `heavy-mob`                                                                                                    | `Unit` set; belongs to a `Horde` or a `Spawner`; `team` may be `neutral`                                                                                           | `HordeSystem`, `PathingSystem`, `MinionController`              | MVP                                                      |
| `Boss`                  | `mini-boss`, `greater-boss` (the Eternal)                                                                                                 | `Unit` set with a multi-move FSM in `BossController`; zone-restricted                                                                                              | `BossController`                                                | MVP-if-time (mini-boss), MVP-if-time (greater boss)      |
| `Structure`             | `stronghold`, `spawner-tower`, `buff-tower`, `wall-segment`, `gate`, `turret`, `camp`, `cathedral`, `cathedral-gem`                       | `Transform`, `Health` (layered shield bars), `Team`, `Collider` (polygon footprint); `Spawner`, `Vision` as needed; `MapFeatureLink` when built from a map feature | `StructureSystem`, `SpawnSystem`, `TurretController`            | MVP (turrets, camps MVP; corner camps MVP-if-time)       |
| `Zone`                  | `capture-point`                                                                                                                           | `ZoneArea`, `Transform`, `Capturable`, `Team`; `MapFeatureLink` when built from a map feature; no `Collider`                                                       | `CaptureSystem`                                                 | MVP                                                      |
| `Obstacle` (concrete)   | `obstacle` with data-driven `kind`: tree, rock, bridge-segment                                                                            | `Transform`, `Collider`, optional `Health` (breakable), carry weight                                                                                               | `StructureSystem` (breakability), `Carry` via `PickUpStrategy`  | MVP (static); felling, burning, throwing **MVP-if-time** |
| `Projectile` (concrete) | `projectile`                                                                                                                              | `Transform`, `Movement`, `Collider`, `Team`, `ProjectileFlight`; `ProjectilePayload` (added by the firing attack); not pooled (§11)                                | `MovementSystem`, `ProjectileSystem` (sweep and impact, 05 §10) | MVP                                                      |

Subclasses exist only where an instance genuinely needs different lifecycle code (a Legend levels
up and respawns; a Mob despawns with its horde; a Structure never moves). Everything tunable is a
definition field; everything swappable is a strategy chosen by a definition field.

## 2. The `Entity` base class

```ts
// Sketch: packages/core/src/entities/Entity.ts
export abstract class Entity {
  public readonly id: EntityId;
  public readonly definitionId: string;
  public abstract readonly kind: EntityKind; // concrete class id; the EntityRegistry key
  public abstract readonly family: EntityFamily; // 'legend' | 'mob' | 'boss' | 'structure' | 'zone' | 'obstacle' | 'projectile'
  protected readonly components = new ComponentSet(); // this entity's component registry

  /** Template Method: the order is fixed here; subclasses fill in the hooks. Called once by EntityFactory. */
  public spawn(ctx: SpawnContext): void {
    this.attachComponents(ctx); // required: install this family's components from the definition
    this.onSpawn(ctx); // optional: small per-class setup (initial aether, formation slot)
    ctx.events.emit('entity-spawned', { entityId: this.id, kind: this.kind, team: this.team });
  }

  /** Called by DeathSystem only, always with a cause. */
  public retire(cause: RemovalCause, ctx: RemoveContext): void {
    this.onRemove(cause, ctx);
    this.components.clear(); // pooled entities drop their references here
  }

  public get<T extends Component>(type: ComponentType<T>): T; // missing component = bug, throws
  public find<T extends Component>(type: ComponentType<T>): T | undefined;
  public has(type: ComponentType<Component>): boolean;

  protected abstract attachComponents(ctx: SpawnContext): void;
  protected onSpawn(_ctx: SpawnContext): void {}
  protected onRemove(_cause: RemovalCause, _ctx: RemoveContext): void {}
}
```

There is deliberately **no `onTick` hook**. Systems own per-tick logic and iterate components in
a fixed order (Update Method at system level, research §2); entities own data and the small
invariants that guard it. If a class seems to need its own per-tick code, it needs a component
and a system instead. Recommendation: keep it that way until profiling or a real case argues
otherwise, then decide by ADR.

`ComponentSet` is a per-entity map from component type to instance; it is not one of the global
registries. Components are looked up by class (`entity.get(Health)`), never by string.

## 3. Components: data plus invariants

Components are classes with private state and methods; systems call the methods, never poke the
fields. Each component guards its own invariants so a bug shows up where it happens.

`Transform` also owns the facing rules (DEC-192). The facing is a unit vector. Until its first move
or attack, a unit faces toward the enemy Stronghold, and a tower guard (the Stronghold's too, doc
[18](18-minion-system.md)'s entity legend) faces out from the centre of its home, on guard
(DEC-216 (6)). A camp mob faces out from the camp centre (DEC-220 (2)). The spawn gives this start
facing in its `Placement` (`facing`): `MatchWorld.startFacing` decides "toward the enemy Stronghold"
for every spawn path, and the guard roster faces each guard along its post (`guardOutward`). A guard
back at its post with nothing to chase, after a chase or a leash return, turns to face outward
again, on guard (DEC-220 (3), `PathingSystem`); a stunned guard does not turn (DEC-216 (7)).
An entity given no start facing (a neutral unit that
is no guard, a match without a map, a structure) starts as `INITIAL_FACING`
(`Transform.constants.ts`). The facing follows the direction of the velocity (`MovementSystem`):
the unit's own walking. Forced motion (a dash or a knock-back) moves it and does not turn it
(DEC-264). A
unit with an attack target in reach faces the target instead, as `CombatSystem` runs after
`MovementSystem`, unless a status stops its attacks (`cannot-attack`). It faces the spot where it
deals damage: the point attack reach is measured to (`ReachQuery.aimPointOf`), which is the point
of a building's outline nearest the unit, not the building's centre, and a unit target's centre
(DEC-216 (11)). A unit inside a building's outline faces the building's centre instead (DEC-220
(1)). Its aim point is where it stands: it is in reach, and a chase holds there (DEC-234). A
fort's court is outside every outline (its walls and keep), so a unit in the court faces the spot
it damages (DEC-226). `ReachQuery.facingPointOf` holds this facing rule on top of the one aim
rule that reach and chase share. A zero direction, and a point equal to the unit's own position, keep the facing. Core
turns at once. The client blends the facing between two ticks ([08 §8](08-game-engine.md)). The
invariant `finite-transforms` checks the position and the facing
([15 §3](15-diagnostics-and-runtime-testing.md)).

| Component        | Encapsulated state                                                                                                                     | Invariants it guards                                                                                                                                                                                                                                                                                                                                            | Key methods                                                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `Transform`      | `position: Vec2`, `facing`, `radius`                                                                                                   | position finite; facing is a unit vector                                                                                                                                                                                                                                                                                                                        | `moveBy`, `moveTo`, `face(direction)`, `lookAt(point)`                                                                                |
| `Health`         | `base`, `current`, `shieldBars: ShieldBar[]` (one per living allied `BuffTower`)                                                       | `0 <= current <= base`; bars drain before base; bar count ≤ towers alive                                                                                                                                                                                                                                                                                        | `applyDamage(amount, source)`, `heal`, `addShieldBar(sourceId, max)`, `removeShieldBar(sourceId)`                                     |
| `Movement`       | `speed`, `maxSpeed`, `acceleration`, `mass`, `velocity: Vec2`                                                                          | `0 <= speed <= maxSpeed`; mass > 0                                                                                                                                                                                                                                                                                                                              | `accelerateToward`, `applyImpulse` (knockback), `stop`                                                                                |
| `Combat`         | `weaponId`, `attackStrategy`, `targetingStrategy`, `targetId`, `aimPoint`, `cooldownTicks`, the hit record (`hitIds`, `hitsUntilTick`) | cooldown never negative; a target or an aim point, never both (DEC-319); the hit record keeps only the last attack's bodies (DEC-322 (2))                                                                                                                                                                                                                       | `canAttack(tick)`, `setTarget`, `beginAttack`, `recordHits`, `hitsAt(tick)`                                                           |
| `Abilities`      | `slots: Record<AbilitySlot, AbilityRuntime>`                                                                                           | one runtime per slot                                                                                                                                                                                                                                                                                                                                            | `runtime(slot)`, `forEachReady`                                                                                                       |
| `Progression`    | `xp`, `level`, `curveId`                                                                                                               | level never decreases; xp ≥ 0                                                                                                                                                                                                                                                                                                                                   | `addXp(amount) → levelsGained`                                                                                                        |
| `Team`           | `team: Team` (type from `teams/teams.types.ts`)                                                                                        | transitions emit `team-changed`                                                                                                                                                                                                                                                                                                                                 | `setTeam(next, cause)`, `isAlly(other)`, `isEnemy(other)`                                                                             |
| `Collider`       | `shape: Circle \| ConvexPolygon`, `layer`, `isSolid`                                                                                   | shape convex                                                                                                                                                                                                                                                                                                                                                    | `bounds()`                                                                                                                            |
| `StatusEffects`  | `active: StatusEffectRuntime[]`                                                                                                        | stacks ≤ `maxStacks`; no duplicates when `stacking: 'refresh'`                                                                                                                                                                                                                                                                                                  | `apply(definition, sourceId, tick)`, `expire`, `has(flag)`                                                                            |
| `Carry`          | `carriedId: EntityId \| null`, `maxWeight`, `pickUpStrategy`                                                                           | carried entity exists and is carryable                                                                                                                                                                                                                                                                                                                          | `canCarry(target)`, `pickUp`, `release`                                                                                               |
| `Loadout`        | the resolved `Loadout` (weapons, artifacts, abilities, varieties)                                                                      | validated against content on set                                                                                                                                                                                                                                                                                                                                | `apply(loadout)`                                                                                                                      |
| `Vision`         | `radius`, `revealedUntilTick`                                                                                                          | radius ≥ 0                                                                                                                                                                                                                                                                                                                                                      | `canSee(target)`                                                                                                                      |
| `Spawner`        | `spawnTableId`, `intervalTicks`, `nextSpawnTick`, `guardIds`                                                                           | next spawn ≥ current tick                                                                                                                                                                                                                                                                                                                                       | `isDue(tick)`, `schedule(tick)`                                                                                                       |
| `Capturable`     | `owner`, `progress`, `checkpoint`, `lockedBy`, `presence`, each side's reached checkpoint                                              | `-1 <= progress <= 1`; `0 <= checkpoint <= ` the configured count (checked by `CaptureProgressBoundsInvariant`)                                                                                                                                                                                                                                                 | `setProgress`, `setOwner` (clears the checkpoints each side reached), `setPresence`, `markReached`                                    |
| `CombatHitbox`   | a big boss's local body outline and head outline (`BodyShape`, static definition data, DEC-381)                                        | each of at least 3 finite corners, every head corner inside the outline (`BodyShapeRule` at load; corners again on construction); mirrored only by `facing.x`, as the side-view art is; never hashed                                                                                                                                                            | `polygonAt(position, facing)`, `isHeadShot(origin, impactPoint, position, facing)`, `isBehind(point, position, facing, cosHalfAngle)` |
| `ZoneArea`       | `polygons` (the building's floor, world units)                                                                                         | at least one polygon of at least 3 finite points                                                                                                                                                                                                                                                                                                                | `contains(point)`, `reachFrom(center)`                                                                                                |
| `MapFeatureLink` | `featureId` (`MapFeature.id`)                                                                                                          | set once at spawn by `EntityFactory`, never changed; setup data the replay carries, so not hashed; one feature may back several entities (a zone and a structure, DEC-233), so a consumer selects by feature id and by the group it reads; that at most one of them carries each group is a world rule, checked by `map-feature-groups-unique` (15 §3, DEC-252) | none (the snapshot reads `featureId`)                                                                                                 |
| `Summoned`       | `ownerId` (the caster that placed the body: a Shield Wall, 05 §3 `summon`, DEC-382)                                                    | fixed at placing; added before the body joins the match                                                                                                                                                                                                                                                                                                         | none (read-only)                                                                                                                      |

Cross-component calls go through the entity (`entity.get(Team)`), not through a global lookup.
Pairs that are always used together (`Combat` and `Movement`) may hold a direct reference,
following West's warning about manager-mediated calls (research §2).

## 4. Strategies: behaviour that varies by kind

A strategy is a stateless, shared object selected by a definition field and resolved through the
`StrategyRegistry` at spawn. Systems call the interface; they never branch on `kind`.

| Interface           | Contract                                           | MVP implementations                                                                                                                                                                                                                                          | Selected by                                                     |
| ------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| `TargetingStrategy` | `selectTarget(self, perception): EntityId \| null` | `NearestEnemyTargetingStrategy`, `CommandedTargetingStrategy` (player picks); minions and guards rank targets in their controllers ([18](18-minion-system.md) §6.1), and turrets in `TurretController` by their profile ([11](11-game-ai.md) §4.5, DEC-335)  | `definition.targeting`                                          |
| `AttackStrategy`    | `attack(attacker, aim, attack, ctx): void`         | `MeleeAttackStrategy` (one target, mobs), `MeleeSweepAttackStrategy` (a weapon's swing, DEC-184), `RangedProjectileAttackStrategy`, `BeamAttackStrategy` (Death Ray, MVP-if-time)                                                                            | `weapon.attack`                                                 |
| `MovementStrategy`  | `desiredVelocity(self, ctx): Vec2`                 | `LaneFollowMovementStrategy` (hordes, flow-field target; [18-minion-system](18-minion-system.md) §5), `SeekArriveMovementStrategy`, `LeashedChaseMovementStrategy` (camps, tower guards), `DirectedMovementStrategy` (Legends), `StationaryMovementStrategy` | `definition.movementStrategy` (speed profile `movementProfile`) |
| `PickUpStrategy`    | `canPickUp(self, target)`, `pickUp`, `throw`       | `LightPickUpStrategy` (Warrior), `GrabPickUpStrategy` (Sentinel, applies crushed), `LevitatePickUpStrategy` (Magus); `GraspPickUpStrategy` **post-MVP**                                                                                                      | `definition.pickUp`                                             |

Strategies use the seeded `Rng` from the context and vectors only (no angles), so they stay
deterministic. Adding a strategy is a class and a `defaultStrategyRegistry.ts` line.

## 5. Type Object definitions

Every kind is described by an immutable definition in `content/`, keyed by a kebab-case id and
validated at load. Definitions support single-parent data inheritance (`extends`) resolved
copy-down by `ContentCatalogue` so the runtime never walks a chain (research §9).

```ts
// Sketch: packages/core/src/content/EntityDefinition.types.ts
export type EntityDefinitionBase = {
  readonly id: string; // kebab-case content id (17 R26)
  readonly kind: EntityKind; // which concrete class builds it
  readonly displayName: string; // the name players see; lives here, not in code
  readonly extends?: string; // single parent, same family
  readonly sprite: SpriteRef;
  readonly minimapGlyph?: MinimapGlyph; // 06 §8; the map layers draw it; units' markers are on their EntityView
};

export type LegendDefinition = EntityDefinitionBase & {
  readonly kind: LegendKind;
  readonly stats: UnitStats; // health, aether, radius, movement { speed, maxSpeed, acceleration, mass }
  readonly abilityPool: readonly AbilityId[]; // every ability and ultimate of the class (DEC-198; ADR 0026)
  readonly defaultKit: AbilityKit; // three abilities and the ultimate; a spec may carry its own kit (DEC-198, DEC-199)
  readonly passiveId: AbilityId | null;
  readonly defaultActionId: AbilityId | null; // Magus: 'revive'
  readonly pickUp: PickUpStrategyId;
  readonly uniqueWeaponId: WeaponId;
  readonly allowedArtifactIds: readonly ArtifactId[];
  readonly defaultLoadout: LoadoutTemplate;
};
```

| Definition            | Distinctive fields                                                                                                                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MobDefinition`       | `weightClass`, `stats`, `movementStrategy`, `movementProfile`, `targeting`, `attack`, `aggro` (acquisition range, leash ticks, aggro cooldown, priority order, as data), `xpValue`, `strengthByDistance` curve id |
| `BossDefinition`      | `stats`, `moves: BossMoveDefinition[]` (FSM states with ability ids and transition rules), `zoneRestriction`, `rewards` (team XP, permanent buff id, final-hit item, MVP-if-time)                                 |
| `StructureDefinition` | `footprint` (convex polygon), `baseHealth`, `shieldPerBuffTower` (`TUNE` 1.25 spawner / 1.5 buff / 2.0 wall, game doc), `breakableWhen` rule id, `spawnTable?`, `aura?`, `turret?`, `guards?`                     |
| `ObstacleDefinition`  | `kind` (tree, rock, bridge-segment), `breakable`, `health?`, `weight` (which `PickUpStrategy` may lift it), `blocksPathing`, `fallDamage?` (MVP-if-time)                                                          |

Definitions are Flyweights: shared, immutable, referenced by id from state
([03-game-model.md](03-game-model.md) §11).

**Out-of-combat healing (DEC-188, DEC-215, DEC-225).** One content record, `OUT_OF_COMBAT_HEALING` in
`content/healing/`, holds the flat base rate for every Legend and mob, the delay before healing
starts and the structure bonuses, keyed by structure kind. Its two times, the delay and the
structure quiet time, are seconds in content and its rates are per second; `loadOutOfCombatHealing`
turns them into ticks and rates per tick once, at load (DEC-241, DEC-262), so the system sees only ticks. The last tick an entity fought lives in
its `CombatClock` component: the system adds it on the entity's first `damage-applied`, as attacker
or target, and `StateHasher` hashes it only when it is present. Each bonus names a zone shape
(`HealingZoneShape`); `systems/HealingZones.ts` resolves it with one strategy per shape: `fort-box`,
the box round a lane tower's fort walls, and `stronghold-interior`, the ground inside the team's
shield without the shield's own walls, gates and turrets. A unit is in a zone when its centre point
is, the same rule as the capture zones (DEC-225). Two zones never overlap: that is a property of the generated maps, checked by a test over them,
not a case the code resolves. A new zone shape is a union member and one strategy; a per-class rate
replaces the flat rate with a lookup by definition id.

**Validation (DEC-22).** `loadDefaultContent()` builds the catalogues and runs `ContentValidator`
once, at load, never at import time. The validator knows no rule in particular: each rule is a
class with `check(definition, content): readonly string[]`, so a rule sees the whole catalogue and
can check the ids a definition names (dangling references), and the validator reports every
broken rule at once in one `ContentValidationError`. The rules are listed in one file,
`content/defaultContentRules.ts` (`createDefaultContentRules()`); a new rule is a class and one
line there.
`loadDisplayContent()` validates the display-only families (Legends, Legend specs and the locked
classes) and the bot roster, setup data, through the same `ContentValidator`; the rules that need
the Legend catalogue come from `createLegendSpecRules(legends)` (ADR 0018) and
`createBotRosterRules(legends)` (DEC-61).

## 6. `EntityFactory` and `EntityRegistry`

```ts
// Sketch: packages/core/src/entities/EntityRegistry.ts
export class EntityRegistry {
  public register<K extends EntityKind>(kind: K, factory: EntityFactoryFn<K>): void; // throws on duplicates
  public create(kind: EntityKind, id: EntityId, definition: EntityDefinition): Entity;
}

// Sketch: packages/core/src/entities/defaultEntityRegistry.ts — the ONLY file that names concrete classes
export function createDefaultEntityRegistry(): EntityRegistry {
  const registry = new EntityRegistry();
  registry.register('<kind>', (id, def) => new <Class>(id, def)); // one line per Legend class
  registry.register('light-mob', (id, def) => new LightMob(id, def));
  // ... one line per concrete kind
  return registry;
}
```

`EntityFactory.spawn(definitionId, params, ctx)` looks the definition up in the `ContentCatalogue`,
asks the registry for `definition.kind`, takes a fresh id from `IdGenerator` (or a pooled instance
for projectiles), runs `entity.spawn(ctx)` and adds it to the `EntityStore`. A placement that
names a map feature gets its `MapFeatureLink` here, whatever the family (DEC-252). Systems, controllers
and `applyCommand` only ever call the factory; `new Warrior(...)` appears in exactly one file.
That is the OCP in one sentence: a new kind touches the registry file and nothing that consumes
entities.

## 7. `Horde`, the composite

A horde is **not** an entity: it is a Composite of Mob ids kept as plain data in `GameState` and
managed by `HordeSystem`. Its record, formation, lifecycle and movement are owned by
[18-minion-system](18-minion-system.md) §4. Spelling is **horde** everywhere in our code and docs.

## 8. Team is a property, not a class (D10)

The requirements doc sketches a `NeutralEntity` branch (camps, bosses). We deviate, deliberately:
`Team` is a component holding `'light' | 'dark' | 'neutral'`, because team membership changes at
runtime. A Magus revives fallen entities "to fight for their team", a minion that kills a Legend
ascends, a capture point changes owner, and a developer-menu command may re-team a unit. A class
cannot change its base class; a component can change its value and emit `team-changed`. Camps
are `Camp` structures (neutral spawners) and bosses are `Boss` units with `team: 'neutral'`;
"neutral" queries are a filter on `Team`, not an `instanceof`. Nothing is lost: every place the
old design would have said `NeutralEntity` now says `team === 'neutral'`.

## 9. Sub-classes and specialisations (D11)

Sub-classes (Legends) are MVP (ADR 0018), each as `LegendSpecDefinition` data (stat modifiers,
ability overrides, pick-up strategy, skin) that the existing class consumes; no new code class. The
spec data names the Legend's passive (`passiveId`, one of its class's `passiveOptions`; `null` =
the class's `defaultPassiveId`; DEC-330, DEC-361). The
roster is content (the specs in `packages/core/src/content/legends/specs/` and the class files
beside them), never copied into a doc. The player already picks a Legend at character select as
display and setup data (DEC-49); its gameplay is MVP scope, and the phase that builds it is open
(`INBOX.md` HC-Q17). Only unique behaviour earns a class, and note the depth budget:
`Entity → Unit → Legend → Warrior` already uses the three levels, so a sub-class class extending
`Warrior` is forbidden. A behaviour-unique specialisation becomes a **sibling** concrete kind under
`Legend` (`<Name> extends Legend`) whose definition `extends` its class's id for its data; shared
behaviour is reached through strategies and components, never through a fourth inheritance level.

## 10. Renaming is cheap by rule

Display names live in content (each definition's `displayName`), so a rename the players see is a
one-line content change. Renaming the class is a file rename plus the imports and the `extends`
clause of its subclasses (an IDE refactor), exactly as the requirements doc asks. The content
**id** (`'warrior'`) is the one thing that does not change once a save or a release stores it,
because replays, loadouts and match history reference it; if the team ever insists, that is a
persistence migration (Recommendation: do not). No saves or release exist yet (ADR 0023): until
they do, renaming an id is a content refactor, and a reference it misses must fail the checks (a
test or the boot-time content validation), never silently.

## 11. Object pooling

Projectiles are not pooled (DEC-309): each shot is a new `Projectile` made by `EntityFactory` and
removed with cause `consumed` when it ends. Measure first, as DEC-94 did for event payloads: an
`Entity` id cannot change, spawning rebuilds every component, and each shot makes event objects
that stay unpooled, so a pool cannot make a shot garbage-free. Extension point: if the performance
soak test (NFR-023) shows pauses from projectiles, a `ProjectilePool` (Object Pool, research §6)
keeps fixed-size arrays of `Projectile` instances: `acquire()` resets every field and assigns a
fresh `EntityId`, `release()` nulls references so a pooled object keeps nothing alive, and pooled
projectiles still flow through `EntityFactory` and the `EntityStore`. Particles are client-side
(views) and pooled there; mobs may be pooled later if profiling shows spawn churn.

## 12. Worked example: adding a fourth Legend class

`harbinger` (shown locked, its display name in content, DEC-48, DEC-59;
post-MVP) needs a unique movement layer, so it is a class, not data.

| Step | File                                                                                                    | Change                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 1    | `packages/core/src/content/legends/flying.ts`                                                           | `FLYING: LegendDefinition` with `kind: 'flying'`, stats, ability ids, pick-up `'grasp'`    |
| 2    | `packages/core/src/content/legends/legendCatalogue.ts`                                                  | one line: `flying: FLYING`                                                                 |
| 3    | `packages/core/src/content/abilities/eagleEye.ts`, `firestorm.ts` + catalogue lines                     | the class's abilities (data; new effect classes only if an effect kind is missing)         |
| 4    | `packages/core/src/entities/legends/Flying.ts` (+ `.test.ts`)                                           | `class Flying extends Legend` overriding `attachComponents` to add an `Altitude` component |
| 5    | `packages/core/src/entities/strategies/AirborneMovementStrategy.ts` + `defaultStrategyRegistry.ts` line | the unique behaviour                                                                       |
| 6    | `packages/core/src/entities/defaultEntityRegistry.ts`                                                   | one line: `registry.register('flying', (id, def) => new Flying(id, def))`                  |
| 7    | `apps/client/src/data/resources/AssetManifest.ts`                                                       | sprite entries referenced by `FLYING.sprite`                                               |
| 8    | `docs/reference/game-design/01-classes-and-subclasses.md`, changelog                                    | status update                                                                              |

Untouched: every system, every other class, `LoadoutScreen` (lists classes from the catalogue),
`LegendView` (draws by `definitionId`), the minimap, keybindings, the store. The content
validation test and the replay fixtures pass unchanged. The `new-entity` skill walks these steps.

## 13. Implementation status

Sprint 1.2 (PR #14) implements §1–§3, §5 and §6 with these interim differences, each closed by the
session or phase named:

- `Entity`, `Unit`, `Legend` and `Mob` keep the sprint 1 API (`installComponents`, `onRetire`,
  `addComponent`/`getComponent`/`findComponent`/`hasComponent`, `family` as a string) because the
  simulation kernel (PR #13) builds on it. Every family reads its spawn context through
  `SpawnContextReader`, which checks it at runtime because `spawn` takes `unknown`.
- Units install `Transform`, `Health`, `Movement`, `TeamMembership`, a circle `Collider` and
  `Vision`, plus `Combat` when the definition has an `attack` (sprint 2.2, PR #34); `StatusEffects`
  and `Carry` arrive with their systems (Phase 2–3).
- `Combat` (sprint 2.2) holds `attack` (the definition's `UnitAttack`: `strategy`, `damage`,
  `reach`, `interval`, authored in seconds and loaded as ticks), `targetId` and `readyAtTick`, with
  `canAttack(tick)`, `setTarget` and `beginAttack`. Until weapons land (05 §10) the attack lives on
  the unit definition, not `weaponId`; `targetingStrategy` waits for the AI. `AttackStrategy` gets
  the attacker entity and a `DamageDealer` port in its context, because `entities/` may not import
  `combat/`; `defaultStrategyRegistry.ts` is a typed record per behaviour (`attack` today), so a
  missing id does not compile. The team
  component is `TeamMembership` because the type `Team` owns that name.
- Legends also install `Aether` (its own component, owner decision O1) and `Progression` (PR #31):
  `xp`, `level` and `curveId`, with `addXp(amount, curve)` taking the curve `ProgressionSystem`
  resolves from the injected catalogue. `Health` and `Aether` gained `raiseMax`, which raises only
  the cap; `ProgressionSystem` heals and refills by the raise while the Legend is alive (O3, O4).
- Legends also install `Abilities` (`feat/ability-framework`, 2026-11-13; ADR 0026 decision 1):
  seven `AbilitySlotRuntime`s in bar order, filled from the kit, with `slot(slot)`, `slots` and
  `hasPendingCast` in place of §3's `runtime` and `forEachReady`. The kit is the Legend spec's own
  `kit`, else the class's `defaultKit` (`content/legends/specs/kitOf.ts`); the spec comes from
  `RosterSlot.specId`, looked up in the spec source the `EntityFactory` passes in the spawn
  context next to the weapon source (`Simulation` injects `LEGEND_SPECS`), and a spec that does
  not exist or belongs to another class throws at spawn, as does a spec id with no spec source. This is the first piece of
  sub-class gameplay of §9 (HC-Q17); every shipped spec's `kit` is `null`. The ultimate is the
  kit's `ultimate`, not a separate `ultimateId`. `Aether` keeps its `base` capacity for
  `AetherRegenSystem` (05 §18). `Abilities` also holds the Legend's passive (`passiveOf`: the spec's `passiveId`,
  else the class's `defaultPassiveId`) and its due flag (05 §18).
- `MapFeatureLink` (§1, §3) is built (DEC-231): `EntityFactory` installs it from
  `Placement.mapFeatureId` (DEC-252), and `MapFeatureGroupsUniqueInvariant` checks that at most
  one entity of a feature carries each group (15 §3).
- Shipped kinds: the Legend classes of `LEGEND_KINDS` (`content/legends/legendKinds.ts`),
  `light-mob` (the training dummy only),
  `obstacle`, `projectile` and `capture-point` (PR #64). Other mobs are SCRUM-59; structures get
  concrete kinds in Phase 2 and 3.
- `Boss` and `MiniBoss` are not built (Phase 3 sprint 3.6). The capture point mini-boss is a
  `heavy-mob` until then; the interim is recorded in
  [18's implementation status note](18-minion-system.md#minion-system).

**Implementation status, 2026-11-20 (branch `feat/ranged-attacks`, PR 1; DEC-300).** Projectiles
spawn and land. `RangedProjectileAttackStrategy` creates each one through `EntityFactory`
(`AttackContext.factory`), and `ProjectileSystem` removes it with cause `consumed`. Each shot is
a new entity, with no pool (§11, signed off as DEC-309). Particles are unchanged.

**Implementation status, 2026-11-22 (branch `feat/zealot-weapon-swap`, PR 9; DEC-303).** Every
Legend installs `Loadout` (`components/Loadout.ts`), which holds only the weapon part of §3's
`Loadout`: the start weapon (the spec's, DEC-387, else the class's default), the spec's second
weapon or none, and which one is in hand, with `inHand`, `isSecondaryInHand` and `swap()`. The
artifacts are on `Abilities` (`gadget-1`, `gadget-2`), filled from the spec; the abilities and
varieties are not on it either. There is no
`apply(loadout)` and no check on set: no screen builds a loadout yet, and the spec rules check
the spec in `loadDisplayContent`, not at simulation boot (05 §18). `Combat` gains
`equip(attacks, weaponId)`, which the `swap-weapon` effect calls after `swap()`, so
`Combat.weaponId` is the weapon in hand. Only the Zealot has a second weapon
([05 §18](05-abilities-weapons-and-loadouts.md#18-implementation-status)).

**Implementation status, 2026-11-23 (branch `feat/sentinel-kit`, lane B PR 6; the Sentinel
kit).** `Transform.radius` is the built radius times a scale, and `Transform.resize` alone changes
the scale (Berserk's `size` stat, `systems/BodySizeSystem`). A unit definition may list
`statusImmunities`, the statuses the unit never gets (DEC-207); `StatusEffects` keeps the list.
The strategy registry has a `steering` key: one `StatusSteering` strategy per status `steering`
form (`FleeSourceSteeringStrategy` for Fear's `flee-source`, `CowerSteeringStrategy` for its
`cower`, DEC-382 (R3 D)). `entities/EntitySummoner` puts a
summoned body (a Shield Wall) into the match through the one `EntityFactory`, behind the
`Summoner` port in `state/`, as `ProjectileLauncher` does for shots. `entities/isCollisionMover`
is the one test of which units walls stop (DEC-363). Details:
[05 §18](05-abilities-weapons-and-loadouts.md#18-implementation-status), "Berserk", "Shield
Wall" and "Rip & Tear and Fear".

- Legends also install `Jump` (2026-11-27, DEC-390), which is not in the §3 table: the held jump
  key, the tick in the air, the height and the takeoff velocity. `JumpSystem` flies it and
  `LegendReset` clears it on a respawn.

## Related

- [03-game-model.md](03-game-model.md): `EntityStore`, events and snapshots the entities feed.
- [05-abilities-weapons-and-loadouts.md](05-abilities-weapons-and-loadouts.md): `Abilities`, `Loadout`, `Progression` in depth.
- [07-structures-obstacles-and-destructibles.md](07-structures-obstacles-and-destructibles.md): the `Structure` and `Obstacle` families in depth.
- [10-physics.md](10-physics.md): `Collider` shapes, `Movement` kinematics, swept projectiles.
- [11-game-ai.md](11-game-ai.md): the controllers that drive units.
- [17-extension-recipes.md](17-extension-recipes.md): recipes for every family, component and strategy.
- [../decisions/](../decisions/): ADR 0006, the entity-model decision record.
- Research: [game architecture §2, §6, §9](../research/game-architecture-and-performance-research.md).
