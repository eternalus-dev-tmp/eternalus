---
title: Abilities, weapons and loadouts
description: How abilities, ultimates, artifacts, weapons, status effects, loadouts and progression are built from content definitions plus a small set of effect and restriction strategies, and why adding any of them touches one content file, at most one class and one registry line; read this before touching abilities/, combat/, loadout/ or the ability and weapon content.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-11-27
tags: [architecture, abilities, weapons, artifacts, loadout, progression, status-effects, combat]
paths:
  [
    'packages/core/src/abilities/**',
    'packages/core/src/combat/**',
    'packages/core/src/loadout/**',
    'packages/core/src/content/abilities/**',
    'packages/core/src/content/weapons/**',
    'packages/core/src/content/progression/**',
    'packages/core/src/components/Progression.ts',
    'packages/core/src/systems/ProgressionSystem.ts',
    'packages/core/src/systems/TeamKillAwards*',
  ]
related:
  [
    'docs/architecture/03-game-model.md',
    'docs/architecture/04-entity-architecture.md',
    'docs/architecture/13-game-interface.md',
    'docs/architecture/17-extension-recipes.md',
    'docs/reference/game-design/06-abilities-and-progression.md',
    'docs/reference/game-design/07-weapons-and-artifacts.md',
    'docs/reference/game-design/08-loadout.md',
    'docs/reference/suggestions/more-abilities.md',
  ]
---

# Abilities, weapons and loadouts

**Purpose.** Read this before you add or change an ability, an ultimate, a variety, a restriction,
a status effect, a weapon, an artifact, a loadout slot or anything about XP and levels. It fixes
the `Ability` contract, the `AbilityDefinition` content shape, the `AbilityEffect` and
`AbilityRestriction` strategies, the per-slot `AbilityRuntime` (cooldown, aether, ultimate
charge), the status-effect and damage pipelines in `combat/`, weapons and artifacts as
definitions, the `Loadout` model with its validator, and `Progression`. The requirements doc's
own acceptance test governs every choice: "adding abilities, changing abilities, adding
restrictions to abilities should all be extremely simple". Everything below is a **sketch**; the
repo has no ability code yet.

## 1. Composition, not subclassing

No ability is a class. An ability is an immutable `AbilityDefinition` (Type Object) that lists
**effects** in order; each effect kind is one stateless `AbilityEffect` strategy resolved through
the `AbilityRegistry`. Varieties, restrictions, scaling and cooldowns are fields on the
definition. This is the research's "fixed set of pre-defined behaviours selected by data"
([research §2](../research/game-architecture-and-performance-research.md#2-oop-entity-hierarchies-vs-ecs-vs-hybrid),
Type Object) rather than the Subclass Sandbox the same section lists (`class Fireball extends
Ability { activate() }`): with a sandbox every ability is a class, every restriction an `if`
inside it and every variety a subclass of a subclass. With composition an ability that recombines
existing effects is **content only**, which is what the requirements ask for (OCP; SRP: an
effect class has one reason to change, a definition another).

```mermaid
flowchart LR
  DEF[AbilityDefinition in content/abilities] --> REG[AbilityRegistry.resolve]
  REG --> AB[Ability: cast steps bound to AbilityEffect instances]
  CMD[cast-ability command] --> APPLY[applyCommand: AbilityRuntime.canCast]
  APPLY --> SYS[AbilitySystem: pay aether, start cooldown, run steps]
  AB --> SYS
  SYS --> EFF[AbilityEffect.apply]
  EFF --> COMP[Health, Movement, StatusEffects, EntityFactory, DamagePipeline]
  SYS -->|ability-cast| EV[GameEvents]
```

One effect vocabulary, many consumers (DRY): abilities and ultimates, artifacts, weapon on-hit
lists, status-effect periodic ticks and boss moves (`BossMoveDefinition.effectId`,
[11-game-ai.md §4.6](11-game-ai.md#46-bosscontroller-miniboss-mvp-greaterboss-mvp-corner-camp-bosses-post-mvp))
all carry `AbilityEffectSpec[]` and run through the same registry.

## 2. `AbilityDefinition` (content)

```ts
// Sketch: packages/core/src/content/abilities/AbilityDefinition.types.ts
export type AbilitySlotKind = 'ability' | 'ultimate' | 'gadget' | 'default-action' | 'passive';
export type AbilityTargeting =
  | { readonly kind: 'self' }
  | { readonly kind: 'aimed'; readonly range: number } // a point from Aim, clamped to range
  | { readonly kind: 'target-unit'; readonly range: number; readonly filter: TargetFilter }
  | { readonly kind: 'directional' }; // dashes: the aim vector, no range

export type AbilityDefinition = {
  readonly id: AbilityId; // 'blade-runner'; never renamed once a save or a release stores it
  readonly displayName: string; // 'Death Ray (working title)' lives here, not in code
  readonly classId: LegendId; // abilities are class-specific (game doc); enforced by LoadoutValidator
  readonly slot: AbilitySlotKind;
  readonly cooldownTicks: number; // authored as cooldownSeconds; converted once at load (03 §10)
  readonly aetherCost: number; // 0 for ultimates (charge meter) and passives
  readonly castTicks: number; // wind-up before the first step; 0 = instant
  readonly channelTicks: number; // > 0 locks the caster for the duration (Death Ray, Revive)
  readonly interruptedBy: readonly StatusEffectId[]; // ['stun', 'knockup'] cancels a channel
  readonly targeting: AbilityTargeting;
  readonly effects: readonly AbilityEffectSpec[]; // the cast timeline, in order (§4)
  readonly varieties: readonly AbilityVariety[]; // loadout-selectable patches; [] when none
  readonly restrictions: readonly AbilityRestrictionSpec[]; // predicates as data (§5)
  readonly scaling: Readonly<Record<string, { readonly perLevel: number }>>; // { amount: { perLevel: 0.04 } }
  readonly icon: SpriteRef;
};

export type AbilityVariety = {
  readonly id: VarietyId; // 'physical' | 'magical' for Blade Runner
  readonly displayName: string;
  readonly patches: readonly EffectPatch[]; // { path: [0, 'onEnd'], append: {...} } | { path: [1, 'stacks'], set: 2 }
  readonly unlockLevel?: number; // Ultimate Plus (MVP-if-time): a level-gated variety, Recommendation
};
```

Content files follow [02-code-structure.md §4](02-code-structure.md#4-naming):
`content/abilities/bladeRunner.ts` exports `BLADE_RUNNER` written against `AbilityAuthoring`
(the same shape with seconds instead of ticks, `satisfies` for compile-time checks,
[research §9](../research/game-architecture-and-performance-research.md#9-config-driven-and-data-driven-design));
`abilityCatalogue.ts` lists them. `loadDefaultContent()` builds the catalogues (resolving `extends`
and converting seconds to ticks) and runs `ContentValidator` once with the rule classes listed in
`content/defaultContentRules.ts` (04 §5, DEC-22). Each rule's `check(definition, content)` sees the
whole catalogue, so the rules cover: every `effects[].kind` and `restrictions[].kind` is registered, every
`statusId`, `definitionId` and `projectileId` resolves, every variety patch path exists, each
`LegendDefinition.abilityIds` entry has `slot: 'ability'`, its `ultimateId` has `slot: 'ultimate'`
and its `allowedArtifactIds` have `slot: 'gadget'`. A typo fails at boot, never mid-match.

## 3. `AbilityEffect` strategies

```ts
// Sketch: packages/core/src/abilities/AbilityEffect.ts
export interface AbilityEffect<S extends AbilityEffectSpec = AbilityEffectSpec> {
  readonly kind: S['kind']; // the AbilityRegistry key, e.g. 'knockback'
  validate(spec: S, content: ContentCatalogue): readonly ContentProblem[]; // at load, from a content rule (§2)
  apply(spec: S, cast: CastContext): void; // during AbilitySystem's pass, this tick
}

export type CastContext = {
  readonly casterId: EntityId;
  readonly abilityId: AbilityId;
  readonly slot: AbilitySlot;
  readonly origin: Vec2; // caster position at the step
  readonly facing: Vec2; // unit vector, never an angle (10-physics.md §10)
  readonly aim: Aim; // { point: Vec2; targetId: EntityId | null } from the command
  readonly potency: number; // Progression scaling × status modifiers, computed once per cast
  readonly tick: number;
  readonly rng: Rng; // the seeded stream from SystemContext
  readonly state: GameState;
  readonly damage: DamagePipeline;
  readonly factory: EntityFactory;
  targets(shape: EffectShape, filter: TargetFilter): readonly EntityId[]; // SpatialHash query, id-sorted
};
```

Effects are stateless Flyweights (one instance per kind, like controllers). They call component
methods (`Health.applyDamage`, `Movement.applyImpulse`), the `StatusEffectApplier` and the
`DamagePipeline`, never each other and never a system (rule 12). The catalogue, aligned with
[more-abilities.md §1](../reference/suggestions/more-abilities.md#1-the-abilityeffect-catalogue-these-proposals-compose):

| `kind`       | Class (`abilities/effects/`) | Does                                                                                                    | Key spec fields                                                     | Status                                       |
| ------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------- |
| `damage`     | `DamageEffect`               | Damage to every target in `shape` through `DamagePipeline`                                              | `amount`, `damageType`, `shape`, `falloff?`, `structureMultiplier?` | MVP                                          |
| `heal`       | `HealEffect`                 | Restores base health to allies in `shape`                                                               | `amount` or `fractionOfMax`, `shape`                                | MVP (Revive; Sanctuary proposed)             |
| `buff`       | `BuffEffect`                 | Applies a positive `StatusEffectDefinition` to self or allies                                           | `statusId`, `durationSeconds?`, `stacks?`, `shape`                  | MVP (Veil, Imbue, Berserk, passives)         |
| `debuff`     | `DebuffEffect`               | Applies a negative status to enemies                                                                    | `statusId`, `durationSeconds?`, `stacks?`, `shape`, `filter?`       | MVP (Shockwave, Rip & Tear)                  |
| `dash`       | `DashEffect`                 | Moves the caster along `aim` with swept collision; collects units on the path                           | `distance`, `durationTicks`, `teleport?`, `onPath`, `onEnd`         | MVP (Blade Runner, Fury dash, Meteor Fall)   |
| `knockback`  | `KnockbackEffect`            | Impulse away from `origin` via `Movement.applyImpulse`, scaled by mass; `knockup` adds `airborne`       | `impulse`, `knockup?`, `shape`                                      | MVP (Slam, Shockwave, Nova)                  |
| `zone`       | `ZoneEffect`                 | Spawns an `EffectZone` (`Zone` family, kind `effect-zone`) with a lifetime; children `onEnter`/`onTick` | `shape`, `lifetimeSeconds`, `everyTicks`, `follow?`, `grow?`        | MVP (Death Ray, Nova, flame trail)           |
| `projectile` | `ProjectileEffect`           | Spawns a pooled `Projectile`; children `onHit`; `pierce` or burst                                       | `speed`, `radius`, `range`, `pierce?`, `onHit`                      | MVP (weapons; Hamstring proposed)            |
| `summon`     | `SummonEffect`               | Spawns entities from a definition, owned by the caster, with an expiry (`RemovalCause` `'despawned'`)   | `definitionId`, `count`, `lifetimeSeconds`, `controllerId?`         | MVP-if-time (Soul Orb; Shield Wall proposed) |
| `reveal`     | `RevealEffect`               | Grants allied `Vision` over an area or marks targets                                                    | `shape`, `durationSeconds`, `markStatusId?`                         | post-MVP (Eagle Eye; `Vision` beyond MVP)    |
| `revive`     | `ReviveEffect`               | Returns an intact allied corpse to play at a health fraction                                            | `healthFraction`, `corpseMaxAgeSeconds`, `reviveLockoutSeconds`     | MVP (Magus default action)                   |

Shapes and filters are shared types: `EffectShape` is `self`, `circle { radius }`,
`cone { radius, cosHalfAngle }`, `line { length, width }` or `path` (the dash capsule);
`TargetFilter` is `{ team: 'allies' | 'enemies' | 'all'; includeSelf?; facing?: 'toward-caster';
families? }`. Cones and "facing" are dot products on unit vectors, so they are deterministic across
browsers. Every spec may carry `delaySeconds` (converted to `delayTicks`), which is what turns a
list of effects into a timeline. `EffectZone` is a new concrete `Zone` kind (depth 2) carrying an
`AreaEffect` component (`casterId`, `abilityId`, `varietyId`, step path, `expiresTick`,
`nextTick`; `Recommendation:`) so its state is ids only; a `Projectile` likewise carries a
`payload` naming the weapon attack or the ability step whose `onHit` list runs on impact.

## 4. Composing an ability: two worked examples

`AbilityRegistry.resolve(abilityId, varietyId)` applies the variety's patches to the effect list,
binds each spec to its `AbilityEffect` instance and returns a cached `Ability` (§14). When
`AbilitySystem` starts a cast it creates a `CastInstance` (`abilities/CastInstance.ts`: caster,
aim, the bound steps and their due ticks); each tick it fires the steps whose `delayTicks` have
elapsed, in list order, and drops the instance after the last one. A multi-stage ultimate is
therefore data. Nova (game doc: ring stun with minor knockback, collapse that pulls, explosion
with concussion, blind for enemies looking at you; **MVP**):

```ts
// Sketch: packages/core/src/content/abilities/nova.ts (magnitudes: Recommendation, balancing.md; N/X are placeholders)
const RING = { kind: 'circle', radius: 6 } as const;
export const NOVA = {
  id: 'nova',
  displayName: 'Nova',
  classId: 'magus',
  slot: 'ultimate',
  cooldownSeconds: 0,
  aetherCost: 0,
  castTicks: 0,
  channelTicks: 0,
  interruptedBy: [],
  targeting: { kind: 'self' },
  effects: [
    {
      kind: 'zone',
      shape: RING,
      grow: { from: 1, to: 6 },
      lifetimeSeconds: 2,
      follow: 'caster',
      onEnter: [
        { kind: 'debuff', statusId: 'stun', durationSeconds: 0.5 },
        { kind: 'knockback', impulse: 40 },
      ],
    },
    {
      kind: 'zone',
      delaySeconds: 2,
      shape: RING,
      lifetimeSeconds: 1.5,
      everyTicks: 1,
      onTick: [{ kind: 'debuff', statusId: 'pulled', durationSeconds: 0.1 }],
    },
    {
      kind: 'damage',
      delaySeconds: 3.5,
      shape: RING,
      amount: 300,
      damageType: 'magical',
      falloff: { kind: 'closer-is-more', max: 1.5 },
    },
    { kind: 'knockback', delaySeconds: 3.5, shape: RING, impulse: 80 },
    { kind: 'debuff', delaySeconds: 3.5, shape: RING, statusId: 'concussion', durationSeconds: 3 },
    {
      kind: 'debuff',
      delaySeconds: 3.5,
      shape: RING,
      statusId: 'blind',
      durationSeconds: 1.5,
      filter: { team: 'enemies', facing: 'toward-caster' },
    },
  ],
  varieties: [],
  restrictions: [],
  scaling: { amount: { perLevel: 0.04 } },
  icon: { atlasId: 'abilities', frame: 'nova' },
} satisfies AbilityAuthoring;
```

Blade Runner's Physical and Magical varieties (game doc, **MVP**) are patches over one dash:

```ts
// Sketch: packages/core/src/content/abilities/bladeRunner.ts
const PATH = { kind: 'path' } as const;
const END = { kind: 'circle', radius: 1.5 } as const;
export const BLADE_RUNNER = {
  id: 'blade-runner',
  displayName: 'Blade Runner',
  classId: 'warrior',
  slot: 'ability',
  cooldownSeconds: 12,
  aetherCost: 35, // TUNE: Recommendation in balancing.md
  castTicks: 0,
  channelTicks: 0,
  interruptedBy: [],
  targeting: { kind: 'directional' },
  effects: [
    {
      kind: 'dash',
      distance: 8,
      durationTicks: 9,
      onPath: [{ kind: 'damage', amount: 120, damageType: 'physical', shape: PATH }],
      onEnd: [],
    },
  ],
  varieties: [
    {
      id: 'physical',
      displayName: 'Physical',
      patches: [
        { path: [0, 'onPath'], append: { kind: 'knockback', impulse: 30, shape: PATH } },
        {
          path: [0, 'onEnd'],
          append: { kind: 'debuff', statusId: 'stun', durationSeconds: 0.5, shape: END },
        },
      ],
    },
    {
      id: 'magical',
      displayName: 'Magical',
      patches: [
        { path: [0, 'onPath', 0, 'damageType'], set: 'magical' },
        {
          path: [0, 'onPath'],
          append: {
            kind: 'zone',
            shape: PATH,
            lifetimeSeconds: 3,
            everyTicks: 15,
            onTick: [{ kind: 'debuff', statusId: 'burn' }],
          },
        },
        { path: [0, 'onEnd'], append: { kind: 'debuff', statusId: 'burn', shape: END } },
      ],
    },
  ],
  restrictions: [{ kind: 'not-while-carrying' }],
  scaling: { amount: { perLevel: 0.04 } },
  icon: { atlasId: 'abilities', frame: 'blade-runner' },
} satisfies AbilityAuthoring;
```

Neither needs a class. Death Ray is a channelled `zone` with a `line` shape that follows the
caster's facing (`follow: 'caster-facing'`, `everyTicks: 15`, `channelTicks: 120`); Imbue's
Support variety patches the buff's `shape` from `self` to a circle and lowers its magnitudes; Slam
is `damage` + `knockback { knockup: true }` with `structureMultiplier`. Combos (Slam + Shockwave
explosion, opposing Death Ray lock; **MVP-if-time**) are `ComboRule` listeners on `ability-cast`
in `abilities/combos/` with a `defaultComboRules.ts` list, never code inside either ability.

## 5. `AbilityRestriction` predicates as data

```ts
// Sketch: packages/core/src/abilities/AbilityRestriction.ts
export type AbilityRestrictionSpec =
  | { readonly kind: 'not-while-carrying' }
  | {
      readonly kind: 'near-structure';
      readonly kinds: readonly EntityKind[];
      readonly radius: number;
      readonly team: 'allied' | 'any';
    }
  | { readonly kind: 'requires-target'; readonly filter: TargetFilter }
  | { readonly kind: 'not-under-status'; readonly statusIds: readonly StatusEffectId[] }
  | { readonly kind: 'not-in-enemy-aura' }
  | { readonly kind: 'min-level'; readonly level: number };

export interface AbilityRestriction<S extends AbilityRestrictionSpec = AbilityRestrictionSpec> {
  readonly kind: S['kind'];
  check(
    spec: S,
    caster: Entity,
    state: GameState,
  ): { ok: true } | { ok: false; reason: AbilityRejectReason };
}
```

"Cannot cast while carrying" is `{ kind: 'not-while-carrying' }` (class
`NotWhileCarryingRestriction`, [02 §4](02-code-structure.md#4-naming)); "only near a BuffTower or
the Stronghold" (the upgrade and loadout-change rule, reference 08) is
`{ kind: 'near-structure', kinds: ['buff-tower', 'stronghold'], radius: 8, team: 'allied' }`. A
new **rule** is a class plus a registry line; a new **use** of a rule is a line in a content file.
Class ownership is deliberately not a runtime restriction: `classId` on the definition is checked
once by `LoadoutValidator` (§12), so `AbilityRuntime.canCast` never asks "which class am I?".

## 6. `Abilities`, `AbilityRuntime`, aether and the ultimate meter

```ts
// Sketch: packages/core/src/abilities/AbilityRuntime.ts (one per slot, owned by the Abilities component)
export type AbilitySlot =
  | 'ability-1'
  | 'ability-2'
  | 'ability-3'
  | 'ability-4'
  | 'gadget-1'
  | 'gadget-2'
  | 'default-action';
export const ULTIMATE_SLOT: AbilitySlot = 'ability-4'; // "4 being ultimate" (requirements doc)
export type AbilityRejectReason =
  | 'empty-slot'
  | 'dead'
  | 'on-cooldown'
  | 'not-enough-aether'
  | 'not-charged'
  | 'casting'
  | 'cannot-cast'
  | 'no-target'
  | 'restricted';

export class AbilityRuntime {
  public readonly slot: AbilitySlot;
  public abilityId: AbilityId | null;
  public varietyId: VarietyId | null;
  public cooldownUntilTick: number; // stamped at cast, never decremented per tick
  public charge: number; // 0..1, ULTIMATE_SLOT only; written by ProgressionSystem only
  public pendingCast: Aim | null; // set by applyCommand, consumed by AbilitySystem the same tick
  public canCast(
    ability: Ability,
    caster: Entity,
    state: GameState,
  ): { ok: true } | { ok: false; reason: AbilityRejectReason };
  public reset(tick: number, ability: Ability): void; // loadout change: full cooldown, charge = 0 (game doc)
}

// Sketch: packages/core/src/components/Abilities.ts (04 §3)
export class Abilities {
  public aether: number;
  public maxAether: number;
  public aetherRegenPerTick: number; // scaled by Progression and aura statuses
  public readonly slots: Readonly<Record<AbilitySlot, AbilityRuntime>>;
  public runtime(slot: AbilitySlot): AbilityRuntime;
  public forEachReady(tick: number, fn: (runtime: AbilityRuntime) => void): void;
  public spend(cost: number): void; // throws below zero: an invariant, not a game rule
}
```

Aether is the game doc's mana: a cast needs the cooldown elapsed **and** `aether >= aetherCost`;
`AbilitySystem` adds `aetherRegenPerTick` each tick (`Recommendation:`
[balancing.md](../reference/suggestions/balancing.md#aether-costs-and-cooldowns-for-the-3--1-abilities--mvp):
2/s, +50% inside an allied BuffTower or Stronghold aura). The ultimate uses `charge` instead: it
fills from kills, assists and objective damage, never passively, and loses a small `N%` on death
(`TUNE`, game doc). The rules are data in `content/progression/ultimateCharge.ts`, evaluated by
`ProgressionSystem`, the only writer of `charge`:

```ts
export type UltimateChargeRule =
  | {
      readonly on: 'legend-kill' | 'assist' | 'minion-kill' | 'checkpoint-cleared';
      readonly gain: number;
    }
  | {
      readonly on: 'structure-damage' | 'boss-damage';
      readonly gainPerPercentOfTargetHealth: number;
    }
  | { readonly on: 'death'; readonly loss: number } // TUNE: "a small N%" (game doc); Recommendation 15
  | { readonly on: 'class-switch'; readonly cooldownFraction: readonly [number, number] }; // post-MVP: TUNE 50–100%, never reduces
```

`class-switch` exists so the rule object is ready when mid-match class switching arrives
(**post-MVP**, "needs work" in the game doc); the MVP class is fixed for the match, so nothing
evaluates it yet. Ultimate Plus (**MVP-if-time**) is a variety with `unlockLevel`, not a second
ability.

## 7. Cast lifecycle: `applyCommand` and `AbilitySystem`

1. `InputMapper` (human) or a controller (bot) enqueues `cast-ability { actorId, slot, aim }`
   ([03 §3](03-game-model.md#3-commands)); gadgets are the same command with `slot: 'gadget-1' |
'gadget-2'`, so artifacts need no second path.
2. `CommandApplySystem` → `applyCommand`: the actor is alive and owns the slot;
   `runtime.canCast()` checks cooldown, aether or charge, `casting`, the `cannot-cast` flag on
   `StatusEffects`, targeting range and every restriction in order. Failure emits
   `command-rejected { command, reason }` (the HUD greys the slot with the reason); success sets
   `pendingCast`.
3. `AbilitySystem` (after `AiSystem`, before `MovementSystem`) walks Legends in id order: for each
   `pendingCast` it spends aether or zeroes `charge`, stamps `cooldownUntilTick = tick +
cooldownTicks` (cooldowns start at cast), builds the `CastInstance` and emits `ability-cast {
casterId, abilityId, slot }`; then it advances every live `CastInstance` (wind-up, due steps,
   channel interruption when an `interruptedBy` status is present) and ticks every `EffectZone`
   (its `onTick` children) through the same effects.
4. Effects mutate components and the pipeline; deaths resolve in `DeathSystem`; nothing here calls
   another system.

Passives (`slot: 'passive'`: Wrecking Run, Studious (name pending), Necromancy) are applied once
by `Legend.onSpawn` as permanent `buff` effects, so they are ordinary statuses with modifiers.
The Magus default action (Revive, **MVP**) sits in `default-action` with the `revive` effect and
a `requires-target` restriction on intact corpses (`corpseMaxAgeSeconds`, `TUNE`).

## 8. Status effects

```ts
// Sketch: packages/core/src/content/status-effects/StatusEffectDefinition.types.ts
export type StatusStacking = 'refresh' | 'intensity' | 'duration' | 'independent' | 'permanent';
export type StatusEffectDefinition = {
  readonly id: StatusEffectId;
  readonly displayName: string;
  readonly polarity: 'buff' | 'debuff' | 'form';
  readonly durationTicks: number | null; // null = permanent
  readonly stacking: StatusStacking;
  readonly maxStacks: number;
  readonly controlClass: 'none' | 'soft' | 'hard'; // hard control × the target's controlResistance, then 'control-immune'
  readonly modifiers: readonly StatModifier[]; // { stat: 'moveSpeed', op: 'mul', value: 0.7 } per stack
  readonly flags: readonly StatusFlag[]; // 'cannot-move' | 'cannot-cast' | 'cannot-attack' | 'untargetable' | 'hidden' | 'control-immune'
  readonly periodic: {
    readonly everyTicks: number;
    readonly effects: readonly AbilityEffectSpec[];
  } | null; // bleed, burn
  readonly onExpire: readonly AbilityEffectSpec[]; // e.g. apply 'control-immune' after a stun
  readonly appliesTo: 'units' | 'structures' | 'all';
};

// Sketch: packages/core/src/combat/StatusEffectRuntime.ts (one per active instance in StatusEffects.active)
export class StatusEffectRuntime {
  public readonly statusId: StatusEffectId;
  public readonly sourceId: EntityId;
  public stacks: number;
  public appliedTick: number;
  public expiresTick: number | null;
  /** The only place that knows the stacking modes: one closed switch, one case per mode. */
  public static apply(
    active: StatusEffectRuntime[],
    def: StatusEffectDefinition,
    sourceId: EntityId,
    tick: number,
  ): StatusEffectRuntime;
}
```

`StatusEffectApplier` (DEC-41) is the one way a status lands: it resolves the id, refuses missing,
dead and immune targets and emits `status-applied`. `StatusEffectSystem` walks `StatusEffects`
components in id order: it fires `periodic` effects through the registry, expires instances
(`status-expired`) and runs `onExpire`. `StatusEffects` recomputes its cached modifier table
(`StatusEffects.multiplier('moveSpeed')`) whenever its list changes (DEC-41), so `MovementSystem`,
`DamagePipeline` and `AbilityRuntime` each read one number. Mode semantics and the full id table
(bleed, burn, concussion, blind, stun, knockup, crushed, marked, enraged, ascended, invisible,
sundered, slowed, rooted, taunted, pulled, staggered, control-immune, eternal, hallowed,
emboldened, hexed) are in
[more-abilities.md §7](../reference/suggestions/more-abilities.md#7-proposed-status-effects); a
new status is content only, a new stacking mode is one union member and one `case`.

**Implementation status (sprint 2.2, SCRUM-228).** The MVP set (`bleed`, `concussion`, `stun`,
`blind`, `enraged`, `crushed`) is authored in `content/status-effects/` as `AuthoredStatusEffect`
(seconds; `enraged.maxStacks: 'structures-per-lane'`) and loaded by `loadStatusEffects` into
`StatusEffectDefinition` (`durationTicks`, `everyTicks`, every cap resolved from config), which
validates at load. Modifiers are `op: 'mul'`, whose stacks compound, or `op: 'add'`, whose stacks
add (the `veteran` damage bonus, DEC-164); `value` counts once per stack, and a stat is (1 + every
`add`) × every `mul`. `StatusEffectRuntime` sits in
`components/` next to `StatusEffects`, which holds and pools it (`components/` may not import
`combat/`); its stacking switch is `reapply`, with `refresh` and `intensity` so far, and periodic
ticks count from the first application. Every unit gets `StatusEffects`; anything without it
(structures) is immune. The component recomputes its multiplier table and flags when its list
changes, not per tick. `combat/StatusEffectApplier` (not in the sketch above) is the one way in and out and emits every
status event: `apply` (by id) emits `status-applied`; `removeStacks` takes stacks off with one
`status-stacks-lost` (a lost minion level, DEC-353), or `status-expired` when none stay; `remove` ends a status early (auras, holds)
and `expire`, called by `StatusEffectSystem`, removes the timed-out ones, both with
`status-expired`. `DefaultSystemPipeline` loads the statuses for the match's config and builds the
one applier, next to the one `DamagePipeline`, so later producers (turret concussion 2.3, gate
fire 2.4, enraged 3.3) receive it there. Minion plan M5b adds `veteran` and `rallied` (minion XP,
MS-16, `balancing.md`), applied by `VeterancySystem`.
`periodic.effects` are `StatusTickSpec`s shaped like `AbilityEffectSpec`, run by `StatusTickEffect`
strategies (`combat/defaultStatusTickEffects.ts`, `DamageStatusTick`) until the `AbilityRegistry`
lands; their damage goes through the match's one `DamagePipeline` with `kind: 'status'`, crediting
the applier. Readers: `MovementSystem` (`moveSpeed`, `cannot-move`), `CombatSystem`
(`cannot-attack`; `attackSpeed`, fixed when a hit lands), `StatusModifierStep` (`damageDealt`, `damageTaken`); `cannot-cast` waits for
`AbilitySystem`. Whether the applier's `remove` / `expire` (and so `status-expired`) are covered by
DEC-41 is still open. `blind` has no hard miss (DEC-42): its aim wobble and the client vignette are
follow-ups. `StatusStacksWithinMaxInvariant` runs every tick. `polarity`, `controlClass` and
`onExpire` (`apply-status` specs, run by the applier's `expire` on time-out only, credited to the
same source, ids checked at load) are built: `stun` is followed by `control-immune` (0.5 s), and the
applier refuses `hard` control on a `control-immune` target (SCRUM-228, `feat/status-control-immune`).
`stun` and `crushed` are both followed by `control-immune`; re-applying an active stun restarts its
timer by owner ruling (DEC-99), so `control-immune` follows only when it runs out, and a producer
that re-applies a stun before it ends can hold a target until it stops.
Not built yet: `controlResistance` (bosses, Eternal), `appliesTo` (the component is the gate), the `duration`,
`independent` and `permanent` modes, and a max-health stat (the FR-029 aura). `StatusEffectSystem`
runs before movement.

## 9. Combat pipeline (`combat/`)

```ts
// Sketch: packages/core/src/combat/DamagePipeline.ts
export type DamageType = 'physical' | 'magical' | 'true';
export type DamageSource = {
  readonly attackerId: EntityId | null;
  readonly kind: 'weapon' | 'ability' | 'status' | 'structure' | 'environment';
  readonly definitionId: string; // the weapon, ability, status or structure id
};
export class DamagePipeline {
  /** source → outgoing modifiers → incoming modifiers → structure multiplier → shields → base; emits damage-applied. */
  public apply(
    targetId: EntityId,
    amount: number,
    type: DamageType,
    source: DamageSource,
    ctx: SystemContext,
  ): DamageResult;
}
```

The order is fixed and every multiplier is data: attacker statuses (`imbue`, `enraged`, the minion
strength-by-distance curve), target statuses (`sundered`, `marked`, `hexed`), the target's
`damageMultipliers` keyed by the attacker's `damageClass`
([07 §4](07-structures-obstacles-and-destructibles.md#4-gates)), a big boss's body-part bonus
(DEC-381: a hit that came from the zone behind it, `backZoneDegrees` wide and centred on the side
its art shows its back; or a shot whose line of flight, carried on from where it struck, crosses
its head outline; only the larger when both hold; a hit from no side, such as a status tick,
gets neither), `Collider.isUnbreakable` (rejects), then `Health.applyDamage`.
`DeathResolver` turns an overflow into `entity-died {
entityId, killer: DamageSource }` and records the cause for `DeathSystem` (rule B). A death by
attacker-less damage that credits a killer (the Cathedral gem's statuses, DEC-346) names the
victim's last enemy damager inside the assist window as the attacker, keeping the gem's source kind
and id; it is decided there, once, so every reader of `entity-died` sees the same killer. Only a
hit in the victim's current life counts: a respawn or a Duel round reset forgets the last one.
That is why every ability, weapon, status tick and gate fire names a `DamageSource`: "extra
effective against Sentinels" and "reduces protections (stacks)" are modifiers, never branches in `CombatSystem`.

**Implementation status (sprint 2.2, PR #34).** `DamagePipeline.apply(state, targetId, amount,
source, path?)` is built and, with `kill(state, targetId, source)`, is the only caller of
`Health.applyDamage`. `kill` deals the target's whole health, shields included, past every step,
with the same events and kill credit as a lethal `apply`; the gem eruption's blast uses it, so no
modifier lets a unit in the zone live (DEC-371 "BOSS guards" C). Each modifier above is a
`DamageStep` (`adjust(hit, state) → amount`, 0 blocks) and **the order is the list in
`combat/defaultDamageSteps.ts`**; shields-then-base stays inside `Health`. The steps today are
`BreakabilityStep` (first: an unbreakable wall or gate rejects the hit before any multiplier,
which gives the same result as §9's late check; 07 §3), `FriendlyFireStep` (no damage between same-team entities; awaiting the owner's sign-off in
`INBOX.md`), `BasicAttackLevelStep` (a Legend's `weapon` hit × its `Progression.potency` at its
class's `basicAttackPerLevel`, or at the lower `basicAttackPerLevelOnStructures` when the target
is a structure, §13, DEC-380 (2), DEC-405; an ability hit is scaled at cast instead, so it
is not scaled twice), `StatusModifierStep` (`damageDealt` / `damageTaken`; 05 §8), `MinionStrengthStep`
(the minion strength-by-distance curve, its base-stat point moved toward the enemy for each lane
tower the enemy has lost there, DISC-24; [18](18-minion-system.md) MS-16; `createDefaultDamageSteps(progressOf)`
injects the lane progress, the flow fields' path cost gate to gate (DEC-280), else the lane polyline
(DEC-384); see 18's status note),
`BossMinionDamageStep` (a boss takes only its share of a lane minion's hit, balancing.md; the
shares are `BOSS_MINION_DAMAGE_TAKEN` in `content/mobs/minionModifiers.ts`),
`InteriorAttackStep` (an attacker standing inside a building deals
`INTERIOR_ATTACK_DAMAGE_MULTIPLIER` to that building: the Stronghold's and the Cathedral's
`'wall'` objects, and every hit on a lane tower from its court, the ground inside the fort's wall
band, so not from a doorway; DEC-247 (2), DEC-288, DEC-315, DEC-324;
[07](07-structures-obstacles-and-destructibles.md)) and
`BodyPartBonusStep` (DEC-381: the back-hit and head-shot bonuses on a unit with a `CombatHitbox`;
the multipliers are `BODY_PART_BONUS` in `content/mobs/bodyPartBonus.ts`). `DamageHit` and
`apply` carry an optional `HitPath`: `origin`, where the hit came from, and `impactPoint`, where a
shot struck. A melee hit's origin is its attacker's position (`MeleeAttackStrategy`). A status
tick and the map collapse pass no path, so they get no bonus; `kill` (the gem's eruption) runs no
step at all. No projectile deals damage yet, so only tests reach the head-shot bonus today; when
ranged attacks land, the projectile hit passes where it started and where it struck (`INBOX.md`).
Interim differences: no `DamageType` yet (nothing reads it; it joins `DamageHit` and `apply` with
the first resistance); the pipeline itself emits `entity-died` with the killer, so
`DeathResolver` is not a separate class yet. The gem's kill credit is `KillCredit`, which the
pipeline asks on each landed hit (it keeps the `LastEnemyHit` component) and before
`entity-died`. `BossMinionDamageStep` stands in for the target's
`damageMultipliers` keyed by the attacker's `damageClass` above: mobs have neither field yet, so
the step keys its own table by boss id and finds a lane minion by horde membership; a
`damageClass` on lane minions and `damageMultipliers` on the boss replace it. `GameState.killerOf` keeps this tick's killers, so
`DeathSystem` removes with the cause `died` and puts the killer on `entity-removed`;
`no-death-without-killer` (15) flags a death without one.
`DefaultSystemPipeline` builds the match's one `DamagePipeline` and injects it into every system
that deals damage. `CombatSystem` (after movement, before death) runs each unit's `Combat` target
through its `AttackStrategy` (melee only) when in reach (edge to edge; a big boss's edge is its
drawn body outline, and its chase holds once a target is in that reach, DEC-421) and off cooldown;
`attack-target` sets the target and rejects allies, itself and dead targets (`invalid-target`) and
units with no attack (`cannot-attack`).

## 10. Weapons

```ts
// Sketch: packages/core/src/content/weapons/WeaponDefinition.types.ts
export type WeaponClass = 'glove' | 'bow' | 'sword' | 'spear' | 'battle-axe' | 'staff';
export type AttackStrategyId = 'melee' | 'ranged-projectile' | 'beam'; // 'beam' reserved (04 §4)
export type WeaponAttack = {
  readonly strategy: AttackStrategyId;
  readonly reach: number;
  readonly damage: number;
  readonly damageType: DamageType;
  readonly intervalTicks: number;
  readonly projectile?: ProjectileSpec;
  readonly onHit: readonly AbilityEffectSpec[];
};
export type WeaponDefinition = {
  readonly id: WeaponId;
  readonly displayName: string;
  readonly weaponClass: WeaponClass;
  readonly attacks: readonly WeaponAttack[]; // first attack whose reach covers the target wins: melee-with-ranged-flex is data
  readonly heavyAttack: (WeaponAttack & { readonly cooldownTicks: number }) | null; // Wuuthrad, Lightbringer
  readonly parry: {
    readonly windowTicks: number;
    readonly onParry: readonly AbilityEffectSpec[];
  } | null;
  readonly grants: readonly StatusEffectId[]; // permanent statuses while equipped (the Magus staff's potency)
  readonly damageClass: string; // key into StructureDefinition.damageMultipliers
  readonly damageMultipliers: Readonly<Record<string, number>>; // { sentinel: 1.5 }: "extra effective against Sentinels" (TUNE)
  readonly allowedClasses: 'any' | readonly LegendId[];
  readonly uniqueTo: LegendId | null;
  readonly sprite: SpriteRef;
};
```

Until weapons land, a unit's basic attack is `UnitDefinition.attack` (same shape as `WeaponAttack`
minus `onHit` and `projectile`; `interval` authored in seconds, converted to ticks at load like
movement speeds). `Combat.weaponId` names the equipped weapon; `CombatSystem` calls the weapon's `AttackStrategy`
(`attack(self, target, weapon, ctx)`,
[04 §4](04-entity-architecture.md#4-strategies-behaviour-that-varies-by-kind)):
`MeleeAttackStrategy` applies `damage` and `onHit` in the tick; `RangedProjectileAttackStrategy`
spawns a pooled `Projectile` whose `payload` names the weapon attack, so `CombatSystem` runs
`onHit` on `projectile-hit`. A heavy attack arrives as `attack-target` with `mode: 'heavy'`
(`Recommendation:` one optional field on the existing command; **MVP-if-time**) and uses its own
cooldown on `Combat`; a parry is a `parrying` status with a window. Non-unique weapons are usable
by any class (reference 07: the class table's bias is a bias); `uniqueTo` locks the class weapons.

| Weapon (`id`)                               | Class      | Attacks (`TUNE`, reference 07)                                                          | Unique to | Status                  |
| ------------------------------------------- | ---------- | --------------------------------------------------------------------------------------- | --------- | ----------------------- |
| Raptor Talons (`raptor-talons`)             | glove      | melee physical; `onHit: bleed`                                                          | —         | MVP                     |
| Obsidian bow (`obsidian-bow`, name pending) | bow        | ranged magical projectile; `onHit: sundered` (stacks)                                   | —         | MVP                     |
| A Fine Line (`a-fine-line`)                 | staff      | melee physical + ranged magical, both `pierce`                                          | —         | MVP                     |
| Staff (`magus-staff`)                       | staff      | melee physical, ranged magical; `grants: ['spell-potency']`                             | magus     | MVP                     |
| Wuuthrad (`wuuthrad`)                       | battle-axe | melee physical, long reach; heavy: `concussion`; `damageMultipliers.sentinel`           | —         | MVP-if-time             |
| Lightbringer (`lightbringer`)               | sword      | melee magical + physical; heavy (cooldown): stun, concussion, blind; parry: blind, stun | —         | MVP-if-time             |
| Short blades (`short-blades`)               | glove      | fast melee; throwable (a persistent projectile, retrieve or regenerate)                 | warrior   | MVP-if-time             |
| Barricades (`barricades`)                   | —          | movement lock, `mass` change, moving collider, knockback absorption                     | sentinel  | post-MVP ("needs work") |

**Implementation status (SCRUM-183 / SCRUM-287, first slice).** `content/weapons/` holds
`WeaponDefinition` (`id`, `displayName`, `weaponClass`, `attacks`, `allowedClasses`, `uniqueTo`;
`attacks` are `UnitAttack`s, seconds authored and ticks once loaded) and `weaponCatalogue.ts`;
`loadWeapons` converts and validates at load. A Legend's damage comes from its weapon, never from
the Legend: `LegendDefinition` has no `attack` and must name its weapon with
`defaultLoadout.primaryWeaponId`, the one field of the design's `LoadoutTemplate` built so far;
`KnownWeaponRule` checks every Legend names one and that it resolves. The shipped catalogue is the
three default weapons from the table above, with each class's `balancing.md` basic attack as
`TUNE` numbers until the owner sets weapon numbers and default weapons (`INBOX.md`): Warrior
`raptor-talons`, Sentinel `wuuthrad` (no MVP spear or battle axe is named yet; Wuuthrad is MVP-if-time), Magus `magus-staff` (melee only). `EntityFactory` passes the
injected weapon source in the spawn context, `Legend` builds `Combat` from the weapon's first attack
and `Combat.weaponId` names it, so the `DamageSource` is the entity plus its weapon; mobs keep
their own `attack` and name their own definition (04 §5). Not built yet: ranged attacks and flex
(projectiles, sprint 2.3), `onHit`, `heavyAttack`, `parry`, `grants` (ability framework, 4.2),
`damageType`, `damageClass`, `damageMultipliers`, `sprite`, the `AttackStrategy` contract's
`weapon` argument. `allowedClasses` / `uniqueTo` enforcement in a loadout is built
(`WeaponAllowedRule`, §18 "Loadout").

## 11. Artifacts (gadgets Z and C)

An artifact is an `AbilityDefinition` with `slot: 'gadget'` (`ArtifactDefinition =
AbilityDefinition & { slot: 'gadget' }` in `content/artifacts/`); its **modes** (Mortar: impact or
air burst, physical or magical; Soul Orb: Cast Forward as a `summon` turret or Follower as a
`summon` companion) are its `varieties`, chosen in the loadout and applied at spawn, which is the
game doc's "selected before spawn". Casting is `cast-ability { slot: 'gadget-1' }` from the
`gadget-1` / `gadget-2` `InputAction`s; there is no artifact runtime, no artifact system and no
second HUD path (Phase 4.4's done-when). Slots are **MVP**; Mortar and Soul Orb are
**MVP-if-time**; the second Sentinel artifact and the Warrior artifact are INBOX decisions
([more-weapons.md](../reference/suggestions/more-weapons.md)).

## 12. Loadout

```ts
// Sketch: packages/core/src/loadout/Loadout.types.ts
export type LoadoutSlot =
  | 'primary-weapon'
  | 'secondary-weapon'
  | 'passive'
  | 'artifact-1'
  | 'artifact-2'
  | 'armour-set'
  | 'ability-1'
  | 'ability-2'
  | 'ability-3'
  | 'ultimate'
  | 'skin';
export type AbilityChoice = { readonly abilityId: AbilityId; readonly varietyId: VarietyId | null };
export type Loadout = {
  readonly classId: LegendId;
  readonly specId: LegendSpecId | null; // the Legend (ADR 0018); a saved loadout is per Legend (DEC-354 (1)); `null` when the spawn names no Legend; its gameplay: HC-Q17
  readonly primaryWeaponId: WeaponId; // MVP
  readonly secondaryWeaponId: WeaponId | null; // MVP-if-time
  readonly passiveId: AbilityId | null; // MVP-if-time (Magus: Studious or Necromancy)
  readonly artifacts: readonly [AbilityChoice | null, AbilityChoice | null]; // slots MVP, items MVP-if-time; varietyId = mode
  readonly abilities: readonly [AbilityChoice, AbilityChoice, AbilityChoice]; // MVP
  readonly ultimate: AbilityChoice; // MVP; a choice where a class has two
  readonly armourSetId: string | null; // post-MVP, kept in the type (reference 08)
  readonly skinId: string | null; // post-MVP
};

// Sketch: packages/core/src/loadout/LoadoutValidator.ts
export interface LoadoutRule {
  readonly id: string;
  check(loadout: Loadout, content: ContentCatalogue): readonly LoadoutProblem[];
}
export type LoadoutField = 'class' | LoadoutSlot; // DEC-354 (3) (b)
export type LoadoutProblem = {
  readonly field: LoadoutField;
  readonly ruleId: string;
  readonly message: string;
};
export class LoadoutValidator {
  public constructor(private readonly rules: readonly LoadoutRule[]) {}
  public validate(loadout: Loadout, content: ContentCatalogue): readonly LoadoutProblem[]; // every problem, not the first
}
export function validateLoadout(
  loadout: Loadout,
  content: ContentCatalogue,
): readonly LoadoutProblem[]; // public API, default rules
export function autoBuildLoadout(specId: LegendSpecId, content: ContentCatalogue): Loadout; // starts from the Legend, not the class (DEC-354 (1)); core finds the class (DEC-418 (2))
export function repairLoadout(
  saved: Loadout,
  content: ContentCatalogue,
): { loadout: Loadout; repaired: readonly LoadoutSlot[] };
```

Default rules (`loadout/rules/*Rule.ts`, listed in `defaultLoadoutRules.ts`): `ContentExistsRule`
(every id resolves; the others skip unresolved ids), `RequiredSlotsRule`, `ClassOwnsAbilityRule`
(`classId` and slot kind match), `LegendOfClassRule` (the Legend belongs to `classId`), `VarietyExistsRule`, `NoDuplicateAbilityRule`,
`WeaponAllowedRule` (`allowedClasses`, `uniqueTo`), `ArtifactClassRule`, `PassiveOwnedRule`. The
same validator runs in core tests, in `EntityFactory` when a Legend spawns (a failure is a
diagnostic event and the factory substitutes `autoBuildLoadout`, reference 08) and in the
`LoadoutScreen` through the public API, so there is one definition of "valid"; bots use
`autoBuildLoadout`, so there is one definition of "sensible". A saved loadout belongs to a Legend:
the profile keeps one per Legend (`specId`), not per class, and the auto-build starts from that
Legend (DEC-354 (1); [14](14-persistence-and-resources.md) §7). The caller names only the Legend.
Core finds its class from content, so the client, the bots and replays use one rule (DEC-418 (2)). `repairLoadout` is what
the client's `LoadoutController` calls when a saved loadout names content that no longer exists
(DEC-354 (3)). Changing an
ability or the ultimate in-match (**MVP-if-time**) goes through the `Loadout` component's
`apply(loadout)`, which calls `AbilityRuntime.reset` on every changed slot: full cooldown, meter
to zero (game doc).

## 13. Progression

```ts
// Sketch: packages/core/src/components/Progression.ts (04 §3) and content/progression/
export class Progression {
  public xp: number;
  public level: number;
  public readonly curveId: LevelCurveId;
  public upgradeIds: readonly UpgradeId[]; // ability tree, post-MVP: always [] in the MVP
  public addXp(amount: number, curve: LevelCurveDefinition): number; // levels gained; level never decreases
  public potency(scaling: { readonly perLevel: number }): number; // 1 + perLevel × (level − 1)
}
export type LevelCurveDefinition = {
  readonly id: LevelCurveId;
  readonly xpToNext: readonly number[];
  readonly cap: number;
};
export type LevelScalingDefinition = {
  readonly healthPerLevel: number;
  readonly aetherPerLevel: number;
  readonly basicAttackPerLevel: number;
  readonly basicAttackPerLevelOnStructures: number; // DEC-405, DEC-422: weapon and ability hits on structures
}; // TUNE
```

`ProgressionSystem` listens to `entity-died`, `damage-applied` (assist window, objective damage),
`structure-destroyed`, `camp-cleared` and `checkpoint-cleared`, defers the awards to its own pass, applies XP from
`content/progression/xpSources.ts` (per-source amounts, share radius, damage bias;
`Recommendation:` balancing.md), emits `level-up { entityId, level }`, raises the `Health` base
max and `Abilities.maxAether` by the class's `LevelScalingDefinition`, and applies the
`UltimateChargeRule`s (§6). Ability potency is read at cast time (`CastContext.potency`), so
`AbilitySystem` needs no listener. An ability hit on a structure grows at the class's
`basicAttackPerLevelOnStructures`, or at its own rate when that is lower, the same middle rate
as a weapon hit (DEC-422, DEC-405). The **ability tree** (post-MVP, D12) is an extension point,
not a design: an `AbilityUpgradeDefinition` (`{ id, abilityId, tier, unlockLevel, patches }`) is
applied by `AbilityRegistry.resolve` exactly like a variety, `Progression.upgradeIds` records the
choice, and an `upgrade-ability` command carries the `near-structure` restriction from §5; "only
N upgrades per tier" and "forgetting has a cost" become rules on that command. The MVP runtime
does not change when it arrives.

## 14. `AbilityRegistry`: the single place of change

```ts
// Sketch: packages/core/src/abilities/AbilityRegistry.ts
export interface Ability {
  readonly id: AbilityId;
  readonly varietyId: VarietyId | null;
  readonly definition: AbilityDefinition;
  readonly steps: readonly CastStep[]; // { delayTicks, effect: AbilityEffect, spec: AbilityEffectSpec }
  readonly restrictions: readonly {
    readonly rule: AbilityRestriction;
    readonly spec: AbilityRestrictionSpec;
  }[];
}
export class AbilityRegistry {
  public registerEffect(effect: AbilityEffect): void; // throws on a duplicate kind
  public registerRestriction(restriction: AbilityRestriction): void;
  public resolve(
    abilityId: AbilityId,
    varietyId: VarietyId | null,
    upgradeIds?: readonly UpgradeId[],
  ): Ability; // cached Flyweight
}

// Sketch: packages/core/src/abilities/defaultAbilityRegistry.ts: the ONLY file that names effect and restriction classes
export function createDefaultAbilityRegistry(content: ContentCatalogue): AbilityRegistry {
  const registry = new AbilityRegistry(content);
  registry.registerEffect(new DamageEffect());
  registry.registerEffect(new KnockbackEffect());
  // ... one line per effect kind (§3)
  registry.registerRestriction(new NotWhileCarryingRestriction());
  // ... one line per restriction kind (§5)
  return registry;
}
```

`ComposedAbility` is the only MVP implementation of `Ability`, built by `resolve`; the interface
exists so an ability that genuinely cannot be composed could implement it directly later, which
would be an ADR-recorded exception, not a habit. OCP in one sentence: a new ability is a content
file plus a catalogue line; a new effect or restriction kind is one class plus one line here;
`AbilitySystem`, `applyCommand`, the HUD and every other ability stay untouched.

## 15. HUD contract

The HUD never reads core objects. `SnapshotSystem` fills `Snapshot.player`
([03 §5](03-game-model.md#5-snapshot)) for the human Legend with the data only the player has,
the ability slots. Every value the Legend has as an entity (definition, health, aether, level and
XP, status effects) stays in its `EntitySnapshot` groups, once each; `MatchBridge` joins the two
by `entityId` (DEC-232):

```ts
// Sketch: packages/core/src/state/Snapshot.types.ts (player part)
export type AbilitySlotSnapshot = {
  readonly slot: AbilitySlot;
  readonly abilityId: AbilityId | null;
  readonly varietyId: VarietyId | null;
  readonly cooldownRemainingTicks: number;
  readonly cooldownTicks: number;
  readonly charge: number | null; // ultimate only
  readonly isReady: boolean;
  readonly blockedBy: AbilityRejectReason | null;
};
export type PlayerSnapshot = {
  readonly entityId: EntityId; // the Legend's EntitySnapshot, which holds everything else (DEC-232)
  readonly slots: readonly AbilitySlotSnapshot[]; // ability-1..4, gadget-1, gadget-2, default-action, in that order
};
```

`Match`'s `MatchBridge` publishes the joined record (throttled) as the `hud-state` bridge event into `matchSlice`; `AbilityBar`
(`ui/hud/`) maps `selectAbilitySlots` and renders each slot as its icon, a cooldown sweep and
`<KeyGlyph action={slot.slot} />`. The slot ids `ability-1` … `ability-4`, `gadget-1`, `gadget-2`
are the same string literals as the `InputAction`s in `keybindings.ts`
([09 §3](09-hardware-abstraction.md#3-the-mapping-pipeline-device--inputaction--command)), so the
glyph needs no mapping table and a rebinding updates every prompt with no code change;
`default-action` is a contextual prompt on `<KeyGlyph action="interact" />` (`Recommendation:`).
Display names and icons come from the display catalogue the client builds at boot (core's
`loadDisplayContent()` and the client's own presentation data), joined with the player's selection
by a selector (`selectHudKit`), never from entities; there is no `hud-kit` event.
The weapon panel shows the weapon the Legend holds, not a class's weapon (DEC-354 (2)). The
Legend's `EntitySnapshot` carries it in its `combat` group (`weaponId`), and `MatchBridge` copies
it into the joined record. A selector (`selectHeldWeaponArt`) finds the weapon's art in the display
catalogue's weapon art, keyed by weapon id. A weapon without art shows an empty slot.
`AetherBar` and `HealthBar` read the same record; `LoadoutScreen` edits a `Loadout` value and calls
`validateLoadout` through the public API.

## 16. Tests

- **Content** (`content/abilities/abilityCatalogue.test.ts`): `validateContent()` passes; every
  effect and restriction kind is registered; every variety patch path resolves; each
  `LegendDefinition` references the right slot kinds.
- **Unit** (`effects/*Effect.test.ts`, `restrictions/*Restriction.test.ts`,
  `AbilityRuntime.test.ts`, `StatusEffectRuntime.test.ts`, `DamagePipeline.test.ts`,
  `LoadoutValidator.test.ts`): one file per class, a minimal `GameState`, assert component calls
  and events; the stacking table is table-driven; the loadout fixture set
  (`loadout/__fixtures__/badLoadouts.ts`) must report every violation.
- **Scenario per ability and variety** (`abilities/scenarios/<abilityId>.test.ts`): drive a real
  `Simulation`, enqueue `cast-ability`, `step()` N ticks, assert the documented effect (Blade
  Runner Physical: the caster moved `distance`, units on the path took damage and an impulse, the
  unit at the end is stunned; Magical: a flame `EffectZone` exists for 3 s and applies `burn`),
  the cooldown and aether accounting, and that `command-rejected` carries the right reason when
  cast early or broke.
- **Determinism** (`abilities/scenarios/determinism.test.ts`): the same seed and command log twice
  give equal `hash()` checkpoints; a replay fixture casting every MVP ability lives in
  `__fixtures__/`
  ([research C3](../research/persistence-input-diagnostics-research.md#c3-testing-a-running-game-properties-replays-golden-hashes-soak-tests)).
- **Litmus** (`abilities/litmus.test.ts`): registers a throwaway `FakeBoltEffect` and a
  `FAKE_BOLT` definition and asserts a cast works with no other change (the Phase 4.2 metric).
- **Invariants** (`diagnostics/invariants/`): `CooldownAndAetherBoundsInvariant` (light),
  `NoCastWhileNotReadyInvariant` (light: every `ability-cast` had a ready runtime),
  `StatusStacksWithinMaxInvariant` (light), `UltimateNeverFillsPassivelyInvariant` (heavy:
  charge deltas match charge events), `LoadoutValidOnSpawnInvariant` (light),
  `LevelMatchesXpInvariant` (heavy).

## 17. Recipes and MVP status

- **Add an ability**: one content file in `content/abilities/` plus its catalogue line; one
  `<Kind>Effect` class plus one `defaultAbilityRegistry.ts` line only if an effect kind is
  missing; a scenario test. Nothing else changes (`new-ability` skill,
  [17 R8](17-extension-recipes.md#r8-add-an-ability)).
- **Add a variety, a restriction use, a status effect, a weapon or an artifact**: content only.
  **Add a restriction kind**: one `<Rule>Restriction` class, one registry line, one test.
- **Add a loadout slot**: one field on `Loadout`, one `LoadoutRule`, one DTO migration
  ([14](14-persistence-and-resources.md)), one `LoadoutScreen` row.

| Item                                                                                                                                                                       | Status                                                                              |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| The framework (§2–§9), 3 abilities + ultimate per class, aether, charge rules, XP scaling, `Loadout` + validator + auto-build, `AbilityBar` glyphs                         | **MVP**                                                                             |
| Veil, Blade Runner (both varieties), Rip & Tear, Slam, Imbue (both varieties), Shockwave; one ultimate per class (Fury; Berserk or Meteor Fall; Death Ray or Nova); Revive | **MVP** (third abilities and ultimate picks: INBOX; proposals in more-abilities.md) |
| Raptor Talons, obsidian bow, A Fine Line, Magus staff; gadget slots Z/C                                                                                                    | **MVP**                                                                             |
| Wuuthrad, Lightbringer, Short blades, Mortar, Soul Orb, secondary weapon, passive slot, in-match loadout changes, Ultimate Plus, combos, `summon`                          | **MVP-if-time**                                                                     |
| Ability tree, class-switch penalty, Barricades, Eagle Eye, Firestorm, `reveal`, armour set, skins, weapon abilities (`WeaponDefinition.abilityIds` reuses `Ability`)       | **post-MVP**                                                                        |

## 18. Implementation status

- **Loadout (`feat/loadout-screen`, SCRUM-311, 2026-11-20).** `packages/core/src/loadout/` holds
  §12 for the slots content can fill: `Loadout` is `classId`, `specId` and `primaryWeaponId`; the other
  fields join when their content does (no ability, artifact or passive definitions exist, and
  the secondary weapon is MVP-if-time). `LoadoutValidator` runs the injected rules
  `ContentExistsRule`, `LegendOfClassRule` and `WeaponAllowedRule` (`allowedClasses` and
  `uniqueTo`; `createDefaultLoadoutRules`) and reports every problem, with a `field` in place of the sketch's
  `slot`: `LoadoutField` is `'class'` or a `LoadoutSlot` (only `'primary-weapon'` so far), and
  `repairLoadout` returns the `LoadoutSlot`s it replaced (DEC-354 (3)). `validateLoadout`,
  `autoBuildLoadout` (from the Legend's class `defaultLoadout`), `repairLoadout` (auto-builds each broken slot) and
  `loadoutContentOf` (the same rules over display content) are public; the client's weapon
  choices are the weapons `validateLoadout` accepts. `SpawnLoadoutPolicy` decides a spawn's
  loadout: `Placement.loadout` when it passes for that class. Else it uses the auto-build of the
  loadout's Legend when that Legend is of the spawned class, and the class default
  (`specId: null`) in every other case. A Legend given no loadout gets the class default too.
  Besides the rules it checks that the loadout is for the spawned class (`class-matches-legend`),
  a check only a spawn can make. `Simulation` builds it over the match's Legend classes and
  weapons and the Legends (`SimulationOptions.specs`, default `LEGEND_SPECS`), logs a
  rejection at WARN as the `loadout-rejected`
  diagnostic event (`DiagnosticEventMap`, scope `core.loadout`; DEC-354 (3)) and injects it into
  `EntityFactory` as the `LoadoutResolver` port of its `LegendEquipment`, so `entities/` imports
  only loadout types. The human `RosterSlot` carries the player's saved loadout, so it is part of
  `ReplaySetup`; `StateHasher` hashes a Legend's weapon (`Combat.weaponId`), so a replay of that
  slot without its loadout diverges at the first checkpoint. The content rule
  `DefaultWeaponAllowedRule` checks at load that a class may carry its own `defaultLoadout` weapon
  (it shares `isWeaponAllowedFor` with `WeaponAllowedRule`). Since `feat/loadout-per-legend` the
  client saves loadouts per Legend (`specId`, DEC-354 (1)), and core finds a Legend's class
  (DEC-418 (2)): `Loadout` has `classId` and `specId: string | null`, `autoBuildLoadout` takes the
  Legend id, `LegendOfClassRule` checks that the Legend belongs to the class, and the client never
  reads a Legend's class. Each bot has a Legend (DEC-61, DEC-102). Its `RosterSlot` carries
  that Legend's `specId` (DEC-378 (2), for its sprite) but no loadout, and `SpawnLoadoutPolicy`
  does not read `Placement.specId`. So a bot spawns with its class default (`specId: null`). The phase 4 plan (Sprint 4.5) schedules the
  fix.
  The per-Legend start weapons (DEC-57) come with the weapon PR. No `Loadout` component yet: the
  Legend reads its weapon from the spawn context, and in-match changes (MVP-if-time) are not
  built.

- **BuffTower aura statuses (`feat/map-work-forts-towers`, DEC-315 (4), 2026-11-21).**
  `tower-aura-buff` and `tower-aura-debuff` are ordinary statuses
  (`content/status-effects/towerAuraBuff.ts`, `towerAuraDebuff.ts` hold their modifiers and
  duration), applied and ended through the match's one applier by `StructureAuraSystem`
  (07 §13). `StatusModifierStep` reads them like any other status, so no damage step was added.
- **Progression (PR #31, SCRUM-426).** Legends install `Aether` (own component, O1) and
  `Progression` (`xp`, `level`, `curveId`). Level curves are a catalogue
  (`content/progression/levelCurveCatalogue.ts`), shape-checked at load (`loadLevelCurves`) and
  injected into `ProgressionSystem`, the content rules (`KnownLevelCurveRule`) and
  `level-matches-xp`; `addXp(amount, curve)` takes the resolved curve. `ProgressionSystem` (after
  combat, before death) subscribes to `entity-died`, prices the kill while the victim is still in
  the store (a mob's own `xpValue`; a Legend by victim level, `xpSources.ts`), pays nothing for a
  self or ally kill (O5), and in its own pass emits `xp-gained` and gives the XP to the killer
  only. A level-up raises max health by the class's share of base health and max aether, and heals
  and refills by the raise only while the Legend is alive (O3, O4). Structure XP is built (DEC-186: every
  Legend on the destroying team; a Legend waiting to respawn is paid as it returns, DEC-186). Team-kill XP is
  built for the capture point boss and the corner boss (DEC-237): a mob in `XP_SOURCES.teamKills` pays every Legend of
  its killer's playable team, not the killer alone, and each Legend gets at most the XP that lifts
  it `maxLevels` levels (`Progression.xpToReach`); a reward of `levels`
  instead lifts each Legend that many levels from where it stands inside its level, up to the cap,
  whatever the XP (`Progression.xpToAdvance`, DEC-371 E8a), and its `lastHitterLevels` goes to the
  last hitter in all: the killing Legend, or its team's Legend whose hit landed last
  (`LastLegendHits`, kept by `KillCredit`, DEC-416) (the Greater Boss: 2.5 and 5, DEC-371 E8b);
  `level-matches-xp` checks that the killer is on
  the recipient's team (`cause: 'team-kill'`). It listens to `entity-died` itself, not 12's
  `xp-granted` reward path. Camp XP is built: `camp-cleared` pays the camp's entry in
  `XP_SOURCES.campCleared`, keyed by camp definition id (the forest camps and the corner camp; a
  corner camp's boss also pays `teamKills`, DEC-393) (`cause: 'camp-cleared'`), one tick after the last mob's kill XP, and
  is owed like a kill when its Legend waits to respawn; `level-matches-xp` checks that the camp is
  a guard home with none of its own posts holding a guard (checkpoint-defender posts on the same
  home do not count). The bonus goes only to the Legend that killed the camp's last mob, and to
  nobody when a minion or turret lands that hit (DEC-375). The corner boss's capped XP and the
  corner camp's bonus together lift a Legend `maxLevels` levels at most; the bonus is paid uncapped,
  so the content values keep this true and `xpSources.test.ts` guards it (DEC-423). Checkpoint XP
  is built (`CheckpointAwards`, 07 §7). Basic-attack potency is built (DEC-380 (2)):
  `Progression.potency` and `BasicAttackLevelStep` (§9) multiply a Legend's weapon hit by
  `1 + basicAttackPerLevel × (level − 1)`, read when the hit lands; a hit on a structure uses the
  lower `basicAttackPerLevelOnStructures` (DEC-405). While walls, turrets, gates, forts and the
  palace are map objects (07 §13), the step also counts a map object whose kind is in
  `STRUCTURE_MAP_OBJECT_KINDS` (`content/maps/`) as a structure. A match mode can turn match XP
  off (`ProgressionContent.hasMatchXp: false`, a Duel's rule, DEC-380 (1)): `ProgressionSystem`
  then listens for no award (a cleared camp's and a checkpoint set's included), and the max-level
  start still applies. Not built yet: the minion-kill share radius (balancing.md "XP sources") and
  assists (their systems do not exist), ability potency per level,
  the structure rate for ability hits (DEC-422: a follow-up PR after `feat/ability-framework`
  and this rate are both on phase/3), `upgradeIds` and the ultimate charge rules. Numbers are
  `TUNE`; the curve and the Legend kill and structure XP follow DEC-190 (not final; the
  soak metric can change them) and live in `content/progression/`.
- **Legend respawn (`fix/legend-respawn`, GL-12, DEC-295).** FR-051 and DEC-80, with the
  owner's middle way (DEC-295). `RespawnSystem` runs just before `DeathSystem` in every match,
  after the Duel round: it queues every dead Legend of a playable team in `state.respawns`
  (`RespawnQueue`, hashed with the waiting Legend's own fields), and `DeathSystem` then withdraws
  it (`EntityStore.withdraw`), not retires it. After the fixed delay in
  `content/progression/legendRespawn.ts` the same Legend object returns at its team's Stronghold,
  facing the enemy Stronghold, with full health and aether and no status effects, movement or
  target; its id, level, XP, caps and loadout are its own. Only the ultimate's charge and cooldown
  survive death (kept apart from aether, DEC-295 (1)); every other ability comes back fully cooled
  down (FR-117). A bot laner picks its lane again by the current threat
  (DEC-295 (2)); a return ignores every cap (DEC-295 (4)). XP the Legend earns while it waits (its
  team's structure and boss awards, a kill its hit lands after it died) is owed on its queue entry
  and paid by `ProgressionSystem` in its pass after it returns (`legend-respawned` is buffered,
  cause `respawn`, DEC-186). `LegendReset` holds the reset `DuelRoundSystem` shares. The sovereign is not a Legend, so it never returns. The client leaves a greyed-out body
  where a Legend fell (`LegendBodies`). `RespawnSystem` reads `Health.isDead` just before
  `DeathSystem` rather than subscribing to `entity-died`: `entity-died` fires while the victim is
  still in the store, but the later pass also keeps any XP the Legend earns later in the same tick.
  The momentum-scaling timer (claudiodh, DEC-80) replaces the fixed delay.
- **Duel start at max level (`feat/duel-legend-max-level`, SCRUM-444).** In a Duel only,
  `Simulation` sets `ProgressionContent.legendsStartAtMaxLevel` from `DUEL_RULES`. Then
  `ProgressionSystem` raises each Legend to its curve's cap when it spawns (`entity-spawned`), with
  each level's health and aether raises. Only Legends are raised. The start is no award, so it
  emits no `xp-gained` and no `level-up` (`INBOX.md`, the DEC-36 item, question (1)).
  The raise is made in the listener, which is an exception to 03 §4 (a listener defers a state
  change to its system's pass): the roster spawns in the `Simulation` constructor, before any
  pass, so a deferred raise would show level-1 Legends for the first tick. The owner signed off
  the exception (DEC-406), and 03 §4 names it.
- **HUD (`feat/hud-and-character-select`, 2026-10-24).** §15's `PlayerSnapshot` does not exist
  in core yet. The client's `MatchBridge` joins the player's `EntitySnapshot` groups into
  `PlayerHudSnapshot` (`bridge/hud.types.ts`), as §15 sets (DEC-232); until `SnapshotSystem` fills
  `Snapshot.player` (Phase 4, sprints 4.5 and 4.7) the slot list is empty. Every value is nullable
  except the two ids and is `null` while core has no group for it (DEC-17); there is no
  `varietyId` or `statusIds` until a reader needs them, and two presentational slots,
  `weaponProgress` and `ultimatePips`, stay `null` until OQ-63 and OQ-64 give them a rule; its
  TSDoc states where each field comes from. Core now has the `Aether` and `Progression` components (the bullet above), and
  `EntitySnapshot` (`state/Snapshot.types.ts`) carries `health` and `progression` (`level`, the
  XP inside that level and `xpToNext`, `null` at the cap; `feat/hud-level-xp`, 2026-11-09), so
  the HUD's level and XP are live (INBOX HC-F6). Since `feat/hud-aether-bar` (2026-11-09),
  `EntitySnapshot` also carries `aether` (`current`, `max`) for every entity with `Aether`, and
  the HUD's aether bar is live (DEC-230).
  Aether regeneration is not built: no ability spends aether yet, and the rate and whether
  structures refill it stay open (OQ-56, DEC-230 (2)). The record lands in
  `hudSlice`, not `matchSlice`; each slot is drawn by `AbilitySlot` through `selectHudSlotView`.
  The kit's display names and icons come from the display catalogue the client builds at boot
  (core's `loadDisplayContent()` plus its own presentation data, `game/content/hudPresentation.ts`,
  published as `content-catalogue`), joined with the player's selection by `selectHudKit`; there
  is no `hud-kit` event. The slot display names are `null` and the icons are client-side asset ids
  until ability content exists (INBOX HC-Q3); a live match shows only the art that fits the picked
  Legend (its class's emblem and gadget) and leaves every other frame empty (DEC-101, DEC-114).
  The held weapon (DEC-354 (2), `feat/loadout-per-legend`): every entity with `Combat` has the
  snapshot group `combat`, the art is `HUD_PRESENTATION.weaponArt` in `hudPresentation.ts`, and
  `buildDisplayCatalogue` checks at boot that each key is a core weapon and each art is in the
  asset manifest. The per-class and per-Legend weapon art of DEC-114 is removed. The `xp` and `xpToNext` comments of the
  `progression` group in [03 §5](03-game-model.md#5-snapshot) (in §15's `PlayerSnapshot` until DEC-232) record the
  owner's reading of the XP ring (2026-10-18).

## Related

- [03-game-model.md](03-game-model.md): `cast-ability`, `GameEvents`, `Snapshot.player`, determinism.
- [04-entity-architecture.md](04-entity-architecture.md): `Legend`, `LegendDefinition`, the `Abilities`, `Progression`, `Loadout` and `StatusEffects` components, strategies.
- [07-structures-obstacles-and-destructibles.md](07-structures-obstacles-and-destructibles.md): `Health`, shields, `damageMultipliers`.
- [09-hardware-abstraction.md](09-hardware-abstraction.md) and [13-game-interface.md](13-game-interface.md): `InputAction`s, `<KeyGlyph/>`, `AbilityBar`.
- [11-game-ai.md](11-game-ai.md): bots casting through the same commands; boss moves as effects.
- [15-diagnostics-and-runtime-testing.md](15-diagnostics-and-runtime-testing.md): the invariants in §16.
- [17-extension-recipes.md](17-extension-recipes.md): recipes R8–R10.
- [../reference/game-design/06-abilities-and-progression.md](../reference/game-design/06-abilities-and-progression.md), [07-weapons-and-artifacts.md](../reference/game-design/07-weapons-and-artifacts.md), [08-loadout.md](../reference/game-design/08-loadout.md): the design these sketches implement.
- [../reference/suggestions/more-abilities.md](../reference/suggestions/more-abilities.md) and [balancing.md](../reference/suggestions/balancing.md): the effect catalogue, the status table and the priced values.
- [../plan/phase-4-legends-abilities-and-loadouts.md](../plan/phase-4-legends-abilities-and-loadouts.md): the sprints that build this.
- Research: [game architecture §2, §9](../research/game-architecture-and-performance-research.md); [persistence C3](../research/persistence-input-diagnostics-research.md).
