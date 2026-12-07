import { describe, expect, it } from 'vitest';

import { Combat } from '../components/Combat';
import { Health } from '../components/Health';
import { StatusEffects } from '../components/StatusEffects';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { LANE_MINION_AGGRO } from '../content/ai/aggro/laneMinion';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { engagingOn, setUp } from './__fixtures__/minionControllerSetup';
import { MINION_STATES } from './MinionController.constants';
import { LeashBehaviour } from './LeashBehaviour';

const { tickRate } = createDefaultGameConfig();
/** The lane minion's grace and cooldown in ticks: content gives seconds (AI56-F10). */
const GRACE = LANE_MINION_AGGRO.leashGraceSeconds * tickRate;
const COOLDOWN = LANE_MINION_AGGRO.aggroCooldownSeconds * tickRate;

// Driven through MinionController's rules; GuardController.test.ts covers the guard's.
describe('LeashBehaviour', () => {
  it('marching: does nothing with no enemy in range, or in its cooldown with only the enemy that escaped there', () => {
    const { add, decide } = setUp();
    const self = add('light', 50);
    add('dark', 50 + LANE_MINION_AGGRO.acquisitionRadius + 1);

    expect(decide(self).commands).toEqual([]);
    expect(decide(self).memory).toMatchObject({ fsm: 'marching' });

    const escaped = add('dark', 52, 20, 'warrior', 'warrior');
    expect(
      decide(self, { fsm: 'marching', cooldownUntilTick: 5, escapedId: escaped }).commands,
    ).toEqual([]);
  });

  it('marching in its cooldown: leaves alone only the enemy that escaped, a minion too (DEC-144 F)', () => {
    const { add, decide } = setUp();
    const self = add('light', 50);
    const legend = add('dark', 52, 20, 'warrior', 'warrior');
    const escaped = add('dark', 53);
    const cooling = { fsm: 'marching', cooldownUntilTick: 5 };

    expect(decide(self, { ...cooling, escapedId: escaped }).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: legend },
    ]);
    expect(decide(self, { ...cooling, escapedId: legend }).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: escaped },
    ]);
  });

  it('marching after its cooldown: fights the enemy that escaped again (DEC-144 F)', () => {
    const { add, decide, advance } = setUp();
    const self = add('light', 50);
    const escaped = add('dark', 52, 20, 'warrior', 'warrior');
    const cooling = { fsm: 'marching', cooldownUntilTick: 5, escapedId: escaped };

    advance(4);
    expect(decide(self, cooling).commands).toEqual([]);
    advance(1);
    expect(decide(self, cooling).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: escaped },
    ]);
  });

  it('marching in its cooldown: still fights a minion in range, so it never walks past one (MS-36)', () => {
    const { add, decide } = setUp();
    const self = add('light', 50);
    const escaped = add('dark', 51, 20, 'warrior', 'warrior');
    const minion = add('dark', 53);

    expect(
      decide(self, { fsm: 'marching', cooldownUntilTick: 5, escapedId: escaped }).commands,
    ).toEqual([{ type: 'attack-target', actorId: self, targetId: minion }]);
  });

  it('marching in its cooldown: turns on the escaped Legend when it attacks, cornered at its slot (MS-36)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const attacker = add('dark', 53, 20, 'warrior', 'warrior');
    state.entities.setAttackTarget(attacker, self);

    const decision = decide(self, {
      fsm: 'marching',
      cooldownUntilTick: 5,
      escapedId: attacker,
      leashX: 50,
      leashY: 20,
    });

    expect(decision.commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: attacker },
    ]);
    expect(decision.memory).toMatchObject({ fsm: 'engaging', targetId: attacker, leashX: 50 });
  });

  it('ranks by the priority list before distance: an enemy hitting an allied Legend goes first', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    add('dark', 51);
    const legend = add('light', 58, 20, 'warrior', 'warrior');
    const attacker = add('dark', 54);
    state.entities.setAttackTarget(attacker, legend);

    expect(decide(self).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: attacker },
    ]);
  });

  it('engaging on a unit: finishes its fight, and takes no better-ranked enemy (DEC-326 (2))', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const target = add('dark', 54);
    const closer = add('dark', 51);

    expect(decide(self, engagingOn(target)).commands).toEqual([]);

    const legend = add('light', 49, 20, 'warrior', 'warrior');
    state.entities.setAttackTarget(closer, legend);
    const decision = decide(self, engagingOn(target));
    expect(decision.commands).toEqual([]);
    expect(decision.memory).toMatchObject({ fsm: 'engaging', targetId: target });
  });

  it('engaging: fights a target inside the leash with no time limit, a Legend too (MS-36)', () => {
    for (const [kind, definitionId] of [
      ['light-mob', 'light-minion'],
      ['warrior', 'warrior'],
    ] as const) {
      const { add, decide, advance } = setUp();
      const self = add('light', 50);
      const target = add('dark', 53, 20, kind, definitionId);
      advance(200);

      expect(decide(self, engagingOn(target))).toMatchObject({
        commands: [],
        memory: { fsm: 'engaging', targetId: target, breakAtTick: 0 },
      });
    }
  });

  it('engaging: chases a target that leaves the leash for the grace, then breaks (DEC-144 E: distance, then time)', () => {
    const { add, decide, advance, moveTo } = setUp();
    const self = add('light', 50);
    // 10 from where it was taken: outside the 8.625 leash, and out of reach.
    const target = add('dark', 60);
    advance(5);

    const left = decide(self, engagingOn(target));
    expect(left).toMatchObject({
      commands: [],
      memory: {
        fsm: 'engaging',
        targetId: target,
        breakAtTick: 5 + GRACE,
      },
    });
    expect(decide(self, left.memory).commands).toEqual([]);

    moveTo(target, 52);
    expect(decide(self, left.memory)).toMatchObject({
      commands: [],
      memory: { fsm: 'engaging', targetId: target, breakAtTick: 0 },
    });

    moveTo(target, 60);
    advance(GRACE);
    expect(decide(self, left.memory)).toMatchObject({
      commands: [{ type: 'stop', actorId: self }],
      memory: {
        fsm: 'marching',
        targetId: null,
        breakAtTick: 0,
        cooldownUntilTick: 95 + COOLDOWN,
        escapedId: target,
      },
    });
  });

  it('engaging: in the grace, takes another enemy in reach at once', () => {
    const { add, decide } = setUp();
    const self = add('light', 50);
    const escaped = add('dark', 60);
    const next = add('dark', 53);

    expect(decide(self, engagingOn(escaped, { breakAtTick: 50 }))).toMatchObject({
      commands: [{ type: 'attack-target', actorId: self, targetId: next }],
      memory: { fsm: 'engaging', targetId: next, breakAtTick: 0, leashX: 50 },
    });
  });

  it('engaging: keeps its anchor and its grace on the Legend that escaped its leash, even when it attacks the mob (DEC-160)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    // In reach of where the mob stands, but 12 from where it took the Legend.
    const legend = add('dark', 52, 20, 'warrior', 'warrior');
    const grace = engagingOn(legend, { leashX: 40, breakAtTick: 50 });

    expect(decide(self, grace)).toMatchObject({ commands: [], memory: grace });

    state.entities.setAttackTarget(legend, self);
    // Only a switch to another target moves the anchor, so the grace runs on.
    expect(decide(self, grace)).toMatchObject({ commands: [], memory: grace });
  });

  it('engaging: a Legend that backs away while it keeps hitting the mob cannot pull its leash: the anchor stays, and the leash breaks after the grace (DEC-160)', () => {
    const { state, add, decide, advance, moveTo } = setUp();
    const self = add('light', 50);
    const legend = add('dark', 52, 20, 'warrior', 'warrior');
    state.entities.setAttackTarget(legend, self);

    const taken = decide(self);
    expect(taken.memory).toMatchObject({ fsm: 'engaging', targetId: legend, leashX: 50 });

    // It backs away, hitting all the while; the mob chases it.
    moveTo(legend, 56);
    moveTo(self, 53);
    const inside = decide(self, taken.memory);
    expect(inside).toMatchObject({ commands: [], memory: taken.memory });

    moveTo(legend, 60); // 10 from the anchor: outside the 8.625 leash, 4 from the mob
    moveTo(self, 56);
    advance(5);
    const outside = decide(self, inside.memory);
    expect(outside).toMatchObject({
      commands: [],
      memory: { fsm: 'engaging', targetId: legend, leashX: 50, breakAtTick: 5 + GRACE },
    });

    moveTo(legend, 64);
    moveTo(self, 60);
    advance(GRACE);
    expect(decide(self, outside.memory)).toMatchObject({
      commands: [{ type: 'stop', actorId: self }],
      memory: { fsm: 'marching', targetId: null, escapedId: legend },
    });
  });

  it('takes an enemy anywhere inside its leash, and none beyond it (DEC-323 (2))', () => {
    const { add, decide } = setUp();
    const self = add('light', 50);
    add('dark', 50 + LANE_MINION_AGGRO.leashRadius + 0.1);

    expect(decide(self).commands).toEqual([]);
    const near = add('dark', 50 + LANE_MINION_AGGRO.leashRadius - 0.1);
    expect(decide(self).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: near },
    ]);
  });

  it('answers a call for help: takes an enemy beyond its reach that attacks a horde-mate', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const mate = add('light', 56);
    const outsider = add('light', 58);
    // 7 away: past the `short-reach` 5.4 m reach, inside the 8.625 call for help.
    const enemy = add('dark', 57);
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [self, mate],
      progress: 40,
    });

    state.entities.setAttackTarget(enemy, outsider);
    expect(decide(self, {}, 'short-reach').commands).toEqual([]);

    state.entities.setAttackTarget(enemy, mate);
    expect(decide(self, {}, 'short-reach').commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: enemy },
    ]);
  });

  it('answers a call for help from the Legend it left alone in the cooldown (DEC-144 D), but keeps the anchor on the one it chases (DEC-160)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const mate = add('light', 53);
    // In reach of where the mob stands, but 12 from where it took the Legend.
    const legend = add('dark', 52, 20, 'warrior', 'warrior');
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [self, mate],
      progress: 40,
    });
    state.entities.setAttackTarget(legend, mate);

    const grace = engagingOn(legend, { leashX: 40, breakAtTick: 50 });
    expect(decide(self, grace)).toMatchObject({ commands: [], memory: grace });
    expect(
      decide(self, {
        fsm: 'marching',
        cooldownUntilTick: 5,
        escapedId: legend,
        leashX: 50,
        leashY: 20,
      }).commands,
    ).toEqual([{ type: 'attack-target', actorId: self, targetId: legend }]);
  });

  it('marching in its cooldown: does not take back an escaped Legend that keeps hitting it from outside the old leash (DEC-160)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    // 13 m from the old anchor (40, 20), past the 8.625 m leash, but in reach of where the mob stands.
    const kiter = add('dark', 53, 20, 'warrior', 'warrior');
    state.entities.setAttackTarget(kiter, self);

    const decision = decide(self, {
      fsm: 'marching',
      cooldownUntilTick: 5,
      escapedId: kiter,
      leashX: 40,
      leashY: 20,
    });

    expect(decision.commands).toEqual([]);
    expect(decision.memory).toMatchObject({ fsm: 'marching', targetId: null });
  });

  it('marching in its cooldown: takes back an escaped Legend that attacks it from inside the old leash (DEC-160)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const returned = add('dark', 53, 20, 'warrior', 'warrior');
    state.entities.setAttackTarget(returned, self);

    const decision = decide(self, {
      fsm: 'marching',
      cooldownUntilTick: 5,
      escapedId: returned,
      leashX: 46,
      leashY: 20,
    });

    expect(decision.commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: returned },
    ]);
  });

  it('engaging: takes the next enemy in range at once when its target dies (MS-36)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const target = add('dark', 52);
    const next = add('dark', 54);
    state.entities.get(target)?.getComponent(Health).applyDamage(1e6);

    const decision = decide(self, engagingOn(target));

    expect(decision.commands).toEqual([{ type: 'attack-target', actorId: self, targetId: next }]);
    expect(decision.memory).toMatchObject({ fsm: 'engaging', targetId: next, leashX: 50 });
  });

  it('engaging: rests with no cooldown when its last enemy in range dies, so it fights the next at once (MS-36)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const target = add('dark', 52);
    state.entities.get(target)?.getComponent(Health).applyDamage(1e6);

    const rested = decide(self, engagingOn(target));

    expect(rested).toMatchObject({
      commands: [{ type: 'stop', actorId: self }],
      memory: { fsm: 'marching', targetId: null, cooldownUntilTick: 0 },
    });
    // Chasing in the grace, it stops there too.
    expect(decide(self, engagingOn(target, { breakAtTick: 50 }))).toMatchObject({
      commands: [{ type: 'stop', actorId: self }],
      memory: { fsm: 'marching', targetId: null, breakAtTick: 0 },
    });
    const arrival = add('dark', 53);
    expect(decide(self, rested.memory).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: arrival },
    ]);
  });

  it('engaging: rests with no cooldown when its target turns untargetable (Veil, DEC-266)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const target = add('dark', 52);
    const veil = loadStatusEffects(tickRate, 2).get('invisible');
    state.entities.get(target)?.getComponent(StatusEffects).apply(veil, null, state.tick);

    expect(decide(self, engagingOn(target))).toMatchObject({
      commands: [{ type: 'stop', actorId: self }],
      memory: { fsm: 'marching', targetId: null, cooldownUntilTick: 0 },
    });
  });

  it('engaging: when its target dies far from where it took it, takes the next enemy in reach here', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const target = add('dark', 52);
    const next = add('dark', 54);
    state.entities.get(target)?.getComponent(Health).applyDamage(1e6);

    expect(decide(self, engagingOn(target, { leashX: 30 }))).toMatchObject({
      commands: [{ type: 'attack-target', actorId: self, targetId: next }],
      memory: { fsm: 'engaging', targetId: next, leashX: 50 },
    });
  });

  it('fights back against a neutral camp mob that attacks it, and leaves alone one that does not (DEC-166)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const camp = add('neutral', 52, 20, 'light-mob', 'light-camp-mob');
    const ally = add('light', 53);

    expect(decide(self).commands).toEqual([]);

    state.entities.setAttackTarget(camp, ally);
    expect(decide(self).commands).toEqual([]);

    state.entities.setAttackTarget(camp, self);
    expect(decide(self)).toMatchObject({
      commands: [{ type: 'attack-target', actorId: self, targetId: camp }],
      memory: { fsm: 'engaging', targetId: camp },
    });
  });

  it('reads a target or an escaped enemy that is no longer alive as none, so its brain keeps no dead entity (AI56-F3)', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const dead = add('dark', 70);
    const living = add('dark', 72);
    state.entities.get(dead)?.getComponent(Health).applyDamage(1e6);

    expect(
      decide(self, { fsm: 'marching', cooldownUntilTick: 5, escapedId: dead }).memory,
    ).toMatchObject({ fsm: 'marching', escapedId: null });
    const isAlive = (id: string) => state.entities.isAlive(id);
    expect(
      LeashBehaviour.read(
        { fsm: 'engaging', targetId: dead, escapedId: living },
        MINION_STATES,
        'marching',
        isAlive,
      ),
    ).toMatchObject({ fsm: 'engaging', targetId: null, escapedId: living });
    expect(
      LeashBehaviour.read({ targetId: 'removed' }, MINION_STATES, 'marching', isAlive),
    ).toMatchObject({ targetId: null });
  });

  it('reads a memory saved as `returning` (merged into the resting state, DEC-144 G) and takes an enemy in reach (MS-36)', () => {
    const { add, decide } = setUp();
    const self = add('light', 50);
    const enemy = add('dark', 53);

    expect(decide(self, { fsm: 'returning' })).toMatchObject({
      commands: [{ type: 'attack-target', actorId: self, targetId: enemy }],
      memory: { fsm: 'engaging', targetId: enemy, leashX: 50 },
    });
  });

  it('answers a call for help from an enemy with no lock whose last attack hit a mate, for one attack interval (DEC-322 (2))', () => {
    const { state, add, decide, advance } = setUp();
    const self = add('light', 50);
    const mate = add('light', 56);
    // 7 away: past the `short-reach` 5.4 m reach, inside the 8.625 call for help.
    const enemy = add('dark', 57, 20, 'warrior', 'warrior');
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [self, mate],
      progress: 40,
    });
    const interval = state.entities.get(enemy)?.getComponent(Combat).attack.interval ?? 0;

    state.entities.recordHits(enemy, [mate], state.tick);
    expect(state.entities.attackTargetOf(enemy)).toBeNull();
    expect(decide(self, {}, 'short-reach').commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: enemy },
    ]);
    advance(interval + 1);
    expect(decide(self, {}, 'short-reach').commands).toEqual([]);
  });

  it('engaging on a unit: ignores a call for help, and picks again when its target dies (DEC-326 (2))', () => {
    const { state, add, decide } = setUp();
    const self = add('light', 50);
    const mate = add('light', 56);
    const target = add('dark', 53);
    const enemy = add('dark', 57);
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-0',
      formationId: 'ranks',
      memberIds: [self, mate],
      progress: 40,
    });
    state.entities.setAttackTarget(enemy, mate);

    const busy = decide(self, engagingOn(target));
    expect(busy.commands).toEqual([]);
    expect(busy.memory).toMatchObject({ fsm: 'engaging', targetId: target });

    state.entities.get(target)?.getComponent(Health).applyDamage(1_000_000);
    expect(decide(self, engagingOn(target)).commands).toEqual([
      { type: 'attack-target', actorId: self, targetId: enemy },
    ]);
  });
});
