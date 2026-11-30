/**
 * An ability bar slot (architecture 05 §6); `ability-4` is the ultimate. `granted` holds the ability
 * an active status grants (Fury's dash, DEC-270) and is empty otherwise. Content owns it because a
 * kit names abilities by slot order; `commands/Command.types.ts` re-exports it.
 */
export type AbilitySlot =
  | 'ability-1'
  | 'ability-2'
  | 'ability-3'
  | 'ability-4'
  | 'gadget-1'
  | 'gadget-2'
  | 'default-action'
  | 'granted';

/**
 * Why a cast was refused (05 §6). `unavailable`: the ability has no effects yet (`effects: []`),
 * so it is in a kit but cannot be cast until its class's PR builds it. `no-room`: the body that
 * the cast grows has no room where the caster stands (Berserk, `BuffEffect.casterBlockedBy`;
 * DEC-382, HC-Q113).
 */
export type AbilityRejectReason =
  | 'empty-slot'
  | 'dead'
  | 'on-cooldown'
  | 'not-enough-aether'
  | 'not-charged'
  | 'casting'
  | 'cannot-cast'
  | 'no-target'
  | 'no-room'
  | 'restricted'
  | 'unavailable';

/**
 * Which kind of slot an ability fills (05 §2). `granted`: only a status grants it, for as long as
 * it lasts (the `granted` slot; a kit may not name it). `passive`: a Legend spec's `passiveId`
 * or a class's `defaultPassiveId` names it (`passiveOf`); it is on no bar slot and is never cast,
 * and its steps run when the Legend spawns and again after each reset (`LegendReset`: a respawn
 * or a Duel round; 05 §7). `gadget`: an artifact (05 §11) on `gadget-1` or `gadget-2`, named by a
 * Legend spec's `artifacts`.
 * `default-action` joins when the first ability of that kind is built.
 */
type AbilitySlotKind = 'ability' | 'ultimate' | 'granted' | 'passive' | 'gadget';

/**
 * How a cast is aimed (05 §2): `self` acts around the caster; `directional` follows the aim vector
 * with no range (dashes, a thrown shot); `heading` ignores the aim and goes the way the caster
 * moves, or the way it faces when still (Fury's dash, DEC-270). `aimed` and `target-unit` join with
 * their first ability.
 */
type AbilityTargeting =
  { readonly kind: 'self' } | { readonly kind: 'directional' } | { readonly kind: 'heading' };

/**
 * The area an effect step covers (05 §3). `circle` is centred on the caster, or on the dash's end
 * for a dash's `onEnd` step; `path` is the capsule a dash sweeps, `width` metres across (its length
 * is the dash's `distance`); `hit` is the body a basic attack or a shot just struck, for a
 * status's `onHit` steps (Fury) and a shot's (Hamstring); `cone` is a fan from the caster along
 * the aim, `reach` metres past its body edge (DEC-319) and `arcDegrees` wide, or the whole circle of
 * that reach at 360 (Rip & Tear, DEC-206).
 */
export type EffectShape =
  | { readonly kind: 'circle'; readonly radius: number }
  | { readonly kind: 'path'; readonly width: number }
  | { readonly kind: 'hit' }
  | { readonly kind: 'cone'; readonly reach: number; readonly arcDegrees: number };

/** What kind of damage a hit deals (`balancing.md` ability table). */
type DamageType = 'physical' | 'magical';

/**
 * Which targets of a step's `shape` it acts on by their health, as fractions of max health (base
 * health, no shields) read when the step runs (Rip & Tear, DEC-204): `below` takes those under it,
 * `atOrAbove` those at or above it; both may be set. Each is from 0 to 1 (checked at load).
 */
export type HealthCondition = { readonly below?: number; readonly atOrAbove?: number };

/** Damages every target in `shape` (05 §3 `DamageEffect`). */
export type DamageSpec = {
  readonly kind: 'damage';
  readonly amount: number;
  readonly damageType: DamageType;
  readonly shape: EffectShape;
  /** Damage multiplier against structures and obstacles; absent = 1. */
  readonly structureMultiplier?: number;
  /** Only the targets whose health meets it; absent = every target. */
  readonly health?: HealthCondition;
};

/**
 * Kills every target in `shape` at or below `atOrBelow` of its max health, read when the step runs
 * (Rip & Tear, DEC-204: "enemies at or below 10% health die"); nothing reduces it (`ExecuteEffect`).
 */
export type ExecuteSpec = {
  readonly kind: 'execute';
  readonly atOrBelow: number;
  readonly shape: EffectShape;
  /** `'units'`: only Legends, mobs and bosses (`entities/unitFamilies`); absent = every family. */
  readonly families?: 'units';
};

/**
 * Pushes every target in `shape` away from the shape's centre (05 §3 `KnockbackEffect`; forced
 * motion, not an impulse, plan arch call 6): `distance` metres for a target of base mass, less for
 * a heavier one (DEC-208, `knockback.ts`). `knockup` also applies the `knockup` status.
 */
export type KnockbackSpec = {
  readonly kind: 'knockback';
  readonly distance: number;
  readonly knockup?: boolean;
  readonly shape: EffectShape;
  /** Only the targets whose health meets it; absent = every target. */
  readonly health?: HealthCondition;
};

/** Applies a negative status to every target in `shape` (05 §3 `DebuffEffect`); seconds as authored. */
type AuthoredDebuffSpec = {
  readonly kind: 'debuff';
  readonly statusId: string;
  /** Overrides the status's own duration; absent = the status's duration. */
  readonly durationSeconds?: number;
  /** How many times the status is applied to each target (bleed stacks, DEC-269); absent = 1. */
  readonly stacks?: number;
  readonly shape: EffectShape;
  /** Only the targets whose health meets it; absent = every target. */
  readonly health?: HealthCondition;
};

/**
 * `T` as loaded (architecture 03 §8, DEC-241): every `<name>Seconds` field, at any depth, becomes
 * `<name>Ticks`. `loadAbilities` converts every authored time this way, whatever the step's kind,
 * so a new effect kind needs no loader change.
 */
export type InTicks<T> = T extends readonly (infer Item)[]
  ? readonly InTicks<Item>[]
  : T extends object
    ? {
        readonly [K in keyof T as K extends `${infer Name}Seconds` ? `${Name}Ticks` : K]: InTicks<
          T[K]
        >;
      }
    : T;

/**
 * `T` without its time fields, at any depth: every `<name>Seconds` (as authored) and `<name>Ticks`
 * (as loaded) field dropped. What loading leaves as authored (kinds, areas, distances, nested
 * steps), so an authored step and a loaded one both fit it: what `AbilityEffect.describe` reads.
 */
export type WithoutTimes<T> = T extends readonly (infer Item)[]
  ? readonly WithoutTimes<Item>[]
  : T extends object
    ? {
        readonly [
          K in keyof T as K extends `${string}Seconds` | `${string}Ticks` ? never : K
        ]: WithoutTimes<T[K]>;
      }
    : T;

/** A loaded debuff: the duration override in ticks. */
export type DebuffSpec = InTicks<AuthoredDebuffSpec>;

/**
 * Applies a status to the caster itself (05 §3 `BuffEffect`); seconds as authored. No `shape`:
 * every buff built so far is on self (Fury; Veil, Berserk and Imbue to come). The ally shape
 * joins with the first ally buff.
 */
type AuthoredBuffSpec = {
  readonly kind: 'buff';
  readonly statusId: string;
  /** Overrides the status's own duration; absent = the status's duration. */
  readonly durationSeconds?: number;
};

/** A loaded buff: the duration override in ticks. */
export type BuffSpec = InTicks<AuthoredBuffSpec>;

/** An effect that acts on the targets in its `shape`, as authored. */
type AuthoredShapedEffectSpec = DamageSpec | KnockbackSpec | AuthoredDebuffSpec | ExecuteSpec;

/**
 * Moves the caster `distance` metres along the aim (05 §3 `DashEffect`); `onPath` runs on the
 * units the dash sweeps, `onEnd` where it stops. Seconds as authored.
 */
type AuthoredDashSpec = {
  readonly kind: 'dash';
  readonly distance: number;
  readonly durationSeconds: number;
  readonly onPath: readonly AuthoredShapedEffectSpec[];
  readonly onEnd: readonly AuthoredShapedEffectSpec[];
};

/** A loaded dash: its duration in ticks. */
export type DashSpec = InTicks<AuthoredDashSpec>;

/**
 * Puts the caster's other weapon in its hand (DEC-303: the Zealot's talons and bow): the weapons
 * are the caster's `Loadout`, so the step has no fields.
 */
export type SwapWeaponSpec = { readonly kind: 'swap-weapon' };

/**
 * Throws a shot along the cast's direction (05 §3 `ProjectileEffect`). `projectileId` names its
 * flight (speed, width, range: the `ProjectileDefinition`, one place for them, as a weapon's shot,
 * DEC-314 (5)); `onHit` runs on the first enemy body it touches (the `hit` shape). Seconds as
 * authored.
 */
type AuthoredProjectileSpec = {
  readonly kind: 'projectile';
  readonly projectileId: string;
  readonly onHit: readonly AuthoredShapedEffectSpec[];
};

/** A loaded shot: its `onHit` steps' times in ticks. */
export type ProjectileSpec = InTicks<AuthoredProjectileSpec>;

/**
 * Places one body from a definition, owned by the caster (05 §3 `SummonEffect`; Shield Wall,
 * DEC-330 (7)): `distance` metres from the caster's centre along the cast's direction, facing that
 * way. The caster holds at most `maxActive` bodies of the definition: a new one removes the oldest.
 */
export type SummonSpec = {
  readonly kind: 'summon';
  /** The body's definition (`content/obstacles/`). */
  readonly definitionId: string;
  readonly distance: number;
  readonly maxActive: number;
};

/**
 * One step of an ability's cast timeline as authored (05 §3); one effect strategy per `kind`. A
 * status's `onHit` steps are authored the same way.
 */
export type AuthoredEffectSpec =
  | AuthoredShapedEffectSpec
  | AuthoredDashSpec
  | AuthoredBuffSpec
  | SwapWeaponSpec
  | AuthoredProjectileSpec
  | SummonSpec;

/** One loaded effect step: every time in ticks. A status's `onHit` steps are loaded this way. */
export type AbilityEffectSpec = InTicks<AuthoredEffectSpec>;

/**
 * A step of an ability's own cast timeline (05 §3, §4): `Step` plus an optional `delaySeconds`,
 * the time from the cast to the step (absent = at the cast; loaded as `delayTicks`). Only an
 * ability's top-level steps wait: a dash's `onPath` and `onEnd` steps and a status's `onHit`
 * steps run when their parent places them. The delays never decrease along the list
 * (`loadAbilities`), so the steps fire in list order.
 */
type Delayed<Step> = Step & { readonly delaySeconds?: number };

/**
 * What `loadAbilities` reads of any effect step: its kind. The shipped steps are
 * `AuthoredEffectSpec`; a test may author a kind that union does not list (the Fake Bolt litmus,
 * 05 §16). Each kind's fields are its strategy's to check (`AbilityEffect.validate`).
 */
export type AuthoredStep = { readonly kind: string };

/**
 * A cast precondition as data (05 §5); one `AbilityRestriction` class per `kind`. The other kinds
 * of 05 §5 join with their first use.
 */
export type AbilityRestrictionSpec = { readonly kind: 'min-level'; readonly level: number };

/** What every ability has, authored or loaded. */
export type AbilityBase = {
  /** Kebab-case content id (`blade-runner`); never renamed once a save or a release stores it. */
  readonly id: string;
  readonly displayName: string;
  /** One or two plain sentences for the kit rows and the HUD. */
  readonly description: string;
  /** The Legend class whose pool may hold it (abilities are class-specific, 06). */
  readonly classId: string;
  readonly slot: AbilitySlotKind;
  /** 0 for an ultimate: the meter gates it (DEC-202). */
  readonly aetherCost: number;
  /** How the cast aims; `null` while the ability has no effects (not built yet). */
  readonly targeting: AbilityTargeting | null;
  readonly restrictions: readonly AbilityRestrictionSpec[];
  /** Per-level growth of a spec field, e.g. `{ amount: { perLevel: 0.04 } }` (05 §2, §13). */
  readonly scaling: Readonly<Record<string, { readonly perLevel: number }>>;
  /**
   * Whether a bot may cast it; absent means it may. `false` for an ability the bots leave alone:
   * the Zealot's Weapon Swap, so bots keep the talons (`INBOX.md` HC-Q83, option A).
   */
  readonly canBotCast?: boolean;
};

/** An ability as authored whose effect steps are `Step`: times in seconds. */
export type AuthoredAbilityWith<Step extends AuthoredStep> = AbilityBase & {
  /** 0 for an ultimate: the meter gates it (DEC-202). */
  readonly cooldownSeconds: number;
  /** The cast timeline, in order; each step may wait `delaySeconds` after the cast. */
  readonly effects: readonly Delayed<Step>[];
};

/**
 * An ability as authored in `content/abilities/<camelId>.ts`: times in seconds. `effects: []`
 * marks an ability that is in a kit but not built yet; it cannot be cast (`unavailable`).
 */
export type AuthoredAbility = AuthoredAbilityWith<AuthoredEffectSpec>;

/** A loaded ability whose effect steps are `Step`: times in ticks. */
export type AbilityDefinitionWith<Step> = AbilityBase & {
  readonly cooldownTicks: number;
  readonly effects: readonly Step[];
};

/**
 * One loaded ability (05 §2): times in ticks, a step's delay as `delayTicks`. Shared, immutable
 * and keyed by `id`; built only by `loadAbilities`.
 */
export type AbilityDefinition = AbilityDefinitionWith<InTicks<Delayed<AuthoredEffectSpec>>>;

/**
 * The abilities a Legend equips (DEC-198): three abilities for `ability-1` to `ability-3`, in
 * order, and the ultimate for `ability-4`. Every id comes from the class's `abilityPool`
 * (`KitInPoolRule`). The ability half of 05 §12's `Loadout`, with no varieties yet.
 */
export type AbilityKit = {
  readonly abilities: readonly [string, string, string];
  readonly ultimate: string;
};
