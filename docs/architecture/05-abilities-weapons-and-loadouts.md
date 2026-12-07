---
title: Abilities, weapons and loadouts
description: How abilities, ultimates, artifacts, weapons, status effects, loadouts and progression are built from content definitions plus a small set of effect and restriction strategies, and why adding any of them touches one content file, at most one class and one registry line; read this before touching abilities/, combat/, loadout/ or the ability and weapon content.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-12-06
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
    'docs/decisions/0026-ability-framework.md',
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
restrictions to abilities should all be extremely simple". Everything below is a **sketch**; §18
says what is built and where the code differs (ADR 0026).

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
  CMD[cast-ability command] --> APPLY[applyCommand: CastValidator]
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
`statusId`, `definitionId` and `projectileId` resolves, every variety patch path exists, every
id in a class's `abilityPool` is an ability of that class, each kit (the class's `defaultKit`
and a Legend spec's own `kit`) takes its ids from that pool with its first three of
`slot: 'ability'` and its last of `slot: 'ultimate'` (DEC-198; ADR 0026 decision 1), and each
class's `allowedArtifactIds` have `slot: 'gadget'`. A typo fails at boot, never mid-match.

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
methods (`Health.applyDamage`, `Movement.push`; ADR 0026 decision 4), the `StatusEffectApplier`
and the `DamagePipeline`, never each other and never a system (rule 12). The catalogue, aligned with
[more-abilities.md §1](../reference/suggestions/more-abilities.md#1-the-abilityeffect-catalogue-these-proposals-compose):

| `kind`       | Class (`abilities/effects/`) | Does                                                                                                    | Key spec fields                                                     | Status                                       |
| ------------ | ---------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------- |
| `damage`     | `DamageEffect`               | Damage to every target in `shape` through `DamagePipeline`                                              | `amount`, `damageType`, `shape`, `falloff?`, `structureMultiplier?` | MVP                                          |
| `heal`       | `HealEffect`                 | Restores base health to allies in `shape`                                                               | `amount` or `fractionOfMax`, `shape`                                | MVP (Revive; Sanctuary proposed)             |
| `buff`       | `BuffEffect`                 | Applies a positive `StatusEffectDefinition` to self or allies                                           | `statusId`, `durationSeconds?`, `stacks?`, `shape`                  | MVP (Veil, Imbue, Berserk, passives)         |
| `debuff`     | `DebuffEffect`               | Applies a negative status to enemies                                                                    | `statusId`, `durationSeconds?`, `stacks?`, `shape`, `filter?`       | MVP (Shockwave, Rip & Tear)                  |
| `dash`       | `DashEffect`                 | Moves the caster along `aim` with swept collision; collects units on the path                           | `distance`, `durationTicks`, `teleport?`, `onPath`, `onEnd`         | MVP (Blade Runner, Fury dash, Meteor Fall)   |
| `knockback`  | `KnockbackEffect`            | `Movement.push` from the centre, less for heavier targets, summed per tick; `knockup` adds `knockup`    | `distance`, `knockup?`, `shape` (DEC-208; ADR 0026 decision 4)      | MVP (Slam, Shockwave, Nova)                  |
| `zone`       | `ZoneEffect`                 | Spawns an `EffectZone` (`Zone` family, kind `effect-zone`) with a lifetime; children `onEnter`/`onTick` | `shape`, `lifetimeSeconds`, `everyTicks`, `follow?`, `grow?`        | MVP (Death Ray, Nova, flame trail)           |
| `projectile` | `ProjectileEffect`           | Spawns a `Projectile` (not pooled, DEC-309); children `onHit`; `pierce` or burst                        | `projectileId` (speed, width, range; DEC-343), `pierce?`, `onHit`   | MVP (weapons; Hamstring proposed)            |
| `summon`     | `SummonEffect`               | Spawns entities from a definition, owned by the caster, with an expiry (`RemovalCause` `'despawned'`)   | `definitionId`, `count`, `lifetimeSeconds`, `controllerId?`         | MVP-if-time (Soul Orb; Shield Wall proposed) |
| `reveal`     | `RevealEffect`               | Grants allied `Vision` over an area or marks targets                                                    | `shape`, `durationSeconds`, `markStatusId?`                         | post-MVP (Eagle Eye; `Vision` beyond MVP)    |
| `revive`     | `ReviveEffect`               | Returns an intact allied corpse to play at a health fraction                                            | `healthFraction`, `corpseMaxAgeSeconds`, `reviveLockoutSeconds`     | MVP (Magus default action)                   |

Shapes and filters are shared types: `EffectShape` is `self`, `circle { radius }`,
`cone { reach, arcDegrees }` (a reach past the caster's body edge and an arc in degrees, the
words of the weapon sweeps; DEC-382, `INBOX.md` HC-B43 (4)), `line { length, width }` or `path`
(the dash capsule);
`TargetFilter` is `{ team: 'allies' | 'enemies' | 'all'; includeSelf?; facing?: 'toward-caster';
families? }`. Cones and "facing" are dot products on unit vectors, so they are deterministic across
browsers. Every spec may carry `delaySeconds` (converted to `delayTicks`), which is what turns a
list of effects into a timeline. `EffectZone` is a new concrete `Zone` kind (depth 2) carrying an
`AreaEffect` component (`casterId`, `abilityId`, `varietyId`, step path, `expiresTick`,
`nextTick`; `Recommendation:`) so its state is ids only; a `Projectile` likewise carries a
`payload` naming the weapon attack or the ability step whose `onHit` list runs on impact (an
impact kind with its data, landed by the `ProjectileImpact` of that kind, §10).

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
once by `LoadoutValidator` (§12), so `CastValidator` never asks "which class am I?" (ADR 0026
decision 2).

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
  | 'restricted'
  | 'unavailable'; // the ability has no effects yet (ADR 0026 decision 3)

export class AbilityRuntime {
  public readonly slot: AbilitySlot;
  public abilityId: AbilityId | null;
  public varietyId: VarietyId | null;
  public cooldownUntilTick: number; // stamped at cast, never decremented per tick
  public charge: number; // 0..1, ULTIMATE_SLOT only; written by ProgressionSystem only
  public pendingCast: Aim | null; // set by applyCommand, consumed by AbilitySystem the same tick
  // No cast rule here: abilities/CastValidator decides (§7; ADR 0026 decision 2).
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
`AetherRegenSystem` refills it every tick (DEC-201; ADR 0026 decisions 5 and 6). The rate is set
for the class's base capacity and grows in the same ratio as the maximum aether, so a full refill
takes the same time at every level. An allied BuffTower or Stronghold aura raises it; the
Stronghold's bonus shrinks with the share of its team's BuffTowers that have fallen. The rate,
the bonus and the aura radius live in `content/abilities/aetherRegen.ts`. The ultimate uses
`charge` instead: it fills from kills, assists and objective damage, never passively, and loses
a small `N%` on death
(`TUNE`, game doc). A match mode can also give each Legend a start share of the meter as it spawns
(a Duel's half meter, DEC-380 (1); FR-059's list of sources is under revision for it). The numbers are one typed record in `content/progression/ultimateCharge.ts`
(its type in `content/progression/progression.types.ts`), priced by the `UltimateCharge` helper
that `ProgressionSystem` owns, the only writer of `charge` (DEC-283 (3), HC-B7):

```ts
// Sketch: packages/core/src/content/progression/progression.types.ts
export type UltimateChargeDefinition = {
  readonly fullMeter: number;
  readonly legendKill: number;
  readonly assist: number; // paid on `assist-earned`, scoring's own window (DEC-79)
  readonly mobKill: Readonly<Record<MobKind, number>>; // by weight class
  readonly structureDamagePerPercent: number;
  readonly bossDamagePerPercent: Readonly<Record<string, number>>; // by mob definition id
  readonly bossKill: Readonly<Record<string, number>>; // by mob definition id, in place of mobKill
  readonly checkpointReached: number; // each Legend present
  readonly deathLoss: number; // TUNE: "a small N%" (game doc)
};
```

A new source of charge is one field here and one listener in `UltimateCharge`. Mid-match class
switching (**post-MVP**; its ultimate setback on a switch is in
[06-abilities-and-progression.md](../reference/game-design/06-abilities-and-progression.md)
"Ultimates", marked "needs work") adds its own field when it arrives; the MVP class is fixed for the match. Ultimate Plus (**MVP-if-time**) is a variety with `unlockLevel`, not a second
ability.

## 7. Cast lifecycle: `applyCommand` and `AbilitySystem`

1. `InputMapper` (human) or a controller (bot) enqueues `cast-ability { actorId, slot, aim }`
   ([03 §3](03-game-model.md#3-commands)); gadgets are the same command with `slot: 'gadget-1' |
'gadget-2'`, so artifacts need no second path.
2. `CommandApplySystem` → `applyCommand`: the actor is alive and owns the slot; the
   `CastValidator` that `Simulation` injects into the handler (ADR 0026 decision 2) checks that the
   ability is built, then `casting`, the `cannot-cast` flag on `StatusEffects`, the countdown hold
   (DEC-88) and the caster not in the air (DEC-420 (4); a basic attack does not pass here), then
   cooldown, charge (an ultimate) and aether, targeting range, each step's own checks
   (`AbilityEffect.casterBlockedBy`, then `aimBlockedBy`) and every restriction in order. Two
   kinds of ability may cast in the air: a gadget (DEC-474) and an ability with a step of its own
   that moves its caster, a dash or its teleport variant (DEC-466). The effect strategy states that
   it moves its caster (`AbilityEffect.isCasterMotion`), so a new kind of motion joins the rule
   without a change to `CastValidator`. Failure emits `command-rejected { command, reason }` (the
   HUD greys the slot with the reason); success sets `pendingCast`.
3. `AbilitySystem` (after `AiSystem`, before `MovementSystem`) walks Legends in id order: for each
   `pendingCast` it checks the cast again with the same `CastValidator` (a cast that now fails
   emits `command-rejected` and spends nothing; ADR 0026 decision 2), spends aether or zeroes
   `charge`, stamps `cooldownUntilTick = tick +
cooldownTicks` (cooldowns start at cast), builds the `CastInstance` and emits `ability-cast {
casterId, abilityId, slot }`; then it advances every live `CastInstance` (wind-up, due steps,
   channel interruption when an `interruptedBy` status is present) and ticks every `EffectZone`
   (its `onTick` children) through the same effects. `AetherRegenSystem` runs right after it, so
   a cast pays before the tick's refill (ADR 0026 decision 6). While a cast is in progress (steps
   still wait, DEC-465) or a push still moves the caster (a dash or a knock-back, DEC-481), the
   caster does not take off: `JumpSystem`, after `AbilitySystem`, reads both, so a held jump key
   jumps on the first tick free of both. An ability whose result lasts (a placed wall) ends its
   cast when it places the object.
4. Effects mutate components and the pipeline; deaths resolve in `DeathSystem`; nothing here calls
   another system.

Each targeting strategy in `abilities/targeting/` states `usesAim`: whether the cast reads the
aim the player gives it (false for a cast that aims itself, such as Fury's dash). The registry
binds it to each ability and `loadDisplayContent` publishes it as `AbilityDisplay.usesAim`
(§15), so the client decides "cast at once, no pointer needed" from the ability in the slot,
never from the slot or the targeting kind (DEC-283 (8), `INBOX.md` HC-Q62 (1)).

Passives (`slot: 'passive'`: Wrecking Run, Erudition, Necromancy) are permanent `buff` effects,
so they are ordinary statuses with modifiers. A Legend's passive is its spec's, else its class's
default (`passiveOf`). `Abilities` holds it and marks it due at spawn. `AbilitySystem` puts on each
due passive first in its pass, casters in id order, before the queued casts: no price, no cooldown
and no `ability-cast`. `Legend.onSpawn` cannot do it, because an entity cannot reach the match's
`StatusEffectApplier`. So a Legend that spawns later in a tick gets its passive on the next tick. A
reset of the Legend (`LegendReset`: a respawn or a Duel round reset) removes every status and makes
the passive due again, and it is back on the next tick, before combat. At boot, `checkStatusLinks`
rejects a passive step that is not a `buff` of a status that lasts until removed (DEC-338, DEC-361).
A passive can also be a block of movement numbers that the movement code reads every tick: Wrecking
Run's build-up and slide are the Sentinel's `movementProfile.momentum` (10 §2; DEC-330, `INBOX.md`
HC-B29 (2)).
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
  readonly endsOnHit?: boolean; // ends when its holder hits or is hit (Veil, DEC-327); absent = no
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
`DamagePipeline` and `AbilityRuntime` each read one number.

A status with `endsOnHit` (Veil) ends when its holder hits or is hit: the act of hitting ends it,
not the damage (DEC-327). A hit is a `damage-applied` that names the holder as target or
attacker, except a periodic status tick (`source.kind: 'status'`), or a `status-applied` of a
`debuff` from another entity, on the one struck and on the one credited. So a bleed that was on
before Veil keeps ticking and the Veil stays. Build readings, not the owner's words (DEC-327): a
buff from another entity (an ally's aura) and a status from the holder itself do not end it
(Veil is itself a status its holder applies); a debuff from no one ends it on the one struck, as
damage with no attacker does. A hit that touches an enemy ends it also when the hit does nothing
(DEC-343, HC-Q79): a hit that the damage pipeline blocks to 0 (an unbreakable structure), and a
debuff the target refuses (hard control on a `control-immune` target). Lane A's attack rework
builds this, because it decides contact in one place (§18 states what is built today).
`StatusEffectSystem` holds this one end rule
(DEC-267): a hit marks the status as broken, and the system's next pass removes it
(`status-expired`, no `onExpire`). A broken status stops at the hit: `StatusEffects` recomputes
without it (no flags, no modifiers), it neither ticks nor runs out, and the snapshot leaves it
out. A status that has already run out when the hit lands ends by expiry, once.

Mode semantics and the full id table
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
the applier. Readers: `MovementSystem` (`moveSpeed`, `acceleration`, `cannot-move`), `CombatSystem`
(`cannot-attack`; `attackSpeed`, fixed when a hit lands), `StatusModifierStep` (`damageDealt`, `damageTaken`); `CastValidator` (`cannot-cast` and the `aetherCost` stat, §18); `BodySizeSystem` (`size`, the body's radius, §18 "Berserk"). Whether the applier's `remove` / `expire` (and so `status-expired`) are covered by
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
runs before movement. Fury adds two optional status fields, `onHit` and `grants` (§18, "Fury").
Veil adds a third, `endsOnHit` (above), and the readers of `untargetable` and `hidden` (§18,
"Veil").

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
source, path?)` is built. `DamagePipeline` is the only caller of `Health.applyDamage`:
through `apply`, through `kill(state, targetId, source)` and through `collapse`, a fall that no step
changes (a building's contents, a wall turret on its fallen pylon, DEC-388). `kill` deals the target's
whole health, shields included, past every step, with the same events and kill credit as a lethal
`apply`; the gem eruption's blast uses it, so no modifier lets a unit in the zone live (DEC-371 "BOSS
guards" C). Each modifier above is a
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
export type WeaponClass = 'glove' | 'bow' | 'sword' | 'spear' | 'battle-axe' | 'staff' | 'shield';
export type AttackStrategyId = 'melee' | 'melee-sweep' | 'ranged-projectile' | 'beam'; // 'beam' reserved (04 §4)
export type WeaponAttack = {
  readonly strategy: AttackStrategyId;
  readonly reach: number; // metres from the body edge; a melee attack adds the class's part, LegendDefinition.meleeReach (DEC-305)
  readonly arcDegrees?: number; // 'melee-sweep' only: above 0, at most 180 (DEC-304)
  readonly damage: number;
  readonly damageType: DamageType;
  readonly intervalTicks: number;
  readonly projectile?: ProjectileLaunch; // ranged only: { projectileId, falloff }; the flight (speed, radius, range) is the ProjectileDefinition by id (DEC-314)
  readonly onHit: readonly AbilityEffectSpec[];
};
export type WeaponDefinition = {
  readonly id: WeaponId;
  readonly displayName: string;
  readonly weaponClass: WeaponClass;
  readonly attacks: readonly WeaponAttack[]; // attacks[0] is the basic attack; an attack mode picks another (melee: the first melee attack, DEC-308)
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
(`attack(self, aim, attack, ctx)`, with `AttackAim { targetId, direction, point }`,
[04 §4](04-entity-architecture.md#4-strategies-behaviour-that-varies-by-kind)):
`MeleeAttackStrategy` applies `damage` and `onHit` to one target in the tick;
`MeleeSweepAttackStrategy` does the same to every live enemy body in the wedge in front of the
attacker (its radius is the body radius plus `reach`, its angle is `arcDegrees`); `RangedProjectileAttackStrategy`
spawns a `Projectile` (not pooled, DEC-309) whose `payload` carries its impact as plain data by
impact kind (a weapon's: the attack). `ProjectileSystem` flies every shot, straight or in an arc
(below), and hands the hit to the `ProjectileImpact` of its kind (`WeaponImpact`: the damage with
its fall-off, or a blast, then the on-hit steps); an ability's shot is one more kind and one more impact class, and no
`projectile-hit` event is needed (DEC-314). `Combat` holds a unit's attacks by mode, resolved once
at spawn by one selector per mode, so `'heavy'` is one more selector (DEC-314). A heavy attack arrives as `attack-target` with `mode: 'heavy'`
(`Recommendation:` one optional field on the existing command; **MVP-if-time**) and uses its own
cooldown on `Combat`; a parry is a `parrying` status with a window. Non-unique weapons are usable
by any class (reference 07: the class table's bias is a bias); `uniqueTo` locks the class weapons.

A straight shot flies from the attacker's centre until it hits an enemy body or a wall, or reaches
its `ProjectileDefinition.range` (metres from the origin). It passes through allies, as the
Hamstring blade does (DEC-269). A walk-on polygon of an outline (a palace floor, a gate's passage)
is ground units stand on, so a shot flies over it unless the shot aims at that entity: its locked
target, or an aim point on its walk-on polygons from outside them (DEC-314, DEC-322 (1)). A solid
polygon (a fort, the Stronghold's outer walls and throne) stops every shot (DEC-386 (1)), except a
solid polygon that shots cross (a camp fire's body, DEC-386 (2), HC-Q105, `Outline.shotsCross`):
only a shot aimed at its entity stops on it. A body
that takes no damage now (its collider is unbreakable, for example a forest camp) stops every shot
and takes no damage (DEC-317 addendum). `CombatSystem` fires an attack without a line-of-fire check,
for every unit, so a shot
into a wall ends there (DEC-317 addendum). A bot holds its ranged attack only with a clear line
(`LineOfFire`: the shot touches the target within its `range` and before a wall or a body that
stops a shot); else it drops its lock and moves for a clear shot (11, DEC-193). A shot that touches its target and another body at the same point hits its target:
a palace wall whose face is the palace floor's edge does not take a shot fired at the floor
(DEC-317 (8)). At its range it stops.
The move that ends there is swept like every other move, so a body under the end point takes the
hit: an arrow damages what it lands on (DEC-322 (2)). A walk-on floor that the shot does not aim at
takes nothing there either (the owner's HC-Q78 note: "walk-on floors shouldnt take damage"). With
no hit, the shot ends: it hits nothing more and stays for its `endDuration` (a bolt's mist fading,
an arrow lying on the ground), then it is removed. `slowFrom` (at most `range`) is where the shot starts to ease to
that stop; equal to `range`, the shot flies at full speed to the end. Its damage drops in a straight
line from the attack's `falloff.fullTo` to `falloff.floor` at `falloff.floorAt`, and stays at the
floor after that (DEC-306). A weapon with a melee attack beside its default attack also takes
`attack-target` with `mode: 'melee'`: the unit attacks with that melee attack (the Magus staff's
melee, on its own rebindable action, DEC-308). `mode` is the same optional field as the heavy
attack's. The basic and melee attacks share the unit's one cooldown (a reading of DEC-308).

An arc shot (`ProjectileDefinition.isArc`; DEC-341 (4), DEC-342) comes from above. Nothing stops
it in the air: no wall, body or map edge. It flies to its aim point and no further (its
definition's `range` is the cap), lands on the body under it that a straight shot would stop on
and that can take damage, or on bare ground, and then ends as a straight shot does. It needs no
clear line of fire, only its range. An attack with a `splash` bursts where its shot lands: every
live enemy unit whose circle meets the blast circle takes the damage, which falls from full at
the centre to the splash's edge multiplier at its radius. Structures and allies take nothing.
The blast finds its units through `AreaHitQuery`, the one area-hit rule (DEC-322 (3)). Which
shots arc and the splash numbers live in `content/projectiles/` and the attack's `projectile`
data.

**Lit shots (HC-Q89, DEC-345).** A shot flies over a map shape flagged `canShotsCross` (a map
builder sets the flags, 10 §7). A shot whose definition has `litOnHit` steps catches fire when it
flies over a shape flagged `canLightShots` (`CollisionQuery.lightsShot`, 10 §7) before it reaches
the body it lands on. It stays lit
until it lands or ends. Where a lit shot lands damage, `ProjectileSystem` runs its `litOnHit` steps
on the body through the `StepRunner` port (`HitEffects.runSteps`), as the attack's `onHit` runs:
one cast named after the weapon that fired it, credited to the owner (or to the payload as the
`Shooter` when the owner is gone). Content decides which shots can catch fire and what a lit shot
does: each projectile's `litOnHit` in `content/projectiles/` (authored in seconds, loaded in ticks
by `loadProjectiles`, checked against the ability registry at boot by `checkAttackLinks`), and the
statuses those steps apply in `content/status-effects/`. A shot with no `litOnHit` flies over such
a shape and does not catch fire. A body with no `StatusEffects` takes the shot's damage and no
status.
`ProjectileFlight` holds whether a shot is lit; the hash, `EntitySnapshot.projectile` and the
client's look of the shot follow it.

| Weapon (`id`)                                    | Class      | Attacks (`TUNE`, reference 07)                                                          | Unique to | Status                 |
| ------------------------------------------------ | ---------- | --------------------------------------------------------------------------------------- | --------- | ---------------------- |
| Raptor Talons (`raptor-talons`)                  | glove      | melee physical; `onHit: bleed`                                                          | —         | MVP                    |
| Obsidian bow (`obsidian-bow`, name pending)      | bow        | ranged magical projectile; `onHit: sundered` (stacks)                                   | —         | MVP                    |
| A Fine Line (`a-fine-line`)                      | staff      | melee physical + ranged magical, both `pierce`                                          | —         | MVP                    |
| Staff (`magus-staff`)                            | staff      | melee physical, ranged magical; `grants: ['spell-potency']`                             | magus     | MVP                    |
| Long sword (`long-sword`)                        | sword      | melee physical (DEC-387 W1)                                                             | —         | MVP (DEC-387)          |
| Great sword (`great-sword`)                      | sword      | melee physical; heavier, harder and wider than the long sword (DEC-387 W4)              | —         | MVP (DEC-387)          |
| Wuuthrad (`wuuthrad`)                            | battle-axe | melee physical, long reach; heavy: `concussion`; `damageMultipliers.sentinel`           | —         | MVP-if-time            |
| Lightbringer (`lightbringer`)                    | sword      | melee magical + physical; heavy (cooldown): stun, concussion, blind; parry: blind, stun | —         | MVP-if-time            |
| Dual blades (`dual-blades`)                      | sword      | fast melee (DEC-387 W2); throwable (a persistent projectile, retrieve or regenerate)    | warrior   | MVP; throw MVP-if-time |
| Bastions (`bastions`; reference 07's Barricades) | shield     | heavy, slow melee, dual-wielded; post-MVP: lock, `mass`, moving collider, knockback     | sentinel  | MVP (DEC-407)          |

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
`weapon` argument, and `allowedClasses` / `uniqueTo` enforcement in a loadout (`WeaponAllowedRule`,
SCRUM-290).

**Implementation status, 2026-11-20 (branch `feat/ranged-attacks`, PR 1; DEC-300, DEC-314).** Ranged attacks
are built. `AttackStrategyId` is `'melee' | 'ranged-projectile'` (`'beam'` is not built).
`UnitAttack` is a union: `MeleeAttack` or `RangedAttack`, and a `RangedAttack` carries
`projectile: { projectileId, falloff }` (`content/units/units.types.ts`). The Magus staff's basic
attack is ranged, and `obsidian-bow` exists. Projectile content is in `content/projectiles/`
(`magusBolt.ts`, `arrow.ts`, `projectileCatalogue.ts`, `loadProjectiles`). All numbers are `TUNE`
(DEC-306, DEC-310). Content validation checks that every weapon's projectile id exists
(`KnownProjectileRule`, which `loadWeapons` also runs). `RangedProjectileAttackStrategy` spawns the
`Projectile` at the attacker's centre through `AttackContext.factory` (required: a missing factory
does not compile). Its `ProjectilePayload` holds the owner, team, source, the entity it was fired
at (`targetId`, `null` for none), its impact (`{ kind: 'weapon', attack }`), the origin and the
owner's level at firing (`ownerLevel`, 1 without `Progression`; PR 4). The
shot flies straight at the target's facing point, with no lead. Stand-in until PR 2 (melee sweeps,
phase 4 sprint 4.4): the player fires only at a target under the cursor (`attack-target`), not
along the aim DEC-184 sets. A bot holds its ranged attack only with a clear line of fire
(`state/LineOfFire`, with the shot's radius from its `ProjectileDefinition`); PR 2 removed the
same check from `CombatSystem` (DEC-317 addendum). The projectile is not pooled (04 §11, DEC-309). Shot endings (DEC-306) are built: `ProjectileFlight` holds `range`,
`slowFrom` and the ending countdown; `physics/flightSpeed` caps the shot's speed each tick through
`Movement.limitSpeed`, so it stops exactly at `range`, ends, and is removed as `consumed` after
`endDuration`. `EntitySnapshot.projectile` (`flownShare`, `ending`) lets the client draw the
slowing and the ending. The staff's melee attack is on its own action (DEC-308): `attack-target`
has an optional `mode` (`AttackMode`, `'basic' | 'melee'`, in `content/units/units.types.ts`);
`Combat` holds the attacks by mode (`UnitAttacks`, resolved at spawn by
`content/units/attacksByMode`), with one shared cooldown; `EntityStore.setAttackTarget` refuses a
mode the unit has no attack for (`Combat.hasMode`, `cannot-attack`); the client's `melee-attack`
action (default F) sends it, and a Duel seat's `isMeleeAttacking` intent does the same.
`ProjectileSystem` (in the pipeline directly before `CombatSystem`) sweeps each shot and hands a
hit to the impact of its payload's kind (its `impacts`, composed in `DefaultSystemPipeline`). The
`ProjectileImpact` interface is in `combat/ProjectileImpact.types.ts`, so both `combat/` and
`abilities/` can implement it; it is not in `StrategyRegistry`, because `entities/` may import
neither and an ability's impact needs the match's services. `WeaponImpact` applies damage times
`falloffMultiplier` through `DamagePipeline`, then the shot's attack's own `onHit` steps and the
owner's statuses' `onHit` steps (PR 4) through
the `HitRunner` port (`state/HitRunner.types.ts`, which `HitEffects` satisfies); the shot is then
removed with cause `consumed`. No `projectile-hit` event exists (DEC-314). Still not built: `heavyAttack`, `parry`, `grants`, the flex attack,
`a-fine-line` and turret lead.

**Implementation status, 2026-11-22 (branch `feat/melee-sweeps`, PR 2; DEC-184, DEC-304, DEC-305,
DEC-319).** Melee sweeps, class reach and aimed attacks are built. The talons, Wuuthrad and the Magus
staff's melee attack are sweeps; mobs keep the one-target `melee` attack. The wedge geometry is
`utils/sector.ts`. One hit rule serves weapon sweeps and ability areas (`state/AreaHitQuery`,
DEC-322 (3); `abilities/TargetQuery` is a thin adapter over it): a walk-on outline is hit only when
the hit aims at it (DEC-322 (1)), and a body that takes no damage now is never hit. Shots and
`LineOfFire` use the same module's `stopsShot`, and a shot fired along an aim names the walk-on
body under the aim point (`aimedBodyOf`; a structure before a map object). Every contact reports
its bodies once through `EntityStore.recordHits`, so the AI sees every body a unit attacks, not
only its lock (`Combat.recordHits`, `EntityStore.victimsOf`, DEC-322 (2), DEC-333 (1)). The client draws the arrow's arc from
`EntitySnapshot.projectile.flownShare` (`views/ProjectileView`). A new command,
`attack-aim { actorId, aim: Vec2 | null, mode? }`, sets an aim point on `Combat` (a target or an aim
point, never both; `stop` clears both). With an aim point, `CombatSystem` turns the unit to the point
each tick and attacks along the line when off cooldown, with no reach check and no line-of-fire
check. The player's held attack button and melee key send `attack-aim` (client `PlayerCommands`,
Duel server `SeatCommands`); the developer explorer's clicks stay `attack-target`. This ends the PR 1
stand-in above: the player now fires along the aim, not only at a target under the cursor.
`StateHasher` hashes the aim point only when one is set. `Combat.recordSwing` keeps the last sweep
(not hashed), `EntitySnapshot.swing` sends it, and the client draws a fading wedge
(`views/swingWedge.ts`). Still not built: the PR 3 weapons and their arcs (dual blades, great sword,
Bastions), two arcs for a dual-wield weapon (DEC-304, an idea), `heavyAttack`, `parry`, `grants`,
the flex attack and `a-fine-line`.

**Implementation status, 2026-11-27 (player-stack fold U5, `chore/ranged-attacks-fold`; DEC-292).**
One change to the note above: a body that takes no damage now is never hit, except the Cathedral
gem (`EntityStore.ignoresHits`). A weapon sweep, a straight shot or a damaging ability area that
touches the gem lands on it. The damage pipeline blocks the damage, and the gem strikes the hitter
(07, "Implementation status", Cathedral gem).

**Implementation status, 2026-11-22 (branch `feat/wall-turrets`, part 2).** An attack's own `onHit`
steps run (§10 `WeaponAttack.onHit`). `AttackBase` has an optional `onHit`, authored in seconds
(`AuthoredUnitAttack`) and loaded in ticks (`UnitAttack`, `attackInTicks`, DEC-241), as a status's
`onHit` is. `loadWeapons` and `loadTurrets` load it. `HitRunner.afterHit` takes the attack that
struck: `HitEffects` runs that attack's `onHit` first, then the `onHit` of the attacker's statuses.
A shot keeps the attack it was fired with (`WeaponImpact` passes the payload's attack), and the two
melee strategies pass the attack they used. `abilities/checkAttackLinks` checks the steps of every
weapon attack and turret ammo against the ability registry at boot, as `checkStatusLinks` checks a
status's `onHit`. The first content that uses it is the heavy turret bolt's `concussion` (07 §5).
Bleed and sundered (lane A PR 3) are still to come as content. A shot that lands after its owner
left the store (a destroyed turret, a Legend that died while its arrow flew) still runs its attack's
own `onHit` steps (PR 4 critic round 2, S4; built in PR 4, since the lane A owner did not take it
into lane A PR 3). The shot carries its owner as it fired: `ProjectilePayload` holds the owner's
team, its level at firing (`ownerLevel`) and the origin, and `WeaponImpact` passes them to
`HitRunner.afterHit` as the `Shooter`. `HitEffects` then casts the attack's steps from the shot's
origin, at that level, named after the payload's source (the name `weaponSourceOf` gives a live
owner). The statuses' `onHit` steps need the live owner, so they do not run. The cast facts carry
the caster's team and position (`CastFacts.caster`), and `AreaHitQuery.find` uses them, so an
`enemies` area of a gone caster still spares that caster's allies; without them it reads the store,
as before. A dash step of a gone caster does nothing (`DashEffect`), and `EntityStore.recordHits`
ignores an unknown attacker. A live attacker's hit does not change. `attackInTicks` and
`timeProblems` now live in `content/timesInTicks.ts` with `stepInTicks`, shared by the loaders of
abilities, statuses, weapons and turret ammo.

**Implementation status, 2026-11-23 (branch `refactor/query-injection`, DEC-344 (3), DEC-359).**
The match builds one `AreaHitQuery`, one `ReachQuery` and one `TargetQuery` (`Simulation` and
`DefaultSystemPipeline`) and injects them. No class builds its own. The pipeline builds new ones
only when a caller (a test) leaves them out. Each user takes a narrow `Pick` of the methods it
calls.

**Implementation status, 2026-11-23 (branch `feat/tower-orbs`, DEC-342; arc shot and splash).**
How the design text above is built:

- **The arc shot.** `RangedProjectileAttackStrategy` cuts the shot's range (`ProjectileFlight`) to
  the distance to its aim: `AttackAim.point`, else the target's place. `systems/ArcLanding` picks
  the body under the landing point with `AreaHitQuery.stopsShot`: the shot's target if it is
  under it, else the first in store order. The shot then lodges for its `endDuration`, and the
  owner's hit record gets the bodies it landed on (`EntityStore.recordHits`). `LineOfFire` treats
  an arc shot as always clear. The turret bolts and the tower orb are arc shots; arrows and the
  Magus bolt stay straight. The client draws the arc and the shadow (`views/ProjectileView`) from
  `EntitySnapshot.projectile` (`isArc`, `range`).
- **The splash** (`ProjectileLaunch.splash`: `radius` and `edgeMultiplier`, validated by
  `KnownProjectileRule`). A neutral unit counts as an enemy. The edge fall-off is on top of the
  shot's own fall-off, and the on-hit steps run on each unit. `ProjectileImpact.land` returns the
  ids it landed on, and `ProjectileHit.bodyId` can be `null`. A straight shot with a splash bursts
  at its contact point. The client draws the blast from `EntitySnapshot.projectile.blastRadius`.
- The tower-orb values (`content/projectiles/towerOrb.ts`, `content/structures/turretAmmo.ts`)
  are the owner's answers (DEC-366); the footprint, the lead margin and the burst time stay `TUNE`.

**Implementation status, 2026-11-26 (branch `feat/shots-over-lava`; HC-Q105, DEC-386 correction,
HC-Q115).** The shot rule above names walk-on outlines. In the code, `AreaHitQuery.stopsShot` lets
a shot not aimed at a body fly over more bodies than that: the rule is in the 2026-11-26
correction note in 10 §7. So a forest camp no longer stops every shot, and the text above that
names it as a body that takes no damage does not hold for it. The owner is asked to confirm the
reading (`INBOX.md` HC-Q115). `LineOfFire` uses the same rule. 2026-11-27: he confirmed it
(DEC-409 (1)).

**Implementation status, 2026-11-26 (branch `feat/start-weapons`, lane A PR 3; DEC-387).** A Legend
spawns with the weapon of its spec. `LegendSpecDefinition.primaryWeaponId` (`string | null`) is the
start weapon; `null` falls back to the class's `defaultLoadout.primaryWeaponId`, as `kit: null`
falls back to `defaultKit`. `content/legends/specs/primaryWeaponIdOf.ts` holds the rule (the sibling
of `kitOf`). `Legend.installComponents` calls it for the start weapon that `Loadout` holds, and
`basicAttack` returns `Loadout.inHand`. `KnownSpecWeaponRule` rejects a spec weapon id that
names no weapon. `content/weapons/isWeaponAllowedFor.ts` is the one class-access rule
(`allowedClasses`, `uniqueTo`): `SpecWeaponAllowedRule` applies it to a spec's start weapon and
`DefaultWeaponAllowedRule` to a class's default weapon, and each skips an id that does not resolve.
They check at content load what §12's `WeaponAllowedRule` checks in a loadout. This is the build of
§12's `LoadoutTemplate.primaryWeaponId` at the spec, the one place that varies per Legend today; the
class default stays as the fallback and the `defaultLoadout` of a class is unchanged. New weapons,
each of class `sword` with a melee sweep: `long-sword` and `great-sword` (open to every class) and
`dual-blades` (Warrior only). Raptor Talons and the Obsidian Bow have an attack `onHit` step: one
stack of `bleed` and of the new `sundered` status (`damageTaken`, added per stack; its numbers live
in `content/status-effects/sundered.ts`) on each hit. The Colossus' Bastions were not built here:
reference 07 names no weapon class for them (DEC-387 (7), `INBOX.md` HC-Q118). 2026-11-27
(DEC-407): they are built, of the new weapon class `shield`, Sentinel only, and the Colossus
starts with them (`content/weapons/bastions.ts`). The table above
records the dual blades (the id `dual-blades` and the class `sword`: DEC-57 "two swords", DEC-64,
card W2), the long sword and the great sword (cards W1 and W4); the dual blades' throw is not built
and stays MVP-if-time. One difference from the design text remains, and it is acceptable: the start
weapon is on the spec, with the class's `defaultLoadout` as the fallback (§12 builds a loadout from
the class, `autoBuildLoadout(classId, content)`; ADR 0026 decision 1 reads the spec only to choose
the kit): DEC-57 sets the start weapon per Legend, recipe R2 applies the spec over the class
definition, DEC-387 (6). Two design-text updates wait for the owner and are listed in the PR body:
§12's `autoBuildLoadout` takes the spec (`primaryWeaponIdOf`), and ADR 0026's Status line gets an
"extended by DEC-387" note.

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
  readonly specId: LegendSpecId | null; // gameplay spec (ADR 0018); null until built (HC-Q17)
  readonly primaryWeaponId: WeaponId; // MVP
  readonly secondaryWeaponId: WeaponId | null; // MVP-if-time
  readonly passiveId: AbilityId | null; // MVP-if-time (Magus: Erudition or Necromancy)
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
export type LoadoutProblem = {
  readonly slot: LoadoutSlot;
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
export function autoBuildLoadout(classId: LegendId, content: ContentCatalogue): Loadout; // from LegendDefinition.defaultLoadout
export function repairLoadout(
  saved: Loadout,
  content: ContentCatalogue,
): { loadout: Loadout; repaired: readonly LoadoutSlot[] };
```

Default rules (`loadout/rules/*Rule.ts`, listed in `defaultLoadoutRules.ts`): `ContentExistsRule`
(every id resolves; the others skip unresolved ids), `RequiredSlotsRule`, `ClassOwnsAbilityRule`
(`classId` and slot kind match), `VarietyExistsRule`, `NoDuplicateAbilityRule`,
`WeaponAllowedRule` (`allowedClasses`, `uniqueTo`), `ArtifactClassRule`, `PassiveOwnedRule`. The
same validator runs in core tests, in `EntityFactory` when a Legend spawns (a failure is a
diagnostic event and the factory substitutes `autoBuildLoadout`, reference 08) and in the
`LoadoutScreen` through the public API, so there is one definition of "valid"; bots use
`autoBuildLoadout`, so there is one definition of "sensible". `repairLoadout` is what
`LoadoutRepository` calls when a saved loadout names content that no longer exists. Changing an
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

`ProgressionSystem` listens to `entity-died`, `structure-destroyed` and `camp-cleared`, its
`CheckpointAwards` helper to `damage-applied` and `checkpoint-cleared`, and its `UltimateCharge`
helper to `entity-died`, `damage-applied` (objective damage), `checkpoint-reached` and
`assist-earned` (scoring's assist window, so the meter keeps no window of its own; DEC-283 (3),
HC-B7), and, in a mode with a start share, `entity-spawned`. It defers the awards to its own pass, applies XP from
`content/progression/xpSources.ts` (per-source amounts, share radius, damage bias;
`Recommendation:` balancing.md), emits `level-up { entityId, level }`, raises the `Health` base
max and `Abilities.maxAether` by the class's `LevelScalingDefinition`, and pays the ultimate
meter from the `UltimateChargeDefinition` record (§6). Ability potency is read at cast time (`CastContext.potency`), so
`AbilitySystem` needs no listener. An ability hit on a structure grows at the class's
`basicAttackPerLevelOnStructures`, or at its own rate when that is lower, the same middle rate
as a weapon hit (DEC-422, DEC-405). A match mode can start every Legend at its curve's cap
and with a share of its ultimate meter (`ProgressionContent.duel`, the Duel's one
`DUEL_RULES.progression` slice, so a new Duel progression rule is one more field there):
`ProgressionSystem` raises each Legend as it spawns, with the same per-level raises, and announces
no award; `UltimateCharge` pays the share with the cause `start` (DEC-380 (1)). The **ability tree** (post-MVP, D12) is an extension point,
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
  readonly slots: readonly AbilitySlotSnapshot[]; // ability-1..4, gadget-1, gadget-2, default-action, granted, in that order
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
`AbilityDisplay` also carries `usesAim`, taken from the targeting strategy the registry binds to
the ability (§7): `false` for a cast that aims itself (Fury's dash). The client's `AbilityCasts`
casts such an ability at once in both cast modes, needing no pointer point, and sends the
Legend's own position when the pointer has had none (core ignores the aim). `PlayerHudSnapshot`
carries `grantedAbilityId` (the ability in the `granted` slot, `null` while none), and the
`GrantedPrompt` HUD element shows the key bound to `granted` beside that ability's display name
while it is set (DEC-283 (7), HC-Q61 (3)).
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
  Runner Physical: the caster moved `distance`, units on the path took damage and a knock-back
  (ADR 0026 decision 4), the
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

| Item                                                                                                                                                                                                                                            | Status                                                                              |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| The framework (§2–§9), 3 abilities + ultimate per class, aether, charge rules, XP scaling, `Loadout` + validator + auto-build, `AbilityBar` glyphs                                                                                              | **MVP**                                                                             |
| Veil, Blade Runner (both varieties), Rip & Tear, Slam, Imbue (both varieties), Shockwave; one ultimate per class (Fury; Berserk or Meteor Fall; Death Ray or Nova); Revive                                                                      | **MVP** (third abilities and ultimate picks: INBOX; proposals in more-abilities.md) |
| Raptor Talons, obsidian bow, A Fine Line, Magus staff, dual blades, long sword, great sword (DEC-387), Bastions (DEC-407); gadget slots Z/C                                                                                                     | **MVP**                                                                             |
| Wuuthrad, Lightbringer, Dual blades (throw), Mortar, Soul Orb, secondary weapon, passive slot, in-match loadout changes, Ultimate Plus, combos, `summon`                                                                                        | **MVP-if-time**                                                                     |
| Ability tree, class-switch penalty, the Bastions' movement lock, `mass` change, moving collider and knock-back absorption, Eagle Eye, Firestorm, `reveal`, armour set, skins, weapon abilities (`WeaponDefinition.abilityIds` reuses `Ability`) | **post-MVP**                                                                        |

## 18. Implementation status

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
  the recipient's team (`cause: 'team-kill'`). Destroyer-only structure XP is built for the wall
  turret (DEC-341): a structure in `XP_SOURCES.destroyerOnly` pays its XP only to the Legend that
  lands the killing hit, and its `structure-destroyed` pays no team-wide structure XP. A
  non-Legend killer pays no one. It listens to `entity-died` itself, not 12's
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
  start still applies. Not built yet: the minion-kill share radius (balancing.md "XP sources"),
  assists (their systems do not exist) and `upgradeIds`. Ability potency per level
  is built at cast (`CastContext.potency`) and the structure rate for ability hits by DEC-422; the
  ultimate charge rules are built (§6). Numbers are
  `TUNE`; the curve and the Legend kill and structure XP follow DEC-190 (not final; the
  soak metric can change them) and live in `content/progression/`.
- **Ranged attacks and projectiles (`feat/ranged-attacks`, 2026-11-20; DEC-300).** See the
  2026-11-20 note under §10: the `ranged-projectile` strategy, the projectile content,
  `ProjectileSystem` and `WeaponImpact` are built. The shot is not pooled (DEC-309). The client
  draws a shot with `ProjectileView` (`apps/client/src/game/views/`), registered in
  `defaultViewRegistry`.
- **Legend respawn (`fix/legend-respawn`, GL-12, DEC-295).** FR-051 and DEC-80, with the
  owner's middle way (DEC-295). `RespawnSystem` runs just before `DeathSystem` in every match,
  after the Duel round: it queues every dead Legend of a playable team in `state.respawns`
  (`RespawnQueue`, hashed with the waiting Legend's own fields), and `DeathSystem` then withdraws
  it (`EntityStore.withdraw`), not retires it. After the fixed delay in
  `content/progression/legendRespawn.ts` the same Legend object returns at its team's Stronghold,
  facing the enemy Stronghold, with full health and aether and no status effects (so no ability
  a status granted, such as Fury's dash; its passive is due again and back on the next tick, §7),
  movement, cast step still to come or target; its id,
  level, XP, caps and loadout are its own. Only the ultimate's charge and cooldown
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
- **HUD (`feat/hud-and-character-select`, 2026-10-24).** The client's `MatchBridge` joins the
  player's `EntitySnapshot` groups and the slots of core's `Snapshot.player` (since
  `feat/ability-framework`, the bullet below) into `PlayerHudSnapshot` (`bridge/hud.types.ts`), as
  §15 sets (DEC-232); the `default-action` slot is not drawn. Every value is nullable
  except the two ids and is `null` while core has no group for it (DEC-17); there is no
  `varietyId` or `statusIds` until a reader needs them, and two presentational slots,
  `weaponProgress` and `ultimatePips`, stay `null` until OQ-63 and OQ-64 give them a rule; its
  TSDoc states where each field comes from. Core now has the `Aether` and `Progression` components (the bullet above), and
  `EntitySnapshot` (`state/Snapshot.types.ts`) carries `health` and `progression` (`level`, the
  XP inside that level and `xpToNext`, `null` at the cap; `feat/hud-level-xp`, 2026-11-09), so
  the HUD's level and XP are live (INBOX HC-F6). Since `feat/hud-aether-bar` (2026-11-09),
  `EntitySnapshot` also carries `aether` (`current`, `max`) for every entity with `Aether`, and
  the HUD's aether bar is live (DEC-230).
  Casts spend aether and `AetherRegenSystem` refills it (the bullet below; DEC-201 answers OQ-56
  and replaces DEC-230 (2)). The record lands in
  `hudSlice`, not `matchSlice`; each slot is drawn by `AbilitySlot` through `selectHudSlotView`.
  The kit's display names and icons come from the display catalogue the client builds at boot
  (core's `loadDisplayContent()` plus its own presentation data, `game/content/hudPresentation.ts`,
  published as `content-catalogue`), joined with the player's selection by `selectHudKit`; there
  is no `hud-kit` event. The slot display names come from the picked Legend's kit (DEC-199); the
  icons are still client-side asset ids (INBOX HC-Q3), with no icon of each kit ability yet
  (`INBOX.md` HC-S12); a live match shows only the art that fits the picked
  Legend (its class's emblem and gadget, its start weapon) and leaves every other frame empty
  (DEC-101, DEC-114). The `xp` and `xpToNext` comments of the `progression` group in
  [03 §5](03-game-model.md#5-snapshot) (in §15's `PlayerSnapshot` until DEC-232) record the
  owner's reading of the XP ring (2026-10-18).
- **Ability framework (`feat/ability-framework`, 2026-11-13; DEC-196 to DEC-209, ADR 0026).**
  The framework and one ability for each class are built (DEC-196); the per-class PRs build the
  rest. Fury (the last bullet) adds a slot, a slot kind, a targeting kind, the `buff` effect and
  the `hit` shape to what this bullet lists. Where the code differs from the sketches above:
  - **Content.** `content/abilities/` holds the types (`AuthoredAbility` in seconds,
    `AbilityDefinition` in ticks, `AbilityKit`, `AbilitySlot`, `AbilityRejectReason`), one file
    per ability, `abilityCatalogue.ts` and `loadAbilities`, which knows no effect or shape kind:
    it checks the ability's own fields and that every time is 0 or more, and turns every
    `<name>Seconds` field of a step into `<name>Ticks`. §3's `validate` is built as
    `validate(spec)` on each effect and shape strategy (a strategy that reads content gets it in
    its constructor, as `DebuffEffect` gets the statuses); `AbilityRegistry.resolveAll` runs it
    for every step at boot. A definition also has a `description` for
    the kit rows. It has no `castTicks`, `channelTicks`, `interruptedBy`, `varieties` or `icon`
    yet; `targeting` is `self` or `directional` (`null` while the ability has no effects); the
    slot kinds are `ability` and `ultimate`; the one restriction kind is `min-level`. Every kit
    ability is content (DEC-199, DEC-209 (2)). Blade Runner (its Physical variety only), Slam and
    Shockwave have effects; the other nine have `effects: []` and are `unavailable` (ADR 0026
    decision 3). Each Legend class has `abilityPool` and `defaultKit`, each spec a `kit`, `null`
    in every shipped spec (ADR 0026 decision 1); `content/legends/specs/kitOf.ts` picks the kit
    for the simulation and the client's kit rows. The numbers are `TUNE` from `balancing.md`
    (DEC-197) and DEC-209 (1).
  - **Effects and shapes.** `damage`, `debuff`, `knockback` and `dash` (`abilities/effects/`);
    the other kinds of §3 are not built. A knock-back's spec field is `distance` in metres; the
    §4 sketches' `impulse` values predate ADR 0026 decision 4. A debuff's `durationSeconds`
    overrides the status's own duration. `structureMultiplier` applies to every target that is
    not a unit (structures, obstacles, map objects; DEC-209 (1)). The shapes are `circle` (on the
    caster, or on a dash's end for its `onEnd` steps) and `path` (with a `width`), one
    `AreaShape` class each in `abilities/shapes/` (ADR 0026 decision 7); `self`, `cone` and
    `line` are not built (the cone comes with Rip & Tear, DEC-206). A map object
    (`MapObjectBody`) is hit by its footprints, as a basic attack reaches it; any other body by
    its circle. A structure is to be reached by its outline too, and one cast may then damage the
    map object and the structure (DEC-284 (2), a follow-up PR after the freeze). `TargetFilter` has `team` and `includeSelf` only. `CastContext` has `placement`, `direction`, `scaled(field, value)`
    (the level growth that §13 calls `potency`), `targets`, `centreFor` and `run` (a dash's
    nested steps) in place of `origin`, `facing`, `rng` and `factory`; its `potency` holds the
    status part only ("Magus passives" below). The pipeline
    still takes no `DamageType` (§9).
  - **Registry and cast.** `AbilityRegistry.resolve(abilityId)` takes no variety or upgrade yet;
    `createDefaultAbilityRegistry` also registers the shapes and checks and resolves every ability
    at boot. A new effect kind also needs its spec type in the `AuthoredEffectSpec` union, beyond
    §14's one class and one line; the aim overlay's rows come from its `describe`
    (`AbilityRegistry.describe`, bound into core's `loadDisplayContent`). `CastAbilityHandler` checks
    with `CastValidator`, and `AbilitySystem` checks again (ADR 0026 decision 2). A cast is refused
    with `cannot-cast` while the match holds units idle (the countdown, DEC-88) and while the caster
    is in the air (a Legend attacks in the air but casts no ability there, DEC-420 (4); a passive is
    not a cast), but for a gadget (DEC-474) and a dash (DEC-466, `CastValidator.canCastInAir`; only
    `DashEffect` sets `isCasterMotion`, no teleport is built). `JumpSystem` lifts no Legend whose
    cast still has steps to fire (`Abilities.castsInProgress`, DEC-465) or that forced motion still
    moves (`Movement.isForced`: a dash's slide or a knock-back, DEC-481). `casting` means another
    cast of the same Legend waits this tick; a directional cast aimed at the caster is `no-target`.
    Due ticks are built (the delayed steps bullet below); `castTicks`, channels and `EffectZone`s
    are not. A dash's path and its hits are resolved when its step fires, and its `onEnd` steps run
    then at the path's end while the caster is still on the way (ADR 0026 decision 4).
  - **Slots, aether and the ultimate.** `components/Abilities` holds seven
    `AbilitySlotRuntime`s in bar order (`slot(slot)`, `slots`, `hasPendingCast`); a runtime has
    no `varietyId`, no `reset` and no cast rule. `Aether` stays its own component and keeps its
    `base` (the class's starting capacity). `AetherRegenSystem` refills it (DEC-201; ADR 0026
    decisions 5 and 6). Ultimates are content only. Since `feat/vanguard-kit` the meter is built
    (the ultimate meter bullet below): the ultimate slot reports its `charge` and stays
    `not-charged` until the meter is full.
  - **Motion and statuses.** Dashes and knock-backs are forced motion (`Movement.push`; ADR 0026
    decision 4); a knock-back's base mass and travel time are in
    `content/abilities/knockback.ts`, and `loadKnockback` converts the travel time to ticks at load
    (03 §8, DEC-241). A target whose knock-back a wall stops short (a map object, a wall, a
    placed wall or a structure; not the map's edge) takes the knock-back's `impactDamage`,
    once per push, credited to the caster, through the `DamagePipeline` (DEC-382, `INBOX.md`
    HC-B43 (6); the test is `CollisionQuery.hitsWall`, [10](10-physics.md)). A unit that the
    push-out of a new Shield Wall cannot free takes the same damage (the Shield Wall bullet
    below). Every knock-back target gets `staggered` (cannot cast);
    `knockup` (shown as "Airborne") stops moving, attacking and casting. An airborne target can
    still be pushed: DEC-208's stacking is kept over `more-abilities.md` §7's "cannot be pushed
    further" (`INBOX.md` HC-Q53). The 0.2 s landing stagger and `control-immune` wait for status
    `onExpire` (§8). A status applied again keeps the longer of its remaining time and the new
    duration. Concussion's `aetherCost` modifier is read by `CastValidator.priceOf`.
  - **Snapshot, bots and checks.** `state/PlayerSnapshotter` fills `Snapshot.player` (§15) with
    all seven slots through the `SlotReadiness` port; a slot has `aetherCost` (after status
    modifiers) and no `varietyId`, and is judged without an aim (`slotBlockedBy`: every check
    but `no-target`). `CastValidator` implements the port; `Simulation` builds one per match.
    Bots cast any ready slot (`ai/pickReadySlot.ts`, DEC-205). `StateHasher` adds a slot only
    once it leaves its first state. Built: the scenario tests of the three abilities, every
    reject reason, the litmus `FakeBolt`, the determinism test and the golden replay
    `abilities/__fixtures__/abilityCastsSeed11.replay.ts`, and the invariants
    `cooldown-and-aether-bounds` and `no-cast-while-not-ready`.
  - **Client.** Kit rows from content on the Legend panels, the HUD slots, the two cast modes
    and the range overlay: [13](13-game-interface.md) §10.
- **Delayed steps (`feat/pr2a-windup`, 2026-11-20; DEC-283 (5)).** §4's due ticks are built: a step
  of an ability's own list may carry `delaySeconds`, which `loadAbilities` checks (0 or more,
  finite) and loads as `delayTicks` like every other time (DEC-241). Where the code differs from
  §3 and §4:
  - **Which steps wait.** Only an ability's top-level steps (`Delayed<Step>` in
    `content/abilities/AbilityDefinition.types.ts`); a dash's `onPath` and `onEnd` steps and a
    status's `onHit` steps run where their parent places them and carry no delay (§3 says every
    spec may). `loadAbilities` refuses delays that decrease along the list, so "on its due tick"
    and "in list order" agree. The registry binds each step with its `delayTicks` (`CastStep`).
  - **What the state keeps.** Not the `CastInstance`, which holds strategies and services: a cast
    with steps left is kept as plain data, `CastInProgress` (`components/Abilities.types.ts`: the
    ability id, slot, aim, origin, caster level, cast tick and the first step not fired), on the
    caster's `Abilities` component, so it is hashed with the caster (`StateHasher` adds `casts`
    only while one waits, so other matches hash as before) and leaves the match with it.
    `AbilitySystem` fires the steps due at the cast, keeps the cast while steps are left, and each
    tick, after that tick's new casts, looks at each kept cast (casters in id order): one with no
    step due stays as it is, and for one with a step due it builds a `CastInstance` and fires the
    steps now due through `CastInstance.run(placement, from)`. `CastInstance.isDue` is the one due
    rule both ask.
  - **Where a later step runs.** On the caster where it is at the step (§3's `origin` "at the
    step"), while the cast's direction stays the one fixed at the cast (from where the caster stood
    to the aim). The context's `tick` stays the cast's tick.
  - **What drops a cast.** A caster that died drops its casts in progress (no step fires after its
    death); one removed from the store took them along. A Duel round reset drops them
    (`DuelRoundSystem`, with the statuses and pushes). Nothing else does: a later step needs no
    second cast check, so a status that ends during the wait (Fury) or a stun does not stop it
    (`interruptedBy` is not built).
- **Ultimate meter (`feat/vanguard-kit`, 2026-11-16; DEC-272, DEC-273).** `ProgressionSystem`
  stays the only writer of `charge`: it owns the helper `systems/UltimateCharge`, which buffers
  each change and pays it in the system's pass, after the XP. §6 and §13 show the record and the
  events the owner signed off (DEC-283 (3)); the details, and where the code differs from §16:
  - **Content.** The table is one record, `content/progression/ultimateCharge.ts` (type
    `UltimateChargeDefinition`): the points of each source,
    the death loss and the full meter in points; `charge` stays 0 to 1 (points over the full
    meter), rounded at each change to a grid of a millionth of the meter
    (`systems/UltimateCharge.constants.ts`), so whole points worth a full meter make exactly 1
    (a plain sum of 12/100 and 5/100 steps can stop at 0.9999999999999999). A mob kill pays by the mob's weight class, as scoring's `minionKill` does; camp mobs
    pay too (DEC-273). Boss damage pays each boss's own rate per 1% of its max health, by mob
    id (`bossDamagePerPercent`; the capture point boss, DEC-272; the corner boss, DEC-412); a boss
    kill pays its own number to the killer, by mob id (`bossKill`; the capture point boss and the
    corner boss fill the meter, DEC-283 (1), DEC-412), in
    place of its weight class, and is announced with the cause `boss-kill`. There is no `class-switch` (post-MVP). `ProgressionContent`
    injects it.
  - **Sources.** `entity-died`: a killer on another team than the victim gains the Legend or mob
    kill; the victim loses the death loss whoever killed it, never below 0. `damage-applied` on a
    structure or a listed boss by an attacker of another team pays per 1% of the target's max
    health, absorbed damage included (as scoring counts it, DEC-123). `checkpoint-reached` pays each
    Legend in `presentLegendIds` (DEC-273). `entity-spawned`: in a mode with a start share, each
    Legend gains that share as it spawns, with the cause `start` (DEC-380 (1)). Assists are
    scoring's
    alone: `LegendDeathRule` emits `assist-earned { legendId, victimId }` for each assist it
    awards (DEC-79's window), and the meter pays that; it keeps no assist window of its own.
    Checkpoints and assists pay on the next tick, because their emitters run after
    `ProgressionSystem`. A dead Legend gains nothing until it respawns (a reading the owner kept
    on 2026-11-16, recorded after DEC-275); a full meter stops at 1. Once the match has a
    result, scoring counts nothing, so no assist pays; kills and structure damage still pay
    while the world runs on (DEC-92). Each change that moves the
    meter is announced as `ultimate-charged { entityId, amount, charge, cause }`
    ([03 §4](03-game-model.md#4-gameevents-the-typed-channel)).
  - **Invariant.** `ultimate-never-fills-passively` (periodic) compares each meter with the
    charge last announced for it. `state/ChargeLedger` (`GameState.charges`) keeps that from
    `ultimate-charged` and the ultimate's `ability-cast`, because an invariant's check reads the
    state and never listens.
  - **Snapshot.** `Snapshot.player` reports `charge` on the ultimate slot and `null` on the
    others, so the HUD's ultimate bar is live.
  - Not built: the effects of every ultimate but Fury (the bullet below); each other one is
    still `unavailable`.
- **Fury (`feat/vanguard-kit`, 2026-11-16; DEC-270, DEC-271).** The Vanguard's ultimate is the
  first one built. `content/abilities/fury.ts` (targeting `self`, one `buff` step) puts the status
  `content/status-effects/fury.ts` on the caster: 8 s, `refresh`, `attackSpeed` × 3 and
  `damageDealt` × 1.5, a 1 m knock-back on each basic hit, and the dash
  `content/abilities/furyDash.ts` on Q while it lasts (Space always jumps, DEC-420 (7); numbers
  `TUNE`, `balancing.md`). After a death it stays on the withdrawn Legend until `LegendReset`
  removes it before the return
  (FR-051; INBOX HC-B52 (3) plans to end it at death, with its event); at a Duel round reset
  `DuelRoundSystem` ends each status through the match's `StatusEffectApplier`. Where the code differs from §3, §6, §8 and §15
  (better-than-design items the owner signed off, DEC-283 (4)):
  - **`buff` effect.** `BuffEffect` applies its status to the caster only, credited to the
    caster. It has no `shape` yet (§3 lists one): every buff built so far is on self. Imbue's
    Support variety buffs allies (`balancing.md`), so the ally shape joins with it in the Magus PR
    (DEC-196). A step's `durationSeconds` overrides the status's own time, as a
    debuff's does.
  - **On-hit steps on a status.** A status has two optional fields §8 does not have: `onHit`
    (effect steps, loaded in ticks as an ability's are) and `grants` (an ability id).
    `abilities/HitEffects` runs the attacker's statuses' `onHit` steps where each basic attack
    lands: the attack strategy calls it (`MeleeAttackStrategy` in the tick, after the damage, and
    `MeleeSweepAttackStrategy` the same way for each body it hits (DEC-319), as
    §10 plans for a weapon's `onHit`; `CombatSystem` hands it over in the attack context), as one cast through the registry's strategies: credited to
    the attacker under the status's id, from the `default-action` slot, placed from the attacker
    to the struck body. The shape `hit` (`abilities/shapes/HitShape`) holds the struck body only
    and pushes away from the attacker, so Fury's knock-back is `KnockbackEffect` unchanged (mass
    rule, `staggered`). A weapon's `onHit` (§10) can run through `HitEffects` too.
  - **Status-granted slot.** An eighth slot, `granted` (Q, DEC-420 (7)), comes last in bar order,
    and `granted` is a slot kind. `StatusEffectApplier` fills the slot with the status's `grants`
    ability on `apply`. On `remove` and `expire`, when the slot holds that status's ability, it
    gives the slot the ability of the last remaining active status that grants one, or empties it.
    On `expire`, when an ended status's `onExpire` lands a status that grants an ability, that
    later `apply` fills the slot and the step above is skipped, so a follow-up that grants the
    same ability keeps the cooldown.
    `AbilitySlotRuntime.hold` changes the ability a slot holds and ends its cooldown on a change
    (an empty slot never cools down). Outside Fury the slot is empty and a cast is `empty-slot`,
    so no restriction kind is needed; the 1 s between dashes is the slot's cooldown. `LastCast`
    keeps the ability cast, so `no-cast-while-not-ready` holds for a dash in Fury's last tick,
    which empties the slot. `StateHasher` hashes the held ability when it differs from the one
    the slot was built with (`AbilitySlotRuntime.builtWith`), as
    [03 §9](03-game-model.md#9-statehasher-and-replays) asks; a kit slot hashes as before. The
    invariant `granted-slot-matches-status` (each tick, `error`;
    `diagnostics/invariants/GrantedSlotMatchesStatusInvariant`) checks that the slot holds an
    ability only while an active status grants that ability, and is empty while none grants one;
    §16 does not list it. A granted ability is in no class pool or kit; `abilities/checkStatusLinks`
    checks at boot, where `DefaultSystemPipeline` loads the statuses, that each `grants` names an
    ability of slot kind `granted` and that each `onHit` step passes the registry's step check
    (`AbilityRegistry.checkSteps`).
  - **Wind-up (DEC-283 (5); readings in `INBOX.md` HC-Q66).** The press (Q) first puts `content/status-effects/furyWindup.ts`
    (`fury-windup`, 0.3 s, `cannot-move` only, no control class) on the Vanguard with a `buff`
    step, and the `dash` step waits `delaySeconds: 0.3`, so the Vanguard stands still 0.3 s, then
    dashes the 3 m in 0.3 s (0.6 s from the press to the end of the dash). The way is fixed at the
    press (the targeting's aim at the cast); the Vanguard can still attack and cast during the
    wind-up, and a push still moves it, so the dash starts from where it then stands. Fury ending
    during the wind-up does not cancel the dash (the delayed steps bullet above), and the 1 s
    cooldown counts from the press. The client draws orange rings that close in on the Legend
    over the wind-up (`game/views/WindupRingsView`, a status cue, [08](08-game-engine.md) §8) from a new
    snapshot group, `EntitySnapshot.statuses` (each active status's `id`, `ticksActive` and
    `ticksLeft`; `null` without `StatusEffects`; [03](03-game-model.md) §5). The rings' status id
    is a client constant, the key of the rings in the client's `StatusCueRegistry`;
    `loadDisplayContent()` publishes every status's id and display name
    (`DisplayContent.statuses`), and `buildDisplayCatalogue` refuses at boot any status the
    registry draws that core does not have (`main.tsx` passes the registry's ids; ADR 0023: a
    missed rename fails the checks).
  - **`heading` targeting.** `fury-dash` targets `heading`: its aim is one metre the way the
    caster moves, or the way it faces when it stands still (DEC-270). Each targeting kind is a
    strategy in `abilities/targeting/` (`SelfTargeting`, `DirectionalTargeting`,
    `HeadingTargeting`; contract `CastTargeting`), registered with `registerTargeting` and bound
    to each ability by the registry, as a restriction is. `CastValidator` asks the bound strategy
    whether the aim blocks the cast (the check "a directional cast has a direction", ADR 0026,
    now lives in `DirectionalTargeting`) and `AbilitySystem` asks it for the aim the cast runs
    with, so no code branches on the targeting kind. The registry refuses at boot an ability
    whose targeting kind has no strategy. §14's recipe and sketch do not list targeting
    strategies yet.
  - **Snapshot, bots and client.** `Snapshot.player` reports the eight slots; the bridge leaves
    out `granted`, as it does `default-action`, so the HUD draws no slot for the dash
    ([13](13-game-interface.md) §10). The client casts it at once in both cast modes (DEC-283
    (9): no range overlay first) and never selects it for aiming. It knows this from the ability
    now in the slot: `AbilityDisplay.usesAim` is `false` for `fury-dash`, published from the
    `heading` strategy's `usesAim` (DEC-283 (8)), so it needs no pointer point either and the
    client checks neither the slot nor the targeting kind. The HUD shows a prompt (key and name)
    while the slot holds an ability (DEC-283 (7)). A bot may cast a filled `granted` slot
    (`pickReadySlot`).
- **Veil (`feat/vanguard-veil-hamstring`, 2026-11-20; DEC-266, DEC-267, DEC-327).** Veil targets
  `self` and casts the `buff` effect with the status `invisible`
  (`content/status-effects/invisible.ts`), which sets the flags `untargetable` and `hidden`.
  The owner answered its build items in DEC-327 (`INBOX.md` HC-B19: (1) replaced by the end
  rule of §8, (2) to (5) signed off); §8, 03 §5, 08 §8 and 11 §3 now state them. The owner
  expects that playtests may change the end rule. Build details:
  - **Ends on a hit.** The status field `endsOnHit` and its rule are in §8.
    `StatusEffectSystem` listens to `damage-applied` and `status-applied` and marks each such
    status of the one struck and of the one credited as broken (`StatusEffects.breakOnHit`); the
    end of its pass removes them (`StatusEffectApplier.removeBroken`). The listeners only mark,
    because a hit can land inside a loop over the holder's statuses (an `onHit` step). The
    removal and `status-expired` come in the same tick's pass for a hit from a system that runs
    before it (`AbilitySystem`) and in the next tick's pass for a hit from a later system
    (combat). The polarity of an applied status comes from its definition
    (`StatusEffectApplier.polarityOf`, the applier the system already holds), so the event and
    the constructor stay as they were. Casting does not end it.
  - **Not built yet: a hit that does nothing (DEC-343, HC-Q79).** Today such a hit sends no
    event, so Veil stays. Since lane A's PR 2 (#159), three places drop a hit on a body that takes
    no damage before any event: rule 2 of `AreaHitQuery.find`, `MeleeAttackStrategy.attack` and
    `ProjectileSystem`. A refused debuff sends no `status-applied`. Lane A's attack rework sends
    one contact event from each place, and `StatusEffectSystem` listens to it.
  - **Untargetable.** `EntityStore.isTargetable(id)` (alive and not `isUntargetable`) is the one
    rule for every picker: perception's hostile queries, the leashed mobs (`LeashBehaviour`),
    `attack-target` (`invalid-target`) and the bot memory (`BotLeaves`). The systems that act on a
    held target (`CombatSystem`, `PathingSystem`, `StuckSystem`) keep an untargetable one
    (`EntityStore.isUntargetable`) but neither hit nor chase it. An AI controller drops it when it
    next decides (a leashed mob or a bot with a `stop`). The human player attacks by aim
    (`attack-aim`, DEC-319 (5), (6)) and holds no target (DEC-327, HC-Q75): an aimed sweep or
    shot that touches a Veiled unit hits it and ends Veil, and a miss leaves the unit hidden. The
    developer explorer's click lock (`attack-target`, DEC-150) is kept and resumes after Veil. An
    area still hits the holder.
  - **Hidden.** `EntitySnapshot.isHidden` is present, `true`, while a status sets `hidden`. The
    client's `Viewer` (the player's Legend and team, kept after the player dies) decides how each
    entity shows (`visibilityOf`: shown, faded or hidden), injected into `EntityLayer` as
    `healthBarOf` is: a hidden unit of the viewer's team draws faded (body, status cues, health bar
    and minimap dot, `Renderer.withOpacity`), every other hidden unit not at all, also while the
    player's team is not known yet; with no player (sim mode) every hidden unit draws faded.
    `HealthBarVisibility` reads the same `Viewer`. `findUnitAt` skips hidden units, so a click does
    not pick one. The aim-point test of a walk-on outline (`AreaHitQuery`, DEC-322 (1)) skips them
    too, so an aim at the floor under a hidden unit names the floor. Every seat gets the same
    snapshot (`Simulation.snapshot`); a per-seat filter waits for plan W10 / ADR 0016 point 1.
  - **Not built.** HC-B19 (6), one `EntityStore` query for "the held target, while targetable",
    got no answer; `CombatSystem`, `PathingSystem` and `StuckSystem` each keep their own check.
- **Hamstring (`feat/vanguard-hamstring`, 2026-11-22; DEC-268, DEC-269).** Hamstring is the
  Warrior's `ability-3` (`content/abilities/hamstring.ts`): `directional`, with one `projectile`
  step that throws the `hamstring-blade` projectile (`content/projectiles/hamstringBlade.ts`).
  Where the code differs from §3 and §10:
  - **A shot step names its projectile (DEC-343, HC-B26 (1)).** The `projectile` spec is
    `{ projectileId, onHit }`. The flight (speed, width, range) is the `ProjectileDefinition` by
    id, as for a weapon's shot (DEC-314 (5)). The owner signed off this change, and §3 now states
    it. `pierce` and burst are not built: no ability needs them yet. `ProjectileEffect.validate`
    checks the id; `describe` gives the range as `distance` and the width as a `path`, so the aim
    overlay draws the line the shot flies. The overlay stops the line where a dash of the caster's
    size stops (`dashReach`), so in a gap narrower than the caster but wider than the blade the
    line stops short where the blade flies on.
  - **Launch.** `abilities/` may not import `entities/` ([02](02-code-structure.md) §2), so the
    step launches through a port, `ShotLauncher` (`state/ShotLauncher.types.ts`, on
    `CastContext.launcher`), which `entities/ProjectileLauncher` satisfies: the match's one
    `EntityFactory` builds the projectile at the caster, it gets its `ProjectilePayload`, is
    steered along the cast's direction, added and announced (`entity-spawned`).
    `DefaultSystemPipeline` builds one launcher for `AbilitySystem` and `HitEffects`. The shot is
    fired at no unit, so `ProjectileSystem` lands it on the first enemy body it touches before a
    wall and passes allies (DEC-269). A walk-on outline (the enemy Stronghold's palace, a gate)
    takes only a shot aimed at it (DEC-314 (6), DEC-322 (1)): the shot's `targetId` is the walk-on
    outline the cast's aim point is on (`AreaHitQuery.aimedBodyOf`), and nothing else. A weapon's
    shot names its locked target first. That target wins a near tie (DEC-317 (8)). The blade does
    not read the cast's `aim.targetId`. So when a bot casts the blade at an enemy unit, that unit
    does not win a near tie. One rule for both comes with the one shot launcher, which lane B
    builds with lane A after #148 merges (DEC-343, HC-B26 (2)). A blade aimed at the palace floor
    from outside hits the Stronghold; one aimed past it flies over. A "wall" in DEC-269 is one with
    no body (terrain, the map edge). A breakable enemy `wall` segment is a map object with a body:
    the blade strikes it and it takes 80 × 0.3, as for a house. `AbilitySystem` runs before the
    flight, so the shot moves, and can land, in its cast tick; the one tick of flight before a
    landing (DEC-314 (1)) holds for the shots `CombatSystem` fires.
  - **Landing.** The payload's impact is
    `{ kind: 'ability', abilityId, slot, onHit, scaling, casterLevel }`. The cast puts the
    ability's `scaling` and the caster's level in it (`CastContext` carries both), so the steps
    grow by the level of the cast, also when the owner levels up, dies or leaves the match while
    the shot flies. `StateHasher` hashes the shot's `casterLevel`, as it hashes a cast in progress.
    `AbilityImpact` (`abilities/AbilityImpact.ts`, one more line in
    `createDefaultProjectileImpacts`) runs the `onHit` steps as one cast on the struck body
    through `HitEffects.runSteps`, which `afterHit` also uses for a status's steps. The cast is
    placed from the contact point to the body's position and credited to the shot's owner under
    the ability. No `projectile-hit` event (DEC-314).
  - **`hit` holds the struck body by its id.** `ShapePlacement` gets `targetId`, the struck body,
    which `HitEffects.runSteps` sets. `AreaShape.overlaps` gets the body (`ShapeBody`: id,
    position, radius) in place of a point and a radius, and `overlapsPolygon` also gets the map
    object's id. The `hit` shape holds the one body whose id is `targetId`: a unit, or a map object
    whatever its footprints, so the 80 × 0.3 of DEC-269 lands on a house or a fort. Another body
    on the same point is not hit, for Hamstring and for Fury.
  - **No slow (DEC-199, HC-B26 (3)).** The default kit's Hamstring is the "Serrated" variety of
    `more-abilities.md` §2 (DEC-199): damage and bleed and no slow, as DEC-269 names. The base
    ability of the game design (06, DEC-11) also slows. The content has no `slowed` status, so
    Hamstring does not slow.
  - **Bleed stacks.** A `debuff` step's `stacks` (§3) applies the status that many times to each
    target; `bleed` gains a stack each time, so Hamstring's 2 stacks bleed twice as fast as one
    (`content/status-effects/bleed.ts`).
  - **Veil.** The blade hits a Veiled enemy on its line, as an area does (a reading of DEC-266 and DEC-327):
    `ProjectileSystem` and `TargetQuery` do not read `untargetable`. Its hit ends Veil on the
    thrower and on the one struck (DEC-327). A scenario test pins both.
  - **Bots and client.** A Warrior bot may now cast Hamstring at the enemy it fights
    (`pickReadySlot` aims at the enemy's position). The client draws the blade as a shot that
    drops at its range (`PROJECTILE_ENDING_LOOKS`).
- **Weapon Swap (`feat/zealot-weapon-swap`, PR 9, 2026-11-22; DEC-303).** The first artifact
  (§11) and the first second weapon (§12) are built for the Zealot only.
  - **Content.** `content/artifacts/weaponSwap.ts` (`weapon-swap`, class `warrior`, slot kind
    `gadget`, `self` targeting, one `swap-weapon` step) is the one line of
    `content/artifacts/artifactCatalogue.ts` (`ARTIFACTS`, 17 R10). `abilityCatalogue.ts` spreads
    that list last into `ABILITIES`, so the ability registry resolves a gadget slot from the same
    catalogue as every other slot. An artifact satisfies `AuthoredArtifact`
    (`content/artifacts/artifacts.types.ts`, the authored form of §11's `ArtifactDefinition`),
    which checks the `gadget` slot kind at compile time. Weapon Swap has no varieties. Its
    cooldown, aether cost and name are `TUNE` in `weaponSwap.ts`.
  - **Who carries what.** The Legend spec names its second weapon and its artifacts, as it names
    its kit (DEC-198): `LegendSpecDefinition.secondaryWeaponId` and `artifacts` (`gadget-1`, then
    `gadget-2`; `null` = empty). The Zealot (spec `assassin`) has `obsidian-bow` and
    `['weapon-swap', null]` (key Z); every other spec has `null` and two empty slots. The class has
    no `allowedArtifactIds` list yet (§2, 04 §5): no screen picks artifacts, so the spec fixes them.
    `KnownAbilityRefsRule` checks that each artifact exists, is of the spec's class and has slot
    kind `gadget`. `SecondaryWeaponRule` checks that `secondaryWeaponId` names a loaded weapon,
    and that a spec has a second weapon exactly when one of its artifacts has a `swap-weapon`
    step. These rules run in `loadDisplayContent`, not at simulation boot, as for every spec rule.
  - **Runtime.** Every Legend installs a `Loadout` component (`components/Loadout.ts`), the weapon
    part of §12 only: the start weapon (the spec's, DEC-387, else the class's default) and the
    spec's second weapon (or none), each with its attacks loaded at spawn, and which one is in
    hand. `Abilities` fills `gadget-1` and `gadget-2` from the spec's `artifacts`. The
    `swap-weapon` effect
    (`abilities/effects/SwapWeaponEffect.ts`, one line in `defaultAbilityRegistry.ts`) calls
    `Loadout.swap()`, then `Combat.equip(attacks, weaponId)`: the new attack set, the same target
    or aim point and attack timer, and the `basic` mode when the new weapon has no attack for the
    current mode (the bow has no `melee`; a melee aim held through the swap stops, `INBOX.md`
    HC-Q82). `StateHasher` adds a `loadout` field only while the
    second weapon is in hand, so a run without a swap hashes as before. There is no
    `LoadoutValidator`, no `apply(loadout)` and no `loadout/` folder yet.
  - **Invariant.** `weapon-in-hand-matches-combat` (each tick, `error`;
    `diagnostics/invariants/WeaponInHandMatchesCombatInvariant.ts`) flags an entity whose
    `Combat.weaponId` is not `Loadout.inHand.weaponId`: a swap or an equip done around the effect.
  - **Bots and client.** Bots never cast an ability authored `canBotCast: false`: `pickReadySlot`
    asks the `SlotReadiness` port (`canBotCast`, implemented by `CastValidator`). Weapon Swap is
    authored so, which keeps bot Zealots on the talons (`INBOX.md` HC-Q83, A); other gadgets stay
    open to bots. The HUD's gadget frames come from the spec's artifacts: a filled artifact slot
    shows the artifact's name and no icon, and an empty one keeps the class's entry
    (`buildDisplayCatalogue`, `selectHudKit`; DEC-114). The weapon panel does not change with the
    swap (the Zealot's weapon frame is empty, DEC-114). The owner answered `INBOX.md` HC-Q80 to
    HC-Q86 in DEC-339; PR 9b builds the changed rules (HC-Q81, HC-Q82, HC-Q83, HC-Q86). The reset
    of the weapon in hand is `INBOX.md` HC-B73.

- **Magus passives (`feat/magus-passives`, 2026-11-23; DEC-330, DEC-337, DEC-338, DEC-361).** A
  Legend's passive comes from its spec, else its class (`passiveOf`):
  `LegendSpecDefinition.passiveId` (the specs in `content/legends/specs/`), and when that is
  `null`, `LegendDefinition.defaultPassiveId` (`null` = no passive). The owner chose the passive by
  sub-class for now (DEC-330 P1); the loadout's `passiveId` (§12) is not built.
  `KnownAbilityRefsRule` checks that each id in a class's `passiveOptions`, its `defaultPassiveId`
  and each spec `passiveId` is a `passive` ability of that class, and `PassiveInOptionsRule` checks
  that the class default and a spec's `passiveId` are among the class's `passiveOptions`. A
  passive ability costs no aether and has no cooldown (`loadAbilities`). Each of its steps is a
  `buff` that puts a permanent status on the Legend at once (`checkStatusLinks`); Wrecking Run has
  none (DEC-338 (5)). Where the code differs from §3, §6, §7 and §8:
  - **The passive's cast (§7).** Its steps run as a cast at the caster in the `default-action`
    slot, as a status's `onHit` steps do (`HitEffects`). A cast that says where it comes from (a
    bar slot, a passive or a hit) is a follow-up after PRs #162 and #163 (`INBOX.md` HC-B40 (3)).
    `StateHasher` adds the field `passive-due` only while a passive is due, so the golden replays
    stay valid. On a Duel reset tick, a meter gain after the reset (a capture that ends on that
    tick) is not multiplied (DEC-338).
  - **Wrecking Run (§7).** Its passive ability has no steps (`effects: []`): its effect is the
    Sentinel's movement numbers (DEC-307), not a status. It exists so that every id in
    `passiveOptions` is an ability.
  - **New stats (§8; DEC-337).** `abilityPotency` multiplies the damage of an ability's `damage`
    steps. `abilityDuration` stretches the time of every status that an ability's step applies:
    `buff`, `debuff`, and the `staggered` and `knockup` of a `knockback` (DEC-337 (4)); at least
    one tick, and a status with no end stays without one. A knock-back's push keeps its travel
    time. A status with `hasFixedDuration` is never stretched, because its time matches a step of
    its ability (Fury's wind-up; DEC-361). `ultimateGain` multiplies each gain of the ultimate
    meter, not a loss (§6; `UltimateCharge`), so the meter still moves only on an event
    (DISC-44). Erudition holds all three (`content/status-effects/erudition.ts`). Basic attacks do
    not change: a status's `onHit` steps (`HitEffects`) read 1 for both ability stats.
  - **How a step applies a status (§3; HC-B51, built, signed off as DEC-419).**
    `CastContext` does not carry the `StatusEffectApplier`. A step calls
    `CastContext.applyStatus(targetId, step)`, which credits the caster and stretches the time
    (`StatusEffectApplier.durationFor`), so no step can miss the stretch.
  - **Modifier scaled by lost health (§8).** A `StatModifier` can have `byLostHealth: { fullAt }`:
    no effect at full health, its full value at `fullAt` of max health or less, in a straight
    line between. Only `damageDealt` and `damageTaken` take it, and `0 <= fullAt < 1`
    (`loadStatusEffects`). `StatusEffects.multiplier(stat, healthFraction)` reads it;
    `StatusModifierStep` passes each side's health. Necromancy holds both stats and its `fullAt`
    (`content/status-effects/necromancy.ts`); a shield does not count as health (DEC-338).
  - **`CastContext.potency` (§3).** It is the status part only. The level growth stays in
    `scaled(field, value)` (§13). `CastFacts` carries `potency` and `stretch`: `AbilitySystem`
    reads the caster's `abilityPotency` and `abilityDuration` on each tick that steps of the cast
    fire, not once per cast, so the steps that fire on one tick share them.
- **Berserk (`feat/sentinel-kit`, lane B PR 6, 2026-11-23; DEC-199).** Berserk is the Sentinel's
  ultimate (`content/abilities/berserk.ts`): targeting `self` and one `buff` step, as Fury. The
  status `content/status-effects/berserk.ts` lasts 12 s (`refresh`) and has four modifiers:
  `damageDealt` × 1.5, `damageTaken` × 0.7, `moveSpeed` × 1.2 and `size` × 1.3 (`TUNE`,
  `balancing.md`). A fifth modifier, `acceleration`, makes the Sentinel speed up faster
  too, so Berserk helps from a stop (DEC-382 (R5 B)). Where the code adds to §8:
  - **`acceleration` stat.** `StatusStat` has a seventh member, `acceleration`. `MovementSystem`
    passes `multiplier('acceleration')` to `Movement.advance`, which scales the speed-up toward a
    heading by it. The slow-down without a heading keeps the unit's own `acceleration`. A unit
    with momentum passes it to `Momentum.drive`, which scales both parts of the speed-up: the
    fast part to walk speed and the slow ramp to full speed (DEC-479).
  - **`size` stat.** `StatusStat` has a sixth member, `size`, which scales the body's radius.
    `Transform.radius` is the built radius times a scale, and `Transform.resize` is the one way to
    change the scale. `systems/BodySizeSystem` runs after `StatusEffectSystem` and before
    `MovementSystem`. Each tick it scales every body with `StatusEffects` to
    `multiplier('size')`, so a size starts and ends in the tick its status does, whatever ends the
    status (time-out, a Duel reset). Every reader sees the one radius: reach (`ReachQuery`, the
    sweep), areas, shots, clicks (`findUnitAt`), collision, the hash and the snapshot, so the
    client draws the larger body. A moving body that grows is pushed out of the walls it then
    overlaps. Where the push leaves it in a wall (a gap narrower than the grown body), it keeps
    its size until it has room ([10](10-physics.md) §12, DEC-365). `ascended` (× 1.25) and
    `eternal` (× 1.5) can use the same stat.
  - **No room, no cast (DEC-382, `INBOX.md` HC-Q113).** Berserk cannot be cast where the grown
    body has no room. `BuffEffect.casterBlockedBy` refuses the cast with a new reason, `no-room`
    (a reason the §6 sketch does not list). It asks the caster's `StatusEffects` for the `size`
    the caster would have with the status the step applies (`multiplierWith`, the one fold of the
    status modifiers), so the 1.3 is not copied and two `size` modifiers combine as they do on the
    body (`add`s sum, `mul`s multiply). Its room test is `BodySizeSystem`'s
    (`state/placeWithRoom`: the push-out, then `hasRoom`), so a Sentinel beside one wall can still
    cast. A refused cast spends nothing, so the meter stays full; the cast works once the
    Sentinel stands where it has room. The player snapshot shows the reason, and the HUD shows
    "Not enough space" above the ultimate slot ([13](13-game-interface.md) §10).
    `BodySizeSystem`'s rule stays as the safety net for a body that grows in another way (a wall
    placed later in the tick of the cast, a later size status).
- **Shield Wall (`feat/sentinel-wall`, 2026-11-23; DEC-330 (7), DEC-307, DEC-382 (R4 A)).** Shield
  Wall is the Sentinel's `ability-3` (`content/abilities/shieldWall.ts`): `directional`, with one
  `summon` step that places the `shield-wall-barrier` obstacle (`content/obstacles/`). Where the
  code differs from §3:
  - **The `summon` spec.** `{ definitionId, distance, maxActive }`: the body stands `distance`
    metres from the caster's centre along the cast's direction, facing that way, and a caster holds
    at most `maxActive` bodies of the definition. A new one first removes the caster's oldest as
    `despawned`; a body that leaves the world for any cause, or breaks, frees its place (DEC-330
    (7)). Each body carries its caster in the `Summoned` component (DEC-382, HC-B43 (3) B), which
    the summoner adds before the body joins the match and `StateHasher` hashes. The step counts
    the caster's standing bodies of the definition from the store, oldest first in store order,
    and skips a dead one (HC-B43 (9) B); no separate list exists. §3's `count`,
    `lifetimeSeconds` and `controllerId` are not built: no ability needs them yet (the wall is
    permanent until broken, DEC-330 (7)). The body stays when its caster dies or leaves.
  - **Placing.** `abilities/` may not import `entities/` (02 §2), so the step places through a
    port, `Summoner` (`state/Summoner.types.ts`, on `CastContext.summoner`), which
    `entities/EntitySummoner` satisfies with the match's one `EntityFactory`, as `ShotLauncher`
    does for shots. `ObstacleDefinition.footprint` (07 §9) is the outline in metres with +x along
    the facing; `Obstacle` turns it to the spawn's facing and installs it as a solid `Footprint`,
    so reach, area hits and shots find the wall by its outline (`EntityStore.outlineOf`). The
    wall has no team, so every attack of either team damages it, as a tree or a rock
    (`structureMultiplier` applies).
  - **Blocking.** The summoner makes a solid outline a wall through `GameState.walls`
    (`PlacedWalls`, 10 §12): the static collision index, the nav grid and the lane fields. It
    pushes every unit the outline covers out of the walls by the match's one push-out rule
    (`CollisionQuery.pushOut`, which `BodySizeSystem` also uses; DEC-363), so no unit starts a
    move inside a wall, with one exception. A push never moves a unit into a map object or
    another wall (DEC-364, DEC-365), and it does not search for free ground. So a unit can stay
    partly inside the new wall; it can walk out (10 §12, `INBOX.md` HC-S14). Such a unit is
    pinned: something solid stopped the push (a map object, a wall, a structure or the map's
    edge), so it still has no room where the push ends (`CollisionQuery.hasRoom`). `summon`
    returns the pinned units (`SummonResult.pinnedIds`), and the step deals each one the
    knock-back's `impactDamage` once, credited to the caster under the cast's id, through the
    `DamagePipeline`, so friendly fire and the status multipliers apply (DEC-382, `INBOX.md`
    HC-B43 (6)).
  - **A step's aim check.** An effect may have `aimBlockedBy` (optional on `AbilityEffect`);
    `CastValidator` asks every step of the ability after the targeting, so a refused cast spends
    nothing. An effect may also have `casterBlockedBy`, a check without the aim (Berserk's
    `no-room`, the Berserk bullet above). `CastValidator` asks it first, also in `slotBlockedBy`,
    so the player snapshot shows its reason. The summon refuses (`no-target`) a wall whose outline would overlap a wall (terrain,
    a blocking map object, another placed wall, the caster's oldest wall included) or reach past
    the map's edge. A delayed step is checked at the cast.
  - **Aim overlay.** `describe` gives one display step with the display-only shape `outline`
    (`PlacedOutline` in `content/loadDisplayContent.ts`: the outline's corners and its
    distance). Core places the outline; the client only draws it (DEC-382, HC-B43 (7) B,
    `INBOX.md` HC-S15). The client asks `Simulation.summonPreview` (the
    `MatchDeps.summonPreview` port). It runs `summonPreview` in `abilities/summonPlacement.ts`.
    That function returns a `PlacedSummon`: the outline, with its middle `distance` ahead of the
    caster and turned to face the aim, and whether the cast is refused there. It returns `null`
    for the zero direction. `aimBlockedBy` refuses the cast with the same function, so the
    preview and the cast use one rule. `AimTargeting` copies the result into the step. The
    painter (`aimShapePainters.ts`) draws exactly that outline, red where it is refused, and
    draws nothing for `null`. The client keeps no copy of the turning rule. The preview asks
    from where the Legend is drawn, as a dash's reach does. The cast is checked from the
    simulation's position on the next tick. So near a wall, while the Legend moves, the colour can
    be wrong by up to one tick of movement (a dash's reach has the same limit). A Duel draws no
    range overlay, so it has no port.
  - **Not built.** DEC-307's stop of a charging Sentinel comes with PR 8; the wall blocks walking
    and dashes like a map wall. `NoMapObjectOverlapInvariant` does not check placed walls
    (`INBOX.md` HC-S14, scheduled with PR 8).
  - **Client.** The snapshot carries a placed body's outline (`EntitySnapshot.outline`, left out
    for every other entity). `DefaultEntityView` draws it, registered on purpose for the
    `obstacle` family (`defaultViewRegistry.ts`), so a wall logs no "No view for kind" warning:
    the outline filled in the team colour (neutral) with a dark edge, in place of the disc.
- **Rip & Tear and Fear (`feat/sentinel-rip`, 2026-11-23; DEC-203, DEC-204, DEC-206, DEC-207;
  DEC-382 (R1 A, R2 A, R3 D, R6 A)).** Rip & Tear is the Sentinel's `ability-2`
  (`content/abilities/ripAndTear.ts`), `directional` (the fan needs a direction, so an aim on the
  caster is refused, as for a dash). Its steps, in order: 180 damage to the enemies in the fan
  under 30% health, 90 to those at or above it, an execute at or below 10%, a 1.5 m knock-back of
  those under 30%, one bleed stack, then `feared` on the enemies in the circle of the fan's range.
  DEC-382 holds the owner's answers to the cards "PR6 R1" to "PR6 R3" and "PR6 R6" (2026-11-26).
  Its ability potency grows per level by its `scaling.amount.perLevel` (DEC-380 (2)).
  Where the code differs from §3 and §8:
  - **`cone` (§3).** `{ kind: 'cone', reach, arcDegrees }` (`abilities/shapes/ConeShape.ts`): a fan
    from the caster along the cast's aim, `reach` metres past the caster's body edge (as a melee
    sweep's reach, DEC-319), `arcDegrees` above 0 and at most 180, on the sweep's sector geometry
    (`utils/sector.ts`). At 360 it is the whole circle of that reach: DEC-206 (2)'s circle "with the
    fan's range as its radius", which needs no direction. `ShapePlacement` gets `direction` and
    `casterRadius`; `CastInstance` adds both to every placement. A push moves away from the caster.
  - **Health conditions and `execute` (§3).** A `damage`, `knockback` or `debuff` step may carry
    `health: { below?, atOrAbove? }` (fractions of max health, base bar only). `TargetQuery` keeps
    the targets that meet it, read when the step runs, so a hit earlier in the cast counts. A new
    `execute` step (`ExecuteEffect`) kills the enemies at or below `atOrBelow` through
    `DamagePipeline.execute`: a damage step that only reduces a hit does not count and shields go
    too, but a step that blocks the hit fully (an unbreakable structure, a body that takes no
    damage) stops it. It is announced as a killing hit, so the kill, the XP, the assists and the
    ultimate meter follow as for any kill.
    It kills units only: its step sets `families: 'units'` (`ExecuteSpec`, `ripAndTear.ts`), which
    the effect turns into `TargetFilter.families` (§3) = `UNIT_FAMILIES`
    (`entities/unitFamilies.ts`), so an enemy structure or map object at or below the threshold
    is spared (DEC-382 (R6 A); DEC-206 (1) says "every enemy in the fan"). An
    `execute` step with no `families` kills an enemy of any family.
  - **Fear (§8).** `feared` (`content/status-effects/feared.ts`): half speed, `cannot-attack`,
    `cannot-cast`, soft control, a time from its `durationSeconds` to its `maxDurationSeconds`, and
    `steering: ['flee-source', 'cower']`: each Fear runs away or cowers (DEC-382 (R3 D)). A
    status's `steering` lists the forms it may take; each form names a `StatusSteering` strategy
    (`entities/strategies/`, the `steering` key of the strategy registry).
    `StatusEffectApplier.apply` draws what a status leaves open, from the match's seeded RNG
    (`state.rng`), when the application lands: a form when the status has two or more, then a
    whole tick count from `durationTicks` to `maxDurationTicks` when the source gives no time of its
    own. A status with one form and a fixed time draws nothing, so a match without Fear keeps its
    hash. `StatusEffectRuntime.steering` keeps the form. A reapplication is a new Fear: it draws
    again, and the later expiry wins. `StatusSteeringSystem` runs after the statuses and before
    `MovementSystem`; each tick it sets the newest steering status's `heading` through the
    strategy of that runtime's form. `flee-source` points straight away from the status's source,
    and keeps the last heading once the source is gone. `cower` writes a zero heading.
    `MovementSystem` walks the holder along that heading in place of its own
    (`Movement.advance(speedScale, heading)`); a zero heading slows it to a stop. So a command, a
    controller or `PathingSystem` steers underneath and takes over when the fear ends. A player's
    Legend runs or cowers too; its cast is refused (`cannot-cast`). `StateHasher` hashes the form
    and the heading of a steering status.
  - **Status immunity (DEC-207).** `UnitDefinition.statusImmunities` lists the statuses a unit
    never gets; the Sentinel's is `['feared']` (`content/legends/sentinel.ts`). `StatusEffects`
    keeps the list and `StatusEffectApplier.apply` refuses such a status from any source, with no
    event. `KnownStatusRefsRule` checks the ids at load.
  - **The `hit` area only in an `onHit` list (DEC-343, HC-B26 (5)).** The boot check walks each
    step with the list that holds it (`flattenSteps`); a list field named `onHit` (a shot's) and a
    status's `onHit` are `onHit` lists. Each shape's `validate` gets the list, and `HitShape`
    refuses a `hit` anywhere else, so content that puts it on a cast's own step or in a dash's
    `onPath` or `onEnd` fails at boot.
  - **Bots and client.** A Sentinel bot may now cast Rip & Tear at the enemy it fights
    (`pickReadySlot` aims at the enemy's position). The aim overlay paints a cone as its fan toward
    the pointer in darker blue, and a cone of 360 as a lighter-blue circle (DEC-206 (3)); the
    circle is drawn after the fan, both translucent. The aim target carries the caster's body
    radius.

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
