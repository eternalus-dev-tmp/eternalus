import { describe, expect, it } from 'vitest';

import { DamagePipeline } from '../../combat/DamagePipeline';
import { Health } from '../../components/Health';
import { StatusEffects } from '../../components/StatusEffects';
import { Transform } from '../../components/Transform';
import { loadStatusEffects } from '../../content/status-effects/loadStatusEffects';
import { Entity } from '../../entities/Entity';
import type { GameEventMap } from '../../state/GameEvents.types';
import { casterState } from '../__fixtures__/casterState';
import { castSteps } from '../__fixtures__/castSteps';
import { DamageEffect } from './DamageEffect';

const AREA = { kind: 'circle', radius: 4 } as const;
const HIT = { kind: 'damage', amount: 100, damageType: 'physical', shape: AREA } as const;

/** A breakable obstacle: health and a body, no team (a map object). */
class Crate extends Entity {
  public readonly kind = 'crate';
  public readonly family = 'obstacle';

  protected installComponents(): void {
    this.addComponent(new Transform({ x: 0, y: 3 }, 0.5));
    this.addComponent(new Health(1000));
  }
}

const setUp = () => {
  const { state, factory, caster } = casterState();
  const at = (x: number, team: 'light' | 'dark') => {
    const dummy = factory.create('light-mob', 'training-dummy', { position: { x, y: 0 }, team });
    state.entities.add(dummy);
    return dummy;
  };
  const hits: GameEventMap['damage-applied'][] = [];
  state.events.on('damage-applied', (hit) => hits.push(hit));
  return { state, factory, caster, at, hits };
};

describe('DamageEffect', () => {
  it('has the kind it is registered under', () => {
    expect(new DamageEffect().kind).toBe('damage');
  });

  it('hits only the enemies whose health meets its condition, read as the step runs (DEC-204)', () => {
    const { state, caster, at, hits } = setUp();
    const low = at(2, 'dark');
    low.getComponent(Health).applyDamage(75); // 25 of 100 left
    at(-2, 'dark');

    castSteps(state, caster.id, [{ ...HIT, amount: 10, health: { below: 0.3 } }]);

    expect(hits.map(({ targetId }) => targetId)).toEqual([low.id]);
  });

  it('needs each health bound, when set, to be a fraction from 0 to 1', () => {
    expect(new DamageEffect().validate({ ...HIT, health: { below: 0.3, atOrAbove: 0 } })).toEqual(
      [],
    );
    expect(
      new DamageEffect().validate({ ...HIT, health: { below: 1.2, atOrAbove: -0.1 } }),
    ).toEqual([
      'health below must be a fraction from 0 to 1',
      'health atOrAbove must be a fraction from 0 to 1',
    ]);
  });

  it('damages every enemy in its shape through the pipeline, never allies or the caster', () => {
    const { state, caster, at, hits } = setUp();
    const enemy = at(2, 'dark');
    const ally = at(-2, 'light');
    const far = at(9, 'dark');

    castSteps(state, caster.id, [HIT]);

    expect(hits).toEqual([
      {
        targetId: enemy.id,
        amount: 100,
        absorbed: 0,
        source: { attackerId: caster.id, kind: 'ability', definitionId: 'test-cast' },
      },
    ]);
    expect([ally, far, caster].map((e) => e.getComponent(Health).current)).toEqual(
      [ally, far, caster].map((e) => e.getComponent(Health).max),
    );
  });

  it('picks enemies itself: with no friendly-fire step in the pipeline, allies are still spared', () => {
    const { state, caster, at, hits } = setUp();
    const enemy = at(2, 'dark');
    at(-2, 'light');

    castSteps(state, caster.id, [HIT], { damage: new DamagePipeline([]) });

    expect(hits.map(({ targetId }) => targetId)).toEqual([enemy.id]);
  });

  it('grows the amount by the ability’s per-level scaling: +4% per level above 1', () => {
    const { state, caster, at, hits } = setUp();
    at(2, 'dark');

    castSteps(state, caster.id, [{ ...HIT, amount: 50 }], {
      level: 6,
      scaling: { amount: { perLevel: 0.04 } },
    });

    expect(hits[0]?.amount).toBeCloseTo(60);
  });

  it('multiplies the hit by structureMultiplier against structures and obstacles, not units', () => {
    const { state, factory, caster, at, hits } = setUp();
    const unit = at(2, 'dark');
    const tower = factory.create('spawner-tower', 'spawner-tower', {
      position: { x: -3, y: 0 },
      team: 'dark',
    });
    state.entities.add(tower);
    const crate = new Crate('crate-1', 'crate');
    crate.spawn({});
    state.entities.add(crate);

    castSteps(state, caster.id, [{ ...HIT, amount: 40, structureMultiplier: 2 }]);

    const amountOn = (id: string) => hits.find((hit) => hit.targetId === id)?.amount;
    expect([unit.id, tower.id, crate.id].map(amountOn)).toEqual([40, 80, 80]);
  });

  it('hits a structure for the plain amount when the step has no structureMultiplier', () => {
    const { state, factory, caster, hits } = setUp();
    const tower = factory.create('spawner-tower', 'spawner-tower', {
      position: { x: -3, y: 0 },
      team: 'dark',
    });
    state.entities.add(tower);

    castSteps(state, caster.id, [{ ...HIT, amount: 40 }]);

    expect(hits.map(({ targetId, amount }) => [targetId, amount])).toEqual([[tower.id, 40]]);
  });

  it('checks its own fields: a positive amount, a structure multiplier of 0 or more', () => {
    const damage = new DamageEffect();

    expect(damage.validate(HIT)).toEqual([]);
    expect(damage.validate({ ...HIT, structureMultiplier: 0 })).toEqual([]);
    expect(damage.validate({ ...HIT, amount: 0, structureMultiplier: -1 })).toEqual([
      'damage amount must be positive',
      'structureMultiplier must not be negative',
    ]);
  });

  it('shows its area on the aim overlay', () => {
    expect(new DamageEffect().describe(HIT)).toEqual([{ kind: 'damage', shape: AREA }]);
  });

  it('multiplies the amount by the caster’s abilityPotency (Erudition, +10%), after level scaling', () => {
    const { state, caster, at, hits } = setUp();
    at(2, 'dark');
    caster.getComponent(StatusEffects).apply(loadStatusEffects(30, 2).get('erudition'), null, 0);

    castSteps(state, caster.id, [{ ...HIT, amount: 50 }], {
      level: 6,
      scaling: { amount: { perLevel: 0.04 } },
    });

    expect(hits[0]?.amount).toBeCloseTo(60 * 1.1);
  });

  it('leaves the amount alone for a caster with no potency status', () => {
    const { state, caster, at, hits } = setUp();
    at(2, 'dark');

    castSteps(state, caster.id, [HIT]);

    expect(hits[0]?.amount).toBe(100);
  });
});
