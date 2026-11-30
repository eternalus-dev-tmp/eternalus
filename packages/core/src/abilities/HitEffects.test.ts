import { describe, expect, it } from 'vitest';

import { DamagePipeline } from '../combat/DamagePipeline';
import { damageStepsWithoutLaneProgress } from '../combat/__fixtures__/damageSteps';
import { StatusEffectApplier } from '../combat/StatusEffectApplier';
import { Health } from '../components/Health';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import type { AbilityEffectSpec } from '../content/abilities/AbilityDefinition.types';
import { loadAbilities } from '../content/abilities/loadAbilities';
import { FURY } from '../content/status-effects/fury';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { STATUS_EFFECTS } from '../content/status-effects/statusEffectCatalogue';
import { loadTurrets } from '../content/structures/loadTurrets';
import type { UnitAttack } from '../content/units/units.types';
import type { Entity } from '../entities/Entity';
import type { GameEventMap } from '../state/GameEvents.types';
import type { Shooter } from '../state/HitRunner.types';
import { casterState } from './__fixtures__/casterState';
import { RecordingLauncher } from './__fixtures__/RecordingLauncher';
import { RecordingSummoner } from './__fixtures__/RecordingSummoner';
import { createDefaultAbilityRegistry } from './defaultAbilityRegistry';
import { HitEffects } from './HitEffects';
import { TargetQuery } from './TargetQuery';
import { AreaHitQuery } from '../state/AreaHitQuery';

const STATUSES = loadStatusEffects(30, 2);
/** A shot's on-hit step: 80 to the struck body. */
const SHOT_HIT: readonly AbilityEffectSpec[] = [
  { kind: 'damage', amount: 80, damageType: 'physical', shape: { kind: 'hit' } },
];
const REGISTRY = createDefaultAbilityRegistry(loadAbilities(30), 30);
const AMMO = loadTurrets(30).ammo;
/** A heavy bolt's attack: its onHit steps put `concussion` on the struck body. */
const HEAVY_BOLT = AMMO.get('bolt-heavy').attack;
/** A default bolt's attack: no onHit steps. */
const DEFAULT_BOLT = AMMO.get('bolt-default').attack;

/** A light Vanguard at the origin, a dark Vanguard it struck 1 m north, and one beside that. */
const setUp = (statusId: string) => {
  const { state, factory, caster } = casterState();
  const enemyAt = (x: number, y: number): Entity => {
    const enemy = factory.create('warrior', 'warrior', { position: { x, y }, team: 'dark' });
    state.entities.add(enemy);
    return enemy;
  };
  const struck = enemyAt(0, 1);
  const neighbour = enemyAt(0, 1.5);
  const statuses = new StatusEffectApplier(STATUSES);
  statuses.apply(state, caster.id, statusId, caster.id);
  const applied: GameEventMap['status-applied'][] = [];
  state.events.on('status-applied', (payload) => applied.push(payload));
  const hits = new HitEffects(
    REGISTRY,
    {
      damage: new DamagePipeline(damageStepsWithoutLaneProgress()),
      statuses,
      launcher: new RecordingLauncher(),
      summoner: new RecordingSummoner(),
    },
    new TargetQuery(REGISTRY, new AreaHitQuery()),
  );
  return { state, factory, caster, struck, neighbour, applied, hits };
};

/** A light shot's owner as it fired from the origin, under the heavy bolt's name. */
const SHOOTER: Shooter = {
  team: 'light',
  ownerLevel: 1,
  origin: { x: 0, y: 0 },
  source: { definitionId: 'turret' },
};

/** A heavy bolt whose onHit step concusses everyone in a 3 m circle around the struck body. */
const AREA_BOLT: UnitAttack = {
  ...HEAVY_BOLT,
  onHit: [
    {
      kind: 'debuff',
      statusId: 'concussion',
      durationTicks: 45,
      shape: { kind: 'circle', radius: 3 },
    },
  ],
};

/** A heavy bolt whose onHit step dashes the owner 4 m and damages around where it ends. */
const DASH_BOLT: UnitAttack = {
  ...HEAVY_BOLT,
  onHit: [
    {
      kind: 'dash',
      distance: 4,
      durationTicks: 4,
      onPath: [],
      onEnd: [
        {
          kind: 'damage',
          amount: 40,
          damageType: 'physical',
          shape: { kind: 'circle', radius: 3 },
        },
      ],
    },
  ],
};

/** Where the pushes under way will have moved `entity`, in all. */
const pushOf = (entity: Entity) =>
  entity
    .getComponent(Movement)
    .forcedPushes.reduce(
      (sum, push) => ({ x: sum.x + push.x * push.ticksLeft, y: sum.y + push.y * push.ticksLeft }),
      { x: 0, y: 0 },
    );

describe('HitEffects', () => {
  it('runs the attacker’s onHit steps on the struck body only, credited to the attacker', () => {
    const { state, caster, struck, neighbour, applied, hits } = setUp('fury');

    hits.afterHit(state, caster.id, struck.id);

    expect(applied).toEqual([{ entityId: struck.id, statusId: 'staggered', sourceId: caster.id }]);
    expect(pushOf(struck).x).toBeCloseTo(0);
    expect(pushOf(struck).y).toBeCloseTo(1);
    expect(pushOf(neighbour)).toEqual({ x: 0, y: 0 });
  });

  it("runs the attack's own onHit steps first, then the attacker's statuses' (05 §10)", () => {
    const { state, caster, struck, neighbour, applied, hits } = setUp('fury');

    hits.afterHit(state, caster.id, struck.id, HEAVY_BOLT);

    expect(applied).toEqual([
      { entityId: struck.id, statusId: 'concussion', sourceId: caster.id },
      { entityId: struck.id, statusId: 'staggered', sourceId: caster.id },
    ]);
    expect(pushOf(struck).y).toBeCloseTo(1);
    expect(pushOf(neighbour)).toEqual({ x: 0, y: 0 });
  });

  it("runs the attack's onHit steps for an attacker whose statuses have none", () => {
    const { state, caster, struck, applied, hits } = setUp('rallied');

    hits.afterHit(state, caster.id, struck.id, HEAVY_BOLT);

    expect(applied).toEqual([{ entityId: struck.id, statusId: 'concussion', sourceId: caster.id }]);
  });

  it('runs nothing for an attack and statuses with no onHit steps', () => {
    const { state, caster, struck, applied, hits } = setUp('rallied');

    hits.afterHit(state, caster.id, struck.id);
    hits.afterHit(state, caster.id, struck.id, DEFAULT_BOLT);

    expect(applied).toEqual([]);
    expect(pushOf(struck)).toEqual({ x: 0, y: 0 });
  });

  it("runs only the statuses' steps for an attack with no onHit steps", () => {
    const { state, caster, struck, applied, hits } = setUp('fury');

    hits.afterHit(state, caster.id, struck.id, DEFAULT_BOLT);

    expect(applied).toEqual([{ entityId: struck.id, statusId: 'staggered', sourceId: caster.id }]);
  });

  it("runs the attack's area step for a shot whose owner is gone: it hits the owner's enemies, not its allies (S4)", () => {
    const { state, caster, struck, neighbour, applied, hits, factory } = setUp('rallied');
    const ally = factory.create('warrior', 'warrior', { position: { x: 1, y: 0 }, team: 'light' });
    state.entities.add(ally);
    state.entities.remove(caster.id, 'died');
    applied.length = 0;

    hits.afterHit(state, caster.id, struck.id, AREA_BOLT, SHOOTER);

    expect(applied).toEqual([
      { entityId: struck.id, statusId: 'concussion', sourceId: caster.id },
      { entityId: neighbour.id, statusId: 'concussion', sourceId: caster.id },
    ]);
  });

  it('does nothing for a dash in the onHit of a shot whose owner is gone, and does not throw (S4)', () => {
    const { state, caster, struck, neighbour, hits } = setUp('rallied');
    const damaged: string[] = [];
    state.events.on('damage-applied', ({ targetId }) => damaged.push(targetId));
    state.entities.remove(caster.id, 'died');

    expect(() => {
      hits.afterHit(state, caster.id, struck.id, DASH_BOLT, SHOOTER);
    }).not.toThrow();
    expect(damaged).toEqual([]);
    expect(pushOf(struck)).toEqual({ x: 0, y: 0 });
    expect(pushOf(neighbour)).toEqual({ x: 0, y: 0 });
  });

  it('runs a shot’s steps on the struck body only, under the given id, grown by the level', () => {
    // Bleed on the caster: a status with no modifiers, so the hit is the step's amount alone.
    const { state, caster, struck, hits } = setUp('bleed');
    const dealt: GameEventMap['damage-applied'][] = [];
    state.events.on('damage-applied', (payload) => dealt.push(payload));

    hits.runCast(
      state,
      {
        casterId: caster.id,
        sourceId: 'hamstring',
        slot: 'ability-3',
        steps: SHOT_HIT,
        scaling: { amount: { perLevel: 0.5 } },
        casterLevel: 3,
      },
      { from: { x: 0, y: 0.5 }, to: { x: 0, y: 1 } },
      struck.id,
    );

    // 80 x (1 + 0.5 x (3 - 1)); the neighbour 0.5 m further is not in the `hit` shape.
    expect(dealt.map(({ targetId, amount, source }) => [targetId, amount, source])).toEqual([
      [struck.id, 160, { attackerId: caster.id, kind: 'ability', definitionId: 'hamstring' }],
    ]);
  });

  it('runs nothing when the struck body is gone', () => {
    const { state, caster, struck, applied, hits } = setUp('fury');
    state.entities.remove(struck.id, 'died');

    hits.afterHit(state, caster.id, struck.id);

    expect(applied).toEqual([]);
  });

  it('runs nothing for an attacker that is gone when no shooter is given (critic r3 N1)', () => {
    const { state, caster, struck, applied, hits } = setUp('rallied');
    state.entities.remove(caster.id, 'died');
    applied.length = 0;

    hits.afterHit(state, caster.id, struck.id, HEAVY_BOLT);

    expect(applied).toEqual([]);
  });

  it('runs nothing for an attacker in the store that has no position (critic r3 N1)', () => {
    const { state, caster, struck, applied, hits } = setUp('rallied');
    caster.removeComponent(Transform);
    applied.length = 0;

    hits.afterHit(state, caster.id, struck.id, HEAVY_BOLT, SHOOTER);

    expect(applied).toEqual([]);
  });

  describe('runSteps (a lit arrow, HC-Q89, DEC-345)', () => {
    const BURN: readonly AbilityEffectSpec[] = [
      { kind: 'debuff', statusId: 'burn', shape: { kind: 'hit' } },
    ];

    it("runs the given steps on the struck body only, credited to the attacker, and not the attacker's statuses' steps", () => {
      const { state, caster, struck, neighbour, applied, hits } = setUp('fury');

      hits.runSteps(state, caster.id, struck.id, 'bow', BURN);

      expect(applied).toEqual([{ entityId: struck.id, statusId: 'burn', sourceId: caster.id }]);
      expect(neighbour.getComponent(StatusEffects).active).toEqual([]);
      expect(pushOf(struck)).toEqual({ x: 0, y: 0 });
    });

    it('runs the steps from the shooter when the owner is gone, and nothing without one', () => {
      const { state, caster, struck, applied, hits } = setUp('rallied');
      state.entities.remove(caster.id, 'died');
      applied.length = 0;

      hits.runSteps(state, caster.id, struck.id, 'bow', BURN);
      expect(applied).toEqual([]);
      hits.runSteps(state, caster.id, struck.id, 'bow', BURN, SHOOTER);

      expect(applied).toEqual([{ entityId: struck.id, statusId: 'burn', sourceId: caster.id }]);
    });

    it('runs nothing for no steps or a struck body that is gone', () => {
      const { state, caster, struck, applied, hits } = setUp('rallied');

      hits.runSteps(state, caster.id, struck.id, 'bow', []);
      state.entities.remove(struck.id, 'died');
      hits.runSteps(state, caster.id, struck.id, 'bow', BURN);

      expect(applied).toEqual([]);
    });
  });

  it('deals an onHit damage step’s plain amount for an Erudition holder (DEC-337)', () => {
    const catalogue = loadStatusEffects(30, 2, [
      ...STATUS_EFFECTS.all(),
      {
        ...FURY,
        id: 'searing',
        modifiers: [],
        onHit: [{ kind: 'damage', amount: 10, damageType: 'physical', shape: { kind: 'hit' } }],
      },
    ]);
    /** The health the struck body loses to one hit by an attacker with `statusIds`. */
    const lossWith = (statusIds: readonly string[]): number => {
      const { state, factory, caster } = casterState();
      const struck = factory.create('warrior', 'warrior', {
        position: { x: 0, y: 1 },
        team: 'dark',
      });
      state.entities.add(struck);
      const statuses = new StatusEffectApplier(catalogue);
      for (const statusId of statusIds) {
        statuses.apply(state, caster.id, statusId, caster.id);
      }
      const health = struck.getComponent(Health);
      const before = health.current;
      new HitEffects(
        REGISTRY,
        {
          damage: new DamagePipeline(damageStepsWithoutLaneProgress()),
          statuses,
          launcher: new RecordingLauncher(),
          summoner: new RecordingSummoner(),
        },
        new TargetQuery(REGISTRY, new AreaHitQuery()),
      ).afterHit(state, caster.id, struck.id);
      return before - health.current;
    };

    expect(lossWith(['searing'])).toBeGreaterThan(0);
    expect(lossWith(['searing', 'erudition'])).toBe(lossWith(['searing']));
  });

  it('keeps an onHit knock-back’s stagger time for an Erudition holder (DEC-337 (3))', () => {
    /** The ticks the struck body stays staggered after one hit by an attacker with `statusIds`. */
    const staggerWith = (statusIds: readonly string[]): number | null | undefined => {
      const { state, factory, caster } = casterState();
      const struck = factory.create('warrior', 'warrior', {
        position: { x: 0, y: 1 },
        team: 'dark',
      });
      state.entities.add(struck);
      const statuses = new StatusEffectApplier(STATUSES);
      for (const statusId of statusIds) {
        statuses.apply(state, caster.id, statusId, caster.id);
      }
      new HitEffects(
        REGISTRY,
        {
          damage: new DamagePipeline(damageStepsWithoutLaneProgress()),
          statuses,
          launcher: new RecordingLauncher(),
          summoner: new RecordingSummoner(),
        },
        new TargetQuery(REGISTRY, new AreaHitQuery()),
      ).afterHit(state, caster.id, struck.id);
      const expires = struck
        .getComponent(StatusEffects)
        .active.find(({ definition }) => definition.id === 'staggered')?.expiresTick;
      return expires === undefined || expires === null ? expires : expires - state.tick;
    };

    expect(staggerWith(['fury'])).toBeGreaterThan(0);
    expect(staggerWith(['fury', 'erudition'])).toBe(staggerWith(['fury']));
  });
});
