import { describe, expect, it } from 'vitest';

import { TEST_DEBUG_CONFIG } from '../../diagnostics/InvariantRunner.constants';
import type { Vec2 } from '../../utils/geometry.types';
import { abilityMatch } from '../__fixtures__/abilityMatch';

/**
 * Veil (balancing.md:182, DEC-266, DEC-327): for 5 s (150 ticks) the Vanguard is `invisible`:
 * enemies cannot pick it as a target, and one that holds it neither hits nor chases it (a unit
 * no controller drives keeps it and fights on after Veil); an area still hits it, and a hit
 * dealt or taken ends it. The light Vanguard stands at (50, 50) with Veil on key 2; a dark
 * Vanguard stands 1.2 m north, in reach both ways. Every invariant runs each tick and
 * throws.
 */
const SELF = { x: 50, y: 50 };
const SOUTH = { x: 50, y: 30 };

const match = () => {
  const scenario = abilityMatch(
    [
      { kind: 'warrior', team: 'light', at: SELF },
      { kind: 'warrior', team: 'dark', at: { x: 50, y: 51.2 } },
    ],
    { debug: TEST_DEBUG_CONFIG },
  );
  const [vanguard = '', enemy = ''] = scenario.ids;
  /** Queues `actorId`'s attack on `targetId`, applied in the next step. */
  const attack = (actorId: string, targetId: string): void => {
    scenario.sim.enqueueCommand({ type: 'attack-target', actorId, targetId });
  };
  /**
   * Queues `actorId`'s held aimed attack towards `point` (DEC-319 (5)), applied in the next step.
   */
  const aimAt = (actorId: string, point: Vec2): void => {
    scenario.sim.enqueueCommand({ type: 'attack-aim', actorId, aim: point });
  };
  /** Queues Veil, cast in the next step. */
  const veil = (): void => {
    scenario.cast(vanguard, 'ability-2', SELF);
  };
  /** The log lines about the `invisible` status. */
  const veilLog = () => scenario.log.filter((line) => line.includes('invisible'));
  const taken: { readonly targetId: string; readonly amount: number; readonly isTick: boolean }[] =
    [];
  scenario.sim.on('damage-applied', ({ targetId, amount, source }) => {
    taken.push({ targetId, amount, isTick: source.kind === 'status' });
  });
  /**
   * What `targetId` took from the `from`-th damage on: the hits (weapon or ability) and the sum of
   * the status ticks. The dark Vanguard's start weapon bleeds the body it hits (raptor talons), and
   * a bleed keeps ticking under Veil: a tick is not a hit (`StatusEffectSystem`).
   */
  const takenSince = (targetId: string, from: number) => {
    const own = taken.slice(from).filter((damage) => damage.targetId === targetId);
    return {
      hits: own.filter(({ isTick }) => !isTick).length,
      ticks: own.filter(({ isTick }) => isTick).reduce((sum, { amount }) => sum + amount, 0),
    };
  };
  /** How many damage events the match has had so far, for `takenSince`. */
  const damageCount = (): number => taken.length;
  return {
    ...scenario,
    vanguard,
    enemy,
    attack,
    aimAt,
    veil,
    veilLog,
    takenSince,
    damageCount,
  };
};

describe('Veil (scenario)', () => {
  it('veils the Vanguard for 5 s for 40 aether', () => {
    const { vanguard, veil, run, entity, veilLog } = match();
    const before = entity(vanguard)?.aether?.current ?? Number.NaN;

    veil();
    run(160);

    expect(veilLog()).toEqual([`1 invisible on ${vanguard}`, `151 invisible off ${vanguard}`]);
    expect(entity(vanguard)?.aether?.current).toBeLessThan(before);
  });

  it('an enemy stops hitting the Veiled Vanguard, and a new attack on it is refused', () => {
    const { vanguard, enemy, attack, veil, run, lost, log, takenSince, damageCount } = match();
    attack(enemy, vanguard);
    run(30);
    const hurt = lost(vanguard);
    const from = damageCount();
    expect(hurt).toBeGreaterThan(0);

    veil();
    run(1);
    attack(enemy, vanguard);
    run(60);

    // No new hit: only the bleed of the enemy's earlier hits ticks on.
    const since = takenSince(vanguard, from);
    expect(since.hits).toBe(0);
    expect(lost(vanguard)).toBe(hurt + since.ticks);
    expect(log).toContain(`32 rejected ${enemy} invalid-target`);
    expect(log.some((line) => line.includes('invisible off'))).toBe(false);
  });

  it('an enemy that held its attack hits the Vanguard again once the Vanguard’s hit ends Veil', () => {
    const { vanguard, enemy, attack, veil, run, lost, entity, takenSince, damageCount } = match();
    attack(enemy, vanguard);
    run(30);

    veil();
    run(1);
    const hurt = lost(vanguard);
    const from = damageCount();
    run(30);
    expect(entity(vanguard)?.isHidden).toBe(true);
    // No new hit: only the bleed of the enemy's earlier hits ticks on.
    const since = takenSince(vanguard, from);
    expect(since.hits).toBe(0);
    expect(lost(vanguard)).toBe(hurt + since.ticks);

    attack(vanguard, enemy);
    let ticks = 0;
    while (lost(enemy) === 0 && ticks < 60) {
      run(1);
      ticks += 1;
    }
    run(60);

    expect(lost(enemy)).toBeGreaterThan(0);
    expect(lost(vanguard)).toBeGreaterThan(hurt);
    expect(takenSince(vanguard, from).hits).toBeGreaterThan(0); // a hit, not only the bleed
  });

  it('the Vanguard’s first hit unhides it at once and ends Veil in the next tick', () => {
    const { vanguard, enemy, attack, veil, run, lost, entity, veilLog } = match();
    veil();
    run(1);
    expect(entity(vanguard)?.isHidden).toBe(true);

    attack(vanguard, enemy);
    let ticks = 0;
    while (lost(enemy) === 0 && ticks < 60) {
      run(1);
      ticks += 1;
    }
    const isHiddenAtHit = entity(vanguard)?.isHidden;
    run(1);

    expect(lost(enemy)).toBeGreaterThan(0);
    expect(isHiddenAtHit).toBeUndefined();
    expect(veilLog()).toEqual([
      `1 invisible on ${vanguard}`,
      `${String(ticks + 2)} invisible off ${vanguard}`,
    ]);
  });

  it('an enemy area ability still hits the Veiled Vanguard and ends Veil', () => {
    const { vanguard, enemy, veil, cast, run, lost, veilLog } = match();
    veil();
    run(1);

    cast(enemy, 'ability-1', SOUTH); // Blade Runner through the Vanguard
    run(15);

    expect(lost(vanguard)).toBeGreaterThan(0);
    expect(veilLog()).toHaveLength(2);
    expect(veilLog()[1]).toContain(`invisible off ${vanguard}`);
  });

  it('an enemy sweep aimed at the Veiled Vanguard hits it and ends Veil; one aimed away leaves it hidden (DEC-327)', () => {
    const hit = match();
    hit.veil();
    hit.run(1);
    hit.aimAt(hit.enemy, SELF);
    hit.run(30);

    expect(hit.lost(hit.vanguard)).toBeGreaterThan(0);
    expect(hit.veilLog()).toHaveLength(2);
    expect(hit.veilLog()[1]).toContain(`invisible off ${hit.vanguard}`);

    const miss = match();
    miss.veil();
    miss.run(1);
    miss.aimAt(miss.enemy, { x: 50, y: 60 });
    miss.run(30);

    expect(miss.lost(miss.vanguard)).toBe(0);
    expect(miss.veilLog()).toEqual([`1 invisible on ${miss.vanguard}`]);
    expect(miss.entity(miss.vanguard)?.isHidden).toBe(true);
  });

  it('gives the same hash for the same seed and commands (determinism)', () => {
    const hashOf = (): number => {
      const { vanguard, enemy, attack, veil, run, sim } = match();
      attack(enemy, vanguard);
      run(10);
      veil();
      run(20);
      attack(vanguard, enemy);
      run(60);
      return sim.hash();
    };

    expect(hashOf()).toBe(hashOf());
  });
});
