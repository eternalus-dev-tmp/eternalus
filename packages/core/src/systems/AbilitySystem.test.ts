import { describe, expect, it } from 'vitest';

import { casterState, TEST_KIT } from '../abilities/__fixtures__/casterState';
import { RecordingEffect } from '../abilities/__fixtures__/RecordingEffect';
import { RecordingLauncher } from '../abilities/__fixtures__/RecordingLauncher';
import { RecordingSummoner } from '../abilities/__fixtures__/RecordingSummoner';
import {
  ABILITIES_WITH_FAKES,
  fakeAbility,
  testAbilityRegistry,
} from '../abilities/__fixtures__/fakeAbilities';
import { CastValidator } from '../abilities/CastValidator';
import { createDefaultAbilityRegistry } from '../abilities/defaultAbilityRegistry';
import { TargetQuery } from '../abilities/TargetQuery';
import { DamagePipeline } from '../combat/DamagePipeline';
import { damageStepsWithoutLaneProgress } from '../combat/__fixtures__/damageSteps';
import { StatusEffectApplier } from '../combat/StatusEffectApplier';
import { Abilities } from '../components/Abilities';
import { Aether } from '../components/Aether';
import { Health } from '../components/Health';
import { Jump } from '../components/Jump';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import { loadAbilities } from '../content/abilities/loadAbilities';
import { ContentCatalogue } from '../content/ContentCatalogue';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { NullLogger } from '../diagnostics/NullLogger';
import type { GameState } from '../state/GameState';
import { AbilitySystem } from './AbilitySystem';
import { AreaHitQuery } from '../state/AreaHitQuery';

const STATUSES = loadStatusEffects(30, 2);
const AIM = { point: { x: 0, y: 5 }, targetId: null };

/** A system over a registry whose `fake-strike` and `fake-blast` record into one log. */
const setUp = () => {
  const { state, factory, caster } = casterState({
    ...TEST_KIT,
    abilities: ['fake-strike', 'fake-two-step', 'fake-later'],
  });
  const strike = new RecordingEffect('fake-strike');
  const blast = new RecordingEffect('fake-blast', strike.log);
  const abilities = new ContentCatalogue([
    ...ABILITIES_WITH_FAKES.all(),
    fakeAbility({
      id: 'fake-two-step',
      effects: [{ kind: 'fake-blast' }, { kind: 'fake-strike' }],
    }),
    fakeAbility({
      id: 'fake-later',
      targeting: { kind: 'directional' },
      effects: [{ kind: 'fake-strike' }, { kind: 'fake-blast', delayTicks: 3 }],
    }),
  ]);
  const registry = testAbilityRegistry([strike, blast], abilities);
  const system = new AbilitySystem(
    registry,
    new CastValidator(registry),
    {
      damage: new DamagePipeline(damageStepsWithoutLaneProgress()),
      statuses: new StatusEffectApplier(STATUSES),
      launcher: new RecordingLauncher(),
      summoner: new RecordingSummoner(),
    },
    new TargetQuery(registry, new AreaHitQuery()),
  );
  const events: string[] = [];
  state.events.on('ability-cast', ({ casterId, abilityId, slot }) =>
    events.push(`cast ${casterId} ${abilityId} ${slot}`),
  );
  state.events.on('command-rejected', ({ reason }) => events.push(`rejected ${reason}`));
  const run = (s: GameState = state): void => {
    system.update({ state: s, logger: new NullLogger() });
  };
  /** Advances the state one tick and runs the system in it. */
  const next = (): void => {
    state.advanceTick();
    run();
  };
  return { state, factory, caster, log: strike.log, events, run, next };
};

describe('AbilitySystem', () => {
  it('pays the price, stamps the cooldown from the cast tick, emits ability-cast and runs the steps', () => {
    const { state, caster, log, events, run } = setUp();
    const aether = caster.getComponent(Aether);
    const before = aether.current;
    const slot = caster.getComponent(Abilities).slot('ability-1');
    slot?.queue(AIM);

    run();

    expect(aether.current).toBe(before - 30);
    expect(slot?.cooldownUntilTick).toBe(state.tick + 90);
    expect(slot?.pendingCast).toBeNull();
    expect(events).toEqual(['cast entity-1 fake-strike ability-1']);
    expect(log).toHaveLength(1);
    expect(log[0]?.cast).toMatchObject({
      casterId: 'entity-1',
      abilityId: 'fake-strike',
      slot: 'ability-1',
      tick: state.tick,
      aim: AIM,
      direction: { x: 0, y: 1 },
      placement: { from: { x: 0, y: 0 }, to: { x: 0, y: 0 } },
    });
  });

  it('runs an ability’s steps in list order', () => {
    const { caster, log, run } = setUp();
    caster.getComponent(Abilities).slot('ability-2')?.queue(AIM);

    run();

    expect(log.map(({ spec }) => spec.kind)).toEqual(['fake-blast', 'fake-strike']);
  });

  it('charges the concussed price (+25%)', () => {
    const { state, caster, run } = setUp();
    const aether = caster.getComponent(Aether);
    const before = aether.current;
    caster.getComponent(StatusEffects).apply(STATUSES.get('concussion'), null, state.tick);
    caster.getComponent(Abilities).slot('ability-1')?.queue(AIM);

    run();

    expect(aether.current).toBe(before - 37.5);
  });

  it('checks again and drops a cast that is no longer allowed, as command-rejected', () => {
    const { state, caster, log, events, run } = setUp();
    const aether = caster.getComponent(Aether);
    const before = aether.current;
    caster.getComponent(Abilities).slot('ability-1')?.queue(AIM);
    // Stunned between the command and the cast.
    caster.getComponent(StatusEffects).apply(STATUSES.get('stun'), null, state.tick);

    run();

    expect(events).toEqual(['rejected cannot-cast']);
    expect(log).toEqual([]);
    expect(aether.current).toBe(before);
    expect(caster.getComponent(Abilities).slot('ability-1')?.pendingCast).toBeNull();
  });

  it('refuses a cast queued on the ground and run in the air as cannot-cast, and spends nothing (DEC-420 (4))', () => {
    const { caster, log, events, run } = setUp();
    const aether = caster.getComponent(Aether);
    const before = aether.current;
    const slot = caster.getComponent(Abilities).slot('ability-1');
    slot?.queue(AIM);
    // Takes off between the command and the cast.
    caster.getComponent(Jump).takeOff({ x: 0, y: 0 });

    run();

    expect(events).toEqual(['rejected cannot-cast']);
    expect(log).toEqual([]);
    expect(aether.current).toBe(before);
    expect(slot?.cooldownUntilTick).toBe(0);
    expect(slot?.pendingCast).toBeNull();
  });

  it('casts for every caster in id order', () => {
    const { state, factory, caster, events, run } = setUp();
    const second = factory.create('warrior', 'warrior', { position: { x: 9, y: 9 }, team: 'dark' });
    const third = factory.create('warrior', 'warrior', { position: { x: 1, y: 9 }, team: 'dark' });
    expect([caster.id, second.id, third.id]).toEqual(['entity-1', 'entity-2', 'entity-3']);
    // The store holds them as 1, 3, 2.
    state.entities.add(third);
    state.entities.add(second);
    for (const entity of [caster, second, third]) {
      entity.getComponent(Abilities).slot('ability-1')?.queue(AIM);
    }

    run();

    expect(events).toEqual([
      'cast entity-1 fake-strike ability-1',
      'cast entity-2 fake-strike ability-1',
      'cast entity-3 fake-strike ability-1',
    ]);
  });

  it('fires a later step on its due tick where the caster then is, and drops the cast after it', () => {
    const { state, caster, log, events, run, next } = setUp();
    const bar = caster.getComponent(Abilities);
    bar.slot('ability-3')?.queue(AIM);

    run();
    const kept = bar.castsInProgress.map(
      ({ abilityId, nextStep }) => `${abilityId} ${String(nextStep)}`,
    );
    next();
    next();
    const beforeDue = log.length;
    caster.getComponent(Transform).moveTo({ x: 2, y: 1 });
    next();

    expect(events).toEqual(['cast entity-1 fake-later ability-3']);
    expect(kept).toEqual(['fake-later 1']);
    expect(beforeDue).toBe(1);
    expect(log.map(({ spec, cast }) => `${spec.kind} ${String(cast.tick)}`)).toEqual([
      'fake-strike 0',
      'fake-blast 0',
    ]);
    expect(state.tick).toBe(3);
    expect(log[1]?.cast).toMatchObject({
      placement: { from: { x: 2, y: 1 }, to: { x: 2, y: 1 } },
      direction: { x: 0, y: 1 }, // fixed at the cast, from where the caster stood then
      aim: AIM,
    });
    expect(bar.castsInProgress).toEqual([]);
  });

  it('keeps a waiting cast as the same object on a tick with no due step', () => {
    const { caster, run, next } = setUp();
    const bar = caster.getComponent(Abilities);
    bar.slot('ability-3')?.queue(AIM);
    run();
    const [waiting] = bar.castsInProgress;
    next();
    next();

    expect(waiting).toBeDefined();
    expect(bar.castsInProgress).toHaveLength(1);
    expect(bar.castsInProgress[0]).toBe(waiting);
  });

  it('fires the tick’s new casts before the later steps of older casts', () => {
    const { caster, log, run, next } = setUp();
    const bar = caster.getComponent(Abilities);
    bar.slot('ability-3')?.queue(AIM);
    run();
    next();
    next();

    bar.slot('ability-2')?.queue(AIM);
    next();

    expect(log.map(({ spec, cast }) => `${spec.kind} ${cast.abilityId}`)).toEqual([
      'fake-strike fake-later',
      'fake-blast fake-two-step',
      'fake-strike fake-two-step',
      'fake-blast fake-later',
    ]);
  });

  it('drops the steps still to come of a caster that died before they were due', () => {
    const { caster, log, run, next } = setUp();
    const bar = caster.getComponent(Abilities);
    bar.slot('ability-3')?.queue(AIM);
    run();

    const health = caster.getComponent(Health);
    health.applyDamage(health.max);
    next();
    next();
    next();

    expect(log.map(({ spec }) => spec.kind)).toEqual(['fake-strike']);
    expect(bar.castsInProgress).toEqual([]);
  });
  it('gives a cast the ability stats its caster holds when the steps fire (Erudition, DEC-337)', () => {
    const { state, caster, log, run } = setUp();
    const statuses = caster.getComponent(StatusEffects);
    statuses.apply(STATUSES.get('erudition'), null, 0);
    caster.getComponent(Abilities).slot('ability-1')?.queue(AIM);

    run();
    log[0]?.cast.applyStatus(caster.id, { statusId: 'stun', durationTicks: 90 });

    expect(log[0]?.cast.potency).toBeCloseTo(1.1);
    const stun = statuses.active.find(({ definition }) => definition.id === 'stun');
    expect(stun?.expiresTick).toBe(state.tick + 108);
  });

  it('reads the ability stats again on the tick a later step fires (DEC-337 (7))', () => {
    const { caster, log, run, next } = setUp();
    caster.getComponent(Abilities).slot('ability-3')?.queue(AIM);
    run();
    caster.getComponent(StatusEffects).apply(STATUSES.get('erudition'), null, 1);
    next();
    next();
    next();

    expect(log.map(({ spec }) => spec.kind)).toEqual(['fake-strike', 'fake-blast']);
    expect(log[0]?.cast.potency).toBe(1);
    expect(log[1]?.cast.potency).toBeCloseTo(1.1);
  });

  it('puts on each due passive in id order, with no price, no cooldown and no ability-cast', () => {
    const { state, factory, caster } = casterState();
    const registry = createDefaultAbilityRegistry(loadAbilities(30), 30);
    const system = new AbilitySystem(
      registry,
      new CastValidator(registry),
      {
        damage: new DamagePipeline(damageStepsWithoutLaneProgress()),
        statuses: new StatusEffectApplier(STATUSES),
        launcher: new RecordingLauncher(),
        summoner: new RecordingSummoner(),
      },
      new TargetQuery(registry, new AreaHitQuery()),
    );
    const run = (): void => {
      system.update({ state, logger: new NullLogger() });
    };
    const second = factory.create('warrior', 'warrior', { position: { x: 9, y: 9 }, team: 'dark' });
    const third = factory.create('warrior', 'warrior', { position: { x: 1, y: 9 }, team: 'dark' });
    state.entities.add(third); // the store holds them as 1, 3, 2
    state.entities.add(second);
    for (const entity of [caster, second, third]) {
      entity.addComponent(new Abilities(TEST_KIT, 'erudition'));
    }
    const events: string[] = [];
    state.events.on('ability-cast', ({ abilityId }) => events.push(abilityId));
    const applied: string[] = [];
    state.events.on('status-applied', ({ entityId, statusId }) =>
      applied.push(`${entityId} ${statusId}`),
    );
    const before = caster.getComponent(Aether).current;

    run();

    expect(applied).toEqual(['entity-1 erudition', 'entity-2 erudition', 'entity-3 erudition']);
    expect(events).toEqual([]);
    expect(caster.getComponent(Aether).current).toBe(before);
    const bar = caster.getComponent(Abilities);
    expect(bar.isPassiveDue).toBe(false);
    expect(bar.slots.every((slot) => slot.cooldownUntilTick === 0)).toBe(true);

    run();

    expect(applied).toHaveLength(3); // put on once, not every tick
  });

  it('puts on a due passive in the air: only casts stop there, not a passive (DEC-420 (4))', () => {
    const { state, caster } = casterState();
    const registry = createDefaultAbilityRegistry(loadAbilities(30), 30);
    const system = new AbilitySystem(
      registry,
      new CastValidator(registry),
      {
        damage: new DamagePipeline(damageStepsWithoutLaneProgress()),
        statuses: new StatusEffectApplier(STATUSES),
        launcher: new RecordingLauncher(),
        summoner: new RecordingSummoner(),
      },
      new TargetQuery(registry, new AreaHitQuery()),
    );
    caster.addComponent(new Abilities(TEST_KIT, 'erudition'));
    caster.getComponent(Jump).takeOff({ x: 0, y: 0 });
    const applied: string[] = [];
    state.events.on('status-applied', ({ statusId }) => applied.push(statusId));

    system.update({ state, logger: new NullLogger() });

    expect(applied).toEqual(['erudition']);
  });
});
