import { describe, expect, it } from 'vitest';

import { Abilities } from '../components/Abilities';
import { Jump } from '../components/Jump';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { NullLogger } from '../diagnostics/NullLogger';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import type { Entity } from '../entities/Entity';
import { EntityFactory } from '../entities/EntityFactory';
import { GameState } from '../state/GameState';
import { JumpSystem } from './JumpSystem';
import type { SystemContext } from './System.types';

const ARC = { airTicks: 3, peakHeight: 1 };
const { tickRate } = createDefaultGameConfig();

const setUp = (): { context: SystemContext; dummy: Entity; jump: Jump } => {
  const state = new GameState(createDefaultGameConfig(), 1);
  const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(tickRate));
  const dummy = factory.create('light-mob', 'training-dummy', {
    position: { x: 0, y: 0 },
    team: 'neutral',
  });
  const jump = new Jump();
  dummy.addComponent(jump);
  state.entities.add(dummy);
  return { context: { state, logger: new NullLogger() }, dummy, jump };
};

describe('JumpSystem', () => {
  it('lifts a held entity on the ground with the velocity it moves with', () => {
    const { context, dummy, jump } = setUp();
    const movement = dummy.getComponent(Movement);
    movement.steer({ x: 1, y: 0 });
    movement.advance();
    jump.hold(true);

    new JumpSystem(ARC).update(context);

    expect(jump.isAirborne).toBe(true);
    expect(jump.velocity).toEqual(movement.velocity);
    expect(jump.velocity.x).toBeGreaterThan(0);
  });

  it('does not lift an entity whose key is released', () => {
    const { context, jump } = setUp();

    new JumpSystem(ARC).update(context);

    expect(jump.isAirborne).toBe(false);
  });

  it('flies the arc and jumps again on the landing tick while the key stays held', () => {
    const { context, jump } = setUp();
    const system = new JumpSystem(ARC);
    jump.hold(true);
    system.update(context);
    const airborne: boolean[] = [];
    const heights: number[] = [];

    for (let tick = 0; tick < ARC.airTicks; tick += 1) {
      system.update(context);
      airborne.push(jump.isAirborne);
      heights.push(jump.height);
    }

    // Ticks 1 and 2 are in the air; tick 3 lands and takes off again at height 0.
    expect(airborne).toEqual([true, true, true]);
    expect(heights[0]).toBeGreaterThan(0);
    expect(heights[2]).toBe(0);
    expect(jump.fields[1]).toBe(0);
  });

  it('lands and stays down once the key is released', () => {
    const { context, jump } = setUp();
    const system = new JumpSystem(ARC);
    jump.hold(true);
    system.update(context);
    jump.hold(false);

    for (let tick = 0; tick < ARC.airTicks; tick += 1) {
      system.update(context);
    }

    expect(jump.isAirborne).toBe(false);
    expect(jump.height).toBe(0);
  });

  it('lifts nothing while the match holds units idle (the countdown, DEC-88)', () => {
    const { context, jump } = setUp();
    context.state.match.holdIdle(true);
    jump.hold(true);

    new JumpSystem(ARC).update(context);

    expect(jump.isAirborne).toBe(false);
  });

  it('lifts nothing while a status holds the entity in place (cannot-move)', () => {
    const { context, dummy, jump } = setUp();
    const stun = loadStatusEffects(tickRate, 1).get('stun');
    dummy.getComponent(StatusEffects).apply(stun, null, 0);
    jump.hold(true);

    new JumpSystem(ARC).update(context);

    expect(jump.isAirborne).toBe(false);
  });

  it('lifts nothing while a cast is in progress, and lifts on the tick it completes (DEC-465)', () => {
    const { context, dummy, jump } = setUp();
    const abilities = new Abilities({
      abilities: ['blade-runner', 'veil', 'hamstring'],
      ultimate: 'fury',
    });
    dummy.addComponent(abilities);
    abilities.keepCast({
      abilityId: 'fury-dash',
      slot: 'granted',
      aim: { point: { x: 0, y: 0 }, targetId: null },
      origin: { x: 0, y: 0 },
      casterLevel: 1,
      tick: 0,
      nextStep: 1, // the dash after the wind-up still waits
    });
    const system = new JumpSystem(ARC);
    jump.hold(true);

    system.update(context);
    expect(jump.isAirborne).toBe(false);

    abilities.endCasts(); // its last step fired: the cast is complete
    system.update(context);
    expect(jump.isAirborne).toBe(true);
  });

  it('lifts nothing while a push (a dash or a knock-back) moves it, and lifts once it stops (DEC-481)', () => {
    const { context, dummy, jump } = setUp();
    const movement = dummy.getComponent(Movement);
    movement.push({ x: 2, y: 0 }, 2);
    const system = new JumpSystem(ARC);
    jump.hold(true);

    system.update(context);
    movement.takeForcedStep();
    system.update(context);
    expect(jump.isAirborne).toBe(false);

    movement.takeForcedStep(); // the push's last share: it stops
    system.update(context);
    expect(jump.isAirborne).toBe(true);
  });

  it.each<
    readonly [string, (setup: { context: SystemContext; dummy: Entity }, isOn: boolean) => void]
  >([
    [
      'a stun',
      ({ dummy }, isOn) => {
        const statuses = dummy.getComponent(StatusEffects);
        if (isOn) {
          statuses.apply(loadStatusEffects(tickRate, 1).get('stun'), null, 0);
        } else {
          statuses.remove('stun');
        }
      },
    ],
    [
      'the countdown hold (DEC-88)',
      ({ context }, isOn) => {
        context.state.match.holdIdle(isOn);
      },
    ],
  ])(
    'drops a jump in the air to the ground under %s, then jumps again (DEC-420)',
    (_label, holdInPlace) => {
      const setup = setUp();
      const { context, dummy, jump } = setup;
      const movement = dummy.getComponent(Movement);
      movement.steer({ x: 1, y: 0 });
      movement.advance();
      const system = new JumpSystem(ARC);
      jump.hold(true);
      system.update(context);
      system.update(context);
      expect(jump.height).toBeGreaterThan(0);
      holdInPlace(setup, true);

      system.update(context);

      expect(jump.isAirborne).toBe(false);
      expect(jump.height).toBe(0);
      expect(jump.velocity).toEqual({ x: 0, y: 0 });
      expect(jump.isHeld).toBe(true);

      holdInPlace(setup, false);
      system.update(context);

      expect(jump.isAirborne).toBe(true);
    },
  );
});
