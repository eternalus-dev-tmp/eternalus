import { describe, expect, it } from 'vitest';

import { Health } from '../components/Health';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { STRUCTURE_DEFINITIONS } from '../content/structures/structureCatalogue';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import type { MapDefinition } from '../content/maps/maps.types';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { GameState } from '../state/GameState';
import { DamagePipeline } from './DamagePipeline';
import { damageStepsWithoutLaneProgress } from './__fixtures__/damageSteps';
import type { DamageSource } from '../state/GameEvents.types';

const SOURCE: DamageSource = { attackerId: 'entity-9', kind: 'weapon', definitionId: 'sword' };

const setUp = (map: MapDefinition | null = null): GameState => {
  const state = new GameState(
    createDefaultGameConfig(),
    1,
    map === null ? null : matchWorldOf(map),
  );
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(createDefaultGameConfig().tickRate),
  );
  state.entities.add(
    factory.create('light-mob', 'training-dummy', { position: { x: 0, y: 0 }, team: 'dark' }),
  );
  state.entities.add(
    factory.create('light-mob', 'training-dummy', { position: { x: 0, y: 0 }, team: 'light' }),
  );
  return state;
};

const healthOf = (state: GameState): Health => {
  const target = state.entities.get('entity-1');
  if (target === undefined) {
    throw new Error('The dummy was not spawned.');
  }
  return target.getComponent(Health);
};

describe('DamagePipeline', () => {
  it('drains shields before health and announces the hit with its source', () => {
    const state = setUp();
    healthOf(state).addShield('entity-50', 10);

    const result = new DamagePipeline(damageStepsWithoutLaneProgress()).apply(
      state,
      'entity-1',
      15,
      SOURCE,
    );

    expect(result).toEqual({ applied: true, amount: 5, absorbed: 10, killed: false });
    expect(healthOf(state).current).toBe(healthOf(state).max - 5);
    expect(state.events.recentEvents().map((event) => event.type)).toEqual(['damage-applied']);
  });

  it('names the killer on the hit that takes health to 0, and only that hit', () => {
    const state = setUp();
    const pipeline = new DamagePipeline(damageStepsWithoutLaneProgress());

    const lethal = pipeline.apply(state, 'entity-1', 1_000_000, SOURCE);
    const after = pipeline.apply(state, 'entity-1', 1, SOURCE);

    expect(lethal).toMatchObject({ applied: true, killed: true });
    expect(after).toEqual({ applied: false, reason: 'already-dead' });
    const died = state.events.recentEvents().filter((event) => event.type === 'entity-died');
    expect(died).toHaveLength(1);
    expect(died[0]?.payload).toEqual({ entityId: 'entity-1', killer: SOURCE });
  });

  it("counts a lethal hit, before the body is removed, as its team's ally damage (DEC-89)", () => {
    const state = setUp(TWO_LANE_MAP);

    new DamagePipeline(damageStepsWithoutLaneProgress()).apply(state, 'entity-1', 1_000_000, {
      ...SOURCE,
      attackerId: 'entity-2',
    });

    const counted: string[] = [];
    state.allyDamage.forEach((team, lane, amount) => {
      counted.push(`${team} ${lane} ${String(amount)}`);
    });
    expect(counted).toEqual([`dark lane-0 ${String(healthOf(state).max)}`]);
  });

  it('blocks a hit between teammates (friendly fire)', () => {
    const state = setUp();
    const ally = { attackerId: 'entity-1', kind: 'weapon', definitionId: 'sword' } as const;

    expect(
      new DamagePipeline(damageStepsWithoutLaneProgress()).apply(state, 'entity-1', 15, ally),
    ).toEqual({
      applied: false,
      reason: 'blocked',
    });
    expect(healthOf(state).current).toBe(healthOf(state).max);
  });

  it('applies nothing for a zero-damage hit', () => {
    const state = setUp();

    expect(
      new DamagePipeline(damageStepsWithoutLaneProgress()).apply(state, 'entity-1', 0, SOURCE),
    ).toEqual({
      applied: false,
      reason: 'zero-damage',
    });
    expect(state.events.recentEvents()).toEqual([]);
  });

  it('kills with one hit no step can change, with the same events as a lethal hit', () => {
    const state = setUp();
    const health = healthOf(state);
    new DamagePipeline(damageStepsWithoutLaneProgress()).apply(
      state,
      'entity-1',
      health.max - 64,
      SOURCE,
    );
    // 64 + 0.1 − 0.1 < 64 in floating point: a hit of `health.total` would leave a sliver alive.
    health.addShield('entity-50', 0.1);
    const blockEverything = { name: 'block-everything', adjust: () => 0 };
    const pipeline = new DamagePipeline([blockEverything]);

    const result = pipeline.kill(state, 'entity-1', SOURCE);

    expect(result).toEqual({ applied: true, amount: 64, absorbed: 0.1, killed: true });
    expect(health.current).toBe(0);
    expect(state.events.recentEvents().map((event) => event.type)).toEqual([
      'damage-applied',
      'damage-applied',
      'entity-died',
    ]);
    const died = state.events.recentEvents().filter((event) => event.type === 'entity-died');
    expect(died[0]?.payload).toEqual({ entityId: 'entity-1', killer: SOURCE });
    expect(pipeline.kill(state, 'entity-1', SOURCE)).toEqual({
      applied: false,
      reason: 'already-dead',
    });
  });

  it('kills outright on an execute: a step that only reduces the hit does not count, the shields go too, and it is a killing hit (DEC-204)', () => {
    const state = setUp();
    healthOf(state).addShield('entity-50', 10);
    const halve = {
      name: 'halve',
      adjust: ({ amount }: { readonly amount: number }) => amount / 2,
    };

    const result = new DamagePipeline([halve]).execute(state, 'entity-1', SOURCE);

    expect(result).toEqual({ applied: true, amount: 100, absorbed: 10, killed: true });
    expect(state.events.recentEvents().map(({ type, payload }) => [type, payload])).toEqual([
      ['damage-applied', { targetId: 'entity-1', amount: 100, absorbed: 10, source: SOURCE }],
      ['entity-died', { entityId: 'entity-1', killer: SOURCE }],
    ]);
  });

  it('blocks an execute that a damage step blocks fully, such as an unbreakable gate', () => {
    const state = new GameState(createDefaultGameConfig(), 1);
    const factory = new EntityFactory(createDefaultEntityRegistry(), STRUCTURE_DEFINITIONS);
    const gate = factory.create('gate', 'gate', { position: { x: 9, y: 0 }, team: 'light' });
    state.entities.add(gate);
    const before = gate.getComponent(Health).current;

    expect(
      new DamagePipeline(damageStepsWithoutLaneProgress()).execute(state, gate.id, SOURCE),
    ).toEqual({
      applied: false,
      reason: 'blocked',
    });
    expect(gate.getComponent(Health).current).toBe(before);
    expect(state.events.recentEvents()).toEqual([]);
  });

  it('executes nothing that is missing or already dead', () => {
    const state = setUp();
    const pipeline = new DamagePipeline(damageStepsWithoutLaneProgress());
    pipeline.execute(state, 'entity-1', SOURCE);

    expect(pipeline.execute(state, 'entity-1', SOURCE)).toEqual({
      applied: false,
      reason: 'already-dead',
    });
    expect(pipeline.execute(state, 'entity-404', SOURCE)).toEqual({
      applied: false,
      reason: 'no-target',
    });
  });

  it('rejects a missing target without throwing', () => {
    expect(
      new DamagePipeline(damageStepsWithoutLaneProgress()).apply(setUp(), 'entity-404', 5, SOURCE),
    ).toEqual({
      applied: false,
      reason: 'no-target',
    });
  });

  it('collapses a target in one hit that no step reduces, and names the killer (DEC-388)', () => {
    const state = setUp();
    healthOf(state).addShield('entity-50', 10);
    const halving = { name: 'halving', adjust: ({ amount }: { amount: number }) => amount / 2 };
    const pipeline = new DamagePipeline([halving]);

    const fall = pipeline.collapse(state, 'entity-1', SOURCE);
    const again = pipeline.collapse(state, 'entity-1', SOURCE);

    const max = healthOf(state).max;
    expect(fall).toEqual({ applied: true, amount: max, absorbed: 10, killed: true });
    expect(again).toEqual({ applied: false, reason: 'already-dead' });
    expect(pipeline.collapse(state, 'entity-404', SOURCE)).toEqual({
      applied: false,
      reason: 'no-target',
    });
    expect(state.events.recentEvents().map(({ type, payload }) => [type, payload])).toEqual([
      ['damage-applied', { targetId: 'entity-1', amount: max, absorbed: 10, source: SOURCE }],
      ['entity-died', { entityId: 'entity-1', killer: SOURCE }],
    ]);
  });
});
