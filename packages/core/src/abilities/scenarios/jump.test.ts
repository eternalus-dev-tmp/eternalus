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

describe('a Legend in the air (DEC-420 (4): attacks yes, abilities no)', () => {
  it('refuses a cast in the air as cannot-cast, spends nothing, and casts again once landed', () => {
    const { sim, ids, cast, run, log, entity } = abilityMatch(SPAWNS);
    const id = ids[0] ?? '';
    sim.enqueueCommand({ type: 'jump', actorId: id, isHeld: true });
    run(2);
    expect(entity(id)?.elevation?.height).toBeGreaterThan(0);

    cast(id, 'ability-1', { x: 60, y: 50 });
    run(1);
    expect(castLines(log)).toEqual([`3 rejected ${id} cannot-cast`]);
    expect(entity(id)?.aether?.current).toBe(entity(id)?.aether?.max);

    sim.enqueueCommand({ type: 'jump', actorId: id, isHeld: false });
    run(30); // the last jump lands: 0.6 s is 18 ticks
    expect(entity(id)?.elevation?.height).toBe(0);
    log.length = 0;
    cast(id, 'ability-1', { x: 60, y: 50 }); // a cooldown started by the refused cast would still run
    run(1);

    expect(castLines(log)).toEqual([`34 cast ${id} blade-runner`]);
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
