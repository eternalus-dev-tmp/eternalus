import { describe, expect, it } from 'vitest';

import { abilityMatch } from '../__fixtures__/abilityMatch';

/** What the cast path said, without the statuses. */
const castLines = (log: readonly string[]) =>
  log.filter((line) => line.includes(' cast ') || line.includes(' rejected '));

/** A light Warrior, with a dark Warrior in reach of its basic attack. */
const SPAWNS = [
  { kind: 'warrior', team: 'light', at: { x: 50, y: 50 } },
  { kind: 'warrior', team: 'dark', at: { x: 51.5, y: 50 } },
] as const;

/** A Legend that jumps at (50, 50) with the key held for its first two ticks, then let go. */
const jumpAlone = (kind: 'warrior' | 'sentinel') => {
  const scenario = abilityMatch([{ kind, team: 'light', at: { x: 50, y: 50 } }]);
  const id = scenario.ids[0] ?? '';
  scenario.sim.enqueueCommand({ type: 'jump', actorId: id, isHeld: true });
  scenario.run(2);
  scenario.sim.enqueueCommand({ type: 'jump', actorId: id, isHeld: false });
  return { ...scenario, id };
};

describe('a Legend in the air (DEC-420 (4): attacks, dashes and gadgets yes, other abilities no)', () => {
  it('refuses a cast in the air as cannot-cast, spends nothing, and casts again once landed', () => {
    const { id, cast, run, log, entity } = jumpAlone('sentinel');
    expect(entity(id)?.elevation?.height).toBeGreaterThan(0);

    cast(id, 'ability-1', { x: 60, y: 50 }); // Slam: no dash
    run(1);
    expect(castLines(log)).toEqual([`3 rejected ${id} cannot-cast`]);
    expect(entity(id)?.aether?.current).toBe(entity(id)?.aether?.max);

    run(30); // the jump lands: 0.6 s is 18 ticks
    expect(entity(id)?.elevation?.height).toBe(0);
    log.length = 0;
    cast(id, 'ability-1', { x: 60, y: 50 }); // a cooldown started by the refused cast would still run
    run(1);

    expect(castLines(log)).toEqual([`34 cast ${id} slam`]);
  });

  it('dashes in the air and stays in the air: Blade Runner goes its 8 m (DEC-466)', () => {
    const { id, cast, run, log, entity, at } = jumpAlone('warrior');

    cast(id, 'ability-1', { x: 60, y: 50 });
    run(9); // the cast, then the 0.3 s dash: 9 ticks
    const end = at(id);

    expect(castLines(log)).toEqual([`3 cast ${id} blade-runner`]);
    expect(end.x).toBeCloseTo(58, 5);
    expect(end.y).toBeCloseTo(50, 5);
    expect(entity(id)?.elevation?.height).toBeGreaterThan(0); // 11 of the jump's 18 ticks
  });

  it('gives the same hash for the same jump and dash, and the dash changes it', () => {
    const play = (isDashing: boolean) => {
      const { sim, id, cast, run } = jumpAlone('warrior');
      if (isDashing) cast(id, 'ability-1', { x: 60, y: 50 });
      run(30);
      return sim.hash();
    };

    expect(play(true)).toBe(play(true));
    expect(play(true)).not.toBe(play(false));
  });

  it('still lands a basic attack in the air', () => {
    const { sim, ids, run, entity, lost } = abilityMatch(SPAWNS);
    const [light, dark] = ids;
    sim.enqueueCommand({ type: 'jump', actorId: light ?? '', isHeld: true });
    run(2);
    expect(entity(light)?.elevation?.height).toBeGreaterThan(0);

    sim.enqueueCommand({ type: 'attack-target', actorId: light ?? '', targetId: dark ?? '' });
    run(10);

    expect(lost(dark)).toBeGreaterThan(0);
  });
});
