import { describe, expect, it } from 'vitest';

import { TEST_DEBUG_CONFIG } from './diagnostics/InvariantRunner.constants';

import type { Command } from './commands/Command.types';
import { INITIAL_FACING } from './components/Transform.constants';
import { ConfigValidationError } from './config/ConfigValidationError';
import { createDefaultGameConfig } from './config/defaultGameConfig';
import { loadDefaultContent } from './content/loadDefaultContent';
import { loadWeapons } from './content/weapons/loadWeapons';
import type { Logger } from './diagnostics/Logger.types';
import { MemoryLogger } from './diagnostics/MemoryLogger';
import { NullLogger } from './diagnostics/NullLogger';
import { Simulation } from './Simulation';
import type { System } from './systems/System.types';
import type { Vec2 } from './utils/geometry.types';

const UNIT_DEFINITIONS = loadDefaultContent(createDefaultGameConfig().tickRate);

const stop = (actorId: string): Command => ({ type: 'stop', actorId });

const simulation = (
  systems: readonly System[] = [],
  logger: Logger = new NullLogger(),
): Simulation => new Simulation({ config: createDefaultGameConfig(), seed: 1, logger, systems });

describe('Simulation', () => {
  it('advances exactly one tick per step and announces it', () => {
    const sim = simulation();
    const completed: number[] = [];
    sim.on('tick-completed', ({ tick }) => completed.push(tick));
    sim.step();
    sim.step();
    expect(sim.tick).toBe(2);
    expect(completed).toEqual([1, 2]);
    expect(sim.snapshot().tick).toBe(2);
  });

  it('applies queued commands first, then runs the systems in order', () => {
    const order: string[] = [];
    const system = (name: string): System => ({ name, update: () => order.push(name) });
    const sim = simulation([system('first'), system('second')]);
    sim.on('command-rejected', ({ command }) => order.push(`command ${command.type}`));
    sim.enqueueCommand(stop('entity-1'));
    sim.step();
    expect(order).toEqual(['command stop', 'first', 'second']);
  });

  it('applies a command in the next step only, once', () => {
    const sim = simulation();
    const appliedAt: number[] = [];
    sim.on('command-rejected', () => appliedAt.push(sim.tick));
    sim.enqueueCommand(stop('entity-1'));
    expect(appliedAt).toEqual([]);
    sim.step();
    sim.step();
    expect(appliedAt).toEqual([0]);
  });

  it('defers a command enqueued by a system to the following tick', () => {
    const appliedAt: number[] = [];
    const bot: System = {
      name: 'bot',
      update: ({ state }) => {
        if (state.tick === 0) {
          sim.enqueueCommand(stop('entity-1'));
        }
      },
    };
    const sim = simulation([bot]);
    sim.on('command-rejected', () => appliedAt.push(sim.tick));
    sim.step();
    sim.step();
    expect(appliedAt).toEqual([1]);
  });

  it('logs a rejected command with the tick and structured attributes', () => {
    const logger = new MemoryLogger();
    const sim = simulation([], logger);
    sim.step();
    sim.enqueueCommand({ type: 'dev-remove-entity', entityId: 'entity-9' });
    sim.step();
    expect(logger.records).toEqual([
      {
        severityNumber: 9,
        severityText: 'INFO',
        body: 'Rejected dev-remove-entity: unknown-entity',
        scope: 'core.commands',
        eventName: 'command-rejected',
        tick: 1,
        attributes: { commandType: 'dev-remove-entity', reason: 'unknown-entity' },
      },
    ]);
  });

  it('spawns a Warrior through the default entity registry and its content', () => {
    const sim = simulation();
    sim.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'light',
      at: { x: 10, y: 20 },
      count: 1,
    });
    sim.step();

    expect(sim.snapshot().entities).toEqual([
      {
        id: 'entity-1',
        kind: 'warrior',
        family: 'legend',
        definitionId: 'warrior',
        team: 'light',
        transform: { x: 10, y: 20, radius: 0.5, facing: INITIAL_FACING },
        health: { current: 600, max: 600 },
        // Level 1 of the Legend curve: its first step is 110 XP (DEC-190).
        elevation: { height: 0 },
        progression: { level: 1, xp: 0, xpToNext: 110 },
        // The Warrior's full pool at level 1 (`baseAether`, balancing.md).
        aether: { current: 100, max: 100 },
        // The Warrior's auto-built weapon (its `defaultLoadout`).
        combat: { weaponId: 'raptor-talons' },
        area: null,
        capture: null,
        aura: null,
        gem: null,
      },
    ]);
  });

  it.each([
    ['unknown-kind', { kind: 'dragon', definitionId: 'warrior' }],
    ['unknown-definition', { kind: 'warrior', definitionId: 'no-such-legend' }],
    ['unknown-definition', { kind: 'warrior', definitionId: 'magus' }],
  ])('rejects dev-spawn with %s instead of throwing out of step()', (reason, names) => {
    const sim = simulation();
    const reasons: string[] = [];
    sim.on('command-rejected', ({ reason: rejected }) => reasons.push(rejected));
    sim.enqueueCommand({
      type: 'dev-spawn',
      ...names,
      team: 'light',
      at: { x: 0, y: 0 },
      count: 1,
    });
    sim.step();
    expect(reasons).toEqual([reason]);
    expect(sim.snapshot().entities).toEqual([]);
  });

  it('stops delivering events after unsubscribe', () => {
    const sim = simulation();
    const completed: number[] = [];
    const unsubscribe = sim.on('tick-completed', ({ tick }) => completed.push(tick));
    sim.step();
    unsubscribe();
    sim.step();
    expect(completed).toEqual([1]);
  });

  it('hashes equal runs equal and a different seed differently', () => {
    const run = (seed: number): number => {
      const sim = new Simulation({
        config: createDefaultGameConfig(),
        seed,
        logger: new NullLogger(),
        systems: [{ name: 'draw', update: ({ state }) => state.rng.nextFloat() }],
      });
      for (let step = 0; step < 30; step += 1) {
        sim.step();
      }
      return sim.hash();
    };
    expect(run(5)).toBe(run(5));
    expect(run(5)).not.toBe(run(6));
  });

  it('refuses an invalid config before anything runs', () => {
    const config = createDefaultGameConfig({ map: { numLanes: 0 } });
    expect(() => new Simulation({ config, seed: 1, logger: new NullLogger() })).toThrow(
      ConfigValidationError,
    );
  });

  it('refuses an invalid seed', () => {
    expect(
      () =>
        new Simulation({ config: createDefaultGameConfig(), seed: -1, logger: new NullLogger() }),
    ).toThrow(RangeError);
  });

  it('runs the default pipeline when no systems are given: move commands move units', () => {
    const sim = new Simulation({
      // No countdown: the countdown holds all movement (match/phases/CountdownPhase.test.ts).
      config: createDefaultGameConfig({ match: { countdownSeconds: 0 } }),
      seed: 1,
      logger: new NullLogger(),
      debug: TEST_DEBUG_CONFIG,
    });
    sim.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'dark',
      at: { x: 0, y: 0 },
      count: 1,
    });
    sim.step();
    sim.enqueueCommand({ type: 'move', actorId: 'entity-1', direction: { x: 1, y: 0 } });
    sim.step();
    sim.step();

    expect(sim.snapshot().entities[0]?.transform?.x).toBeGreaterThan(0);
  });

  it('faces units by moving and attacking, the same for the same seed and commands (DEC-192)', () => {
    const run = (): { readonly hash: number; readonly facings: readonly (Vec2 | undefined)[] } => {
      const sim = new Simulation({
        // No countdown: the countdown holds all movement (match/phases/CountdownPhase.test.ts).
        config: createDefaultGameConfig({ match: { countdownSeconds: 0 } }),
        seed: 3,
        logger: new NullLogger(),
        debug: TEST_DEBUG_CONFIG,
      });
      const spawn = (kind: string, definitionId: string, x: number, team: 'light' | 'dark') => {
        sim.enqueueCommand({
          type: 'dev-spawn',
          kind,
          definitionId,
          team,
          at: { x, y: 0 },
          count: 1,
        });
      };
      spawn('warrior', 'warrior', 0, 'light');
      spawn('warrior', 'warrior', 20, 'light');
      spawn('light-mob', 'training-dummy', 19, 'dark');
      sim.step();
      sim.enqueueCommand({ type: 'move', actorId: 'entity-1', direction: { x: 3, y: 4 } });
      sim.enqueueCommand({ type: 'attack-target', actorId: 'entity-2', targetId: 'entity-3' });
      for (let step = 0; step < 5; step += 1) sim.step();
      sim.enqueueCommand(stop('entity-1'));
      for (let step = 0; step < 30; step += 1) sim.step();
      return {
        hash: sim.hash(),
        facings: sim.snapshot().entities.map((entity) => entity.transform?.facing),
      };
    };

    const first = run();

    // The mover keeps the way it walked once stopped; the attacker faces its target, west.
    const [mover, attacker] = first.facings;
    expect(mover?.x).toBeCloseTo(0.6);
    expect(mover?.y).toBeCloseTo(0.8);
    expect(attacker).toEqual({ x: -1, y: 0 });
    expect(run()).toEqual(first);
  });

  it('lists no upcoming timeline marks when custom systems run, since no director fires them', () => {
    const withDirector = new Simulation({
      config: createDefaultGameConfig(),
      seed: 1,
      logger: new NullLogger(),
    });

    expect(simulation().snapshot().match.upcoming).toEqual([]);
    expect(withDirector.snapshot().match.upcoming).not.toEqual([]);
  });

  it('builds entities from the content it is given', () => {
    const tough = { ...UNIT_DEFINITIONS.get('warrior'), baseHealth: 5000 };
    const sim = new Simulation({
      config: createDefaultGameConfig(),
      seed: 1,
      logger: new NullLogger(),
      content: { has: (id) => id === 'warrior', get: () => tough },
    });
    sim.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'light',
      at: { x: 0, y: 0 },
      count: 1,
    });
    sim.step();

    expect(sim.snapshot().entities[0]?.health).toEqual({ current: 5000, max: 5000 });
  });

  it('equips a Legend with its weapon from the weapons it is given', () => {
    const weapons = loadWeapons(createDefaultGameConfig().tickRate, [
      {
        id: 'test-talons',
        displayName: 'Test talons',
        weaponClass: 'glove',
        attacks: [{ strategy: 'melee', damage: 50, reach: 1.5, interval: 0.5 }],
        allowedClasses: 'any',
        uniqueTo: null,
      },
    ]);
    const armed = {
      ...UNIT_DEFINITIONS.get('warrior'),
      defaultLoadout: { primaryWeaponId: 'test-talons' },
    };
    const sim = new Simulation({
      config: createDefaultGameConfig(),
      seed: 1,
      logger: new NullLogger(),
      content: { has: (id) => id === 'warrior', get: () => armed },
      weapons,
    });
    sim.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'light',
      at: { x: 0, y: 0 },
      count: 1,
    });

    expect(() => {
      sim.step();
    }).not.toThrow();
    expect(sim.snapshot().entities).toHaveLength(1);
  });
});
