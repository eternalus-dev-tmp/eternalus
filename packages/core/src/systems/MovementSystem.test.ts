import { describe, expect, it } from 'vitest';

import { Jump } from '../components/Jump';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import type { MapDefinition, MapPresentation } from '../content/maps/maps.types';
import { BERSERK } from '../content/status-effects/berserk';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { loadWeapons } from '../content/weapons/loadWeapons';
import { MapObjectBuilder } from '../map/MapObjectBuilder';
import { staticCollisionIndexOf } from '../map/staticCollisionIndexOf';
import { NullLogger } from '../diagnostics/NullLogger';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { CollisionResolver } from '../physics/CollisionResolver';
import { Entity } from '../entities/Entity';
import { EntityFactory } from '../entities/EntityFactory';
import { GameState } from '../state/GameState';
import { CollisionSystem } from './CollisionSystem';
import { MovementSystem } from './MovementSystem';
import type { SystemContext } from './System.types';

const UNIT_DEFINITIONS = loadDefaultContent(createDefaultGameConfig().tickRate);

/** A 20 x 20 world with a wall from x = 5 to x = 7. */
const WALLED_MAP: MapDefinition = {
  id: 'forced-motion-test',
  displayName: 'Test',
  width: 20,
  height: 20,
  seed: 1,
  features: [],
  lanes: [],
  terrain: [],
};
const WALL: MapPresentation = {
  buildings: [],
  scenery: [
    {
      id: 'wall',
      shape: [
        { x: 5, y: 0 },
        { x: 7, y: 0 },
        { x: 7, y: 20 },
        { x: 5, y: 20 },
      ],
      layer: 'detail',
      color: 'stone',
      object: { id: 'wall', kind: 'house', isFootprint: true },
    },
  ],
};

class Statue extends Entity {
  public readonly kind = 'statue';
  public readonly family = 'obstacle';

  protected installComponents(): void {
    this.addComponent(new Transform({ x: 7, y: 7 }, 1));
  }
}

const setUp = (): { context: SystemContext; dummy: Entity } => {
  const state = new GameState(createDefaultGameConfig(), 1);
  const factory = new EntityFactory(createDefaultEntityRegistry(), UNIT_DEFINITIONS);
  const dummy = factory.create('light-mob', 'training-dummy', {
    position: { x: 0, y: 0 },
    team: 'neutral',
  });
  state.entities.add(dummy);
  return { context: { state, logger: new NullLogger() }, dummy };
};

describe('MovementSystem', () => {
  it('moves a pushed unit by the push once, without turning it', () => {
    const { context, dummy } = setUp();
    const transform = dummy.getComponent(Transform);
    const facing = { ...transform.facing };
    dummy.getComponent(Movement).pushBy({ x: 0, y: 3 });
    const system = new MovementSystem();

    system.update(context);
    expect(transform.position).toEqual({ x: 0, y: 3 });
    expect(transform.previousPosition).toEqual({ x: 0, y: 0 });
    expect(transform.facing).toEqual(facing);
    system.update(context);
    expect(transform.position).toEqual({ x: 0, y: 3 });
  });

  it('brings a dummy to maxSpeed after maxSpeed / acceleration ticks, never above', () => {
    const { context, dummy } = setUp();
    const movement = dummy.getComponent(Movement);
    const ticks = Math.ceil(movement.maxSpeed / movement.acceleration);
    movement.steer({ x: 1, y: 0 });
    const system = new MovementSystem();

    for (let tick = 1; tick < ticks; tick += 1) {
      system.update(context);
      expect(movement.speed).toBeLessThan(movement.maxSpeed);
    }
    system.update(context);
    expect(movement.speed).toBe(movement.maxSpeed);
    system.update(context);
    expect(movement.speed).toBe(movement.maxSpeed);
  });

  it('moves and faces an airborne entity by its takeoff velocity, not its steering (DEC-390)', () => {
    const { context, dummy } = setUp();
    const jump = new Jump();
    dummy.addComponent(jump);
    jump.takeOff({ x: -0.25, y: 0 });
    const movement = dummy.getComponent(Movement);
    movement.steer({ x: 0, y: 1 });

    new MovementSystem().update(context);

    const transform = dummy.getComponent(Transform);
    expect(transform.position).toEqual({ x: -0.25, y: 0 });
    expect(transform.facing).toEqual({ x: -1, y: 0 });
    // Movement still follows the input, so the next takeoff uses it.
    expect(movement.velocity).toEqual({ x: 0, y: movement.acceleration });
  });

  it('keeps the takeoff velocity when a slow (concussion) lands in the air (DEC-420)', () => {
    const { context, dummy } = setUp();
    const jump = new Jump();
    dummy.addComponent(jump);
    jump.takeOff({ x: 0.25, y: 0 });
    const concussion = loadStatusEffects(createDefaultGameConfig().tickRate, 2).get('concussion');
    dummy.getComponent(StatusEffects).apply(concussion, null, 0);

    new MovementSystem().update(context);

    const transform = dummy.getComponent(Transform);
    expect(transform.position).toEqual({ x: 0.25, y: 0 });
    expect(transform.facing).toEqual({ x: 1, y: 0 });
  });

  it('adds a pending push to an airborne step once and faces the takeoff velocity', () => {
    const { context, dummy } = setUp();
    const jump = new Jump();
    dummy.addComponent(jump);
    jump.takeOff({ x: 0.25, y: 0 });
    dummy.getComponent(Movement).pushBy({ x: 0, y: 3 });
    const system = new MovementSystem();
    const transform = dummy.getComponent(Transform);

    system.update(context);
    expect(transform.position).toEqual({ x: 0.25, y: 3 });
    expect(transform.facing).toEqual({ x: 1, y: 0 });
    system.update(context);
    expect(transform.position).toEqual({ x: 0.5, y: 3 });
  });

  it('moves a grounded entity with Jump by its own velocity', () => {
    const { context, dummy } = setUp();
    dummy.addComponent(new Jump());
    dummy.getComponent(Movement).steer({ x: 0, y: 1 });

    new MovementSystem().update(context);

    const { acceleration } = dummy.getComponent(Movement);
    expect(dummy.getComponent(Transform).position).toEqual({ x: 0, y: acceleration });
  });

  it('moves the transform by the velocity each tick', () => {
    const { context, dummy } = setUp();
    dummy.getComponent(Movement).steer({ x: 0, y: 1 });

    new MovementSystem().update(context);

    const { acceleration } = dummy.getComponent(Movement);
    expect(dummy.getComponent(Transform).position).toEqual({ x: 0, y: acceleration });
  });

  it('slows down after a stop instead of halting at once', () => {
    const { context, dummy } = setUp();
    const movement = dummy.getComponent(Movement);
    const system = new MovementSystem();
    movement.steer({ x: 1, y: 0 });
    system.update(context);
    system.update(context);
    const fullSpeed = movement.speed;

    movement.steer({ x: 0, y: 0 });
    system.update(context);

    expect(movement.speed).toBeGreaterThan(0);
    expect(movement.speed).toBeLessThan(fullSpeed);
  });

  it('faces the way it moves (DEC-192)', () => {
    const { context, dummy } = setUp();
    dummy.getComponent(Movement).steer({ x: 0, y: -1 });

    new MovementSystem().update(context);

    expect(dummy.getComponent(Transform).facing).toEqual({ x: 0, y: -1 });
  });

  it('keeps its facing once it has stopped (DEC-192)', () => {
    const { context, dummy } = setUp();
    const movement = dummy.getComponent(Movement);
    const system = new MovementSystem();
    movement.steer({ x: 0, y: -1 });
    system.update(context);

    movement.stop();
    system.update(context);

    expect(movement.speed).toBe(0);
    expect(dummy.getComponent(Transform).facing).toEqual({ x: 0, y: -1 });
  });

  it('does not turn a stunned unit that is steered, nor one stunned while moving (DEC-216 (7))', () => {
    const { context, dummy } = setUp();
    const movement = dummy.getComponent(Movement);
    const transform = dummy.getComponent(Transform);
    const system = new MovementSystem();
    movement.steer({ x: 0, y: -1 });
    system.update(context);
    const stun = loadStatusEffects(createDefaultGameConfig().tickRate, 2).get('stun');

    dummy.getComponent(StatusEffects).apply(stun, null, 0);
    movement.steer({ x: -1, y: 0 });
    system.update(context);

    expect(movement.speed).toBe(0);
    expect(transform.facing).toEqual({ x: 0, y: -1 });
  });

  it('speeds a Berserk Sentinel up 20% faster from a stop than top speed alone would (DEC-382 (R5 B))', () => {
    const state = new GameState(createDefaultGameConfig(), 1);
    const factory = new EntityFactory(
      createDefaultEntityRegistry(),
      UNIT_DEFINITIONS,
      undefined,
      loadWeapons(30),
    );
    const statuses = loadStatusEffects(30, 2, [
      BERSERK,
      {
        ...BERSERK,
        id: 'top-speed-only',
        modifiers: [{ stat: 'moveSpeed', op: 'mul', value: 1.2 }],
      },
    ]);
    const sentinelWith = (statusId: string, y: number): Movement => {
      const sentinel = factory.create('sentinel', 'sentinel', {
        position: { x: 0, y },
        team: 'light',
      });
      state.entities.add(sentinel);
      sentinel.getComponent(StatusEffects).apply(statuses.get(statusId), null, 0);
      sentinel.getComponent(Movement).steer({ x: 1, y: 0 });
      return sentinel.getComponent(Movement);
    };
    const berserk = sentinelWith('berserk', 0);
    const topSpeedOnly = sentinelWith('top-speed-only', 10);
    const system = new MovementSystem();

    for (let tick = 0; tick < 20; tick += 1) {
      system.update({ state, logger: new NullLogger() });
    }

    // Below the walk speed, where the Sentinel's fast build-up (Wrecking Run's momentum) stops
    // (content/legends/sentinel.ts): 20 ticks, so the Berserk Sentinel does not reach it either.
    expect(topSpeedOnly.speed).toBeCloseTo(20 * topSpeedOnly.acceleration, 12);
    expect(berserk.speed).toBeGreaterThan(topSpeedOnly.speed);
    expect(berserk.speed / topSpeedOnly.speed).toBeCloseTo(1.2, 12);
  });

  it('leaves entities without Movement where they are', () => {
    const { context } = setUp();
    const statue = new Statue('statue-1', 'statue');
    statue.spawn({});
    context.state.entities.add(statue);

    new MovementSystem().update(context);

    expect(statue.getComponent(Transform).position).toEqual({ x: 7, y: 7 });
  });

  it('is deterministic: the same steering gives the same positions', () => {
    const run = (): { x: number; y: number } => {
      const { context, dummy } = setUp();
      const system = new MovementSystem();
      for (let tick = 0; tick < 60; tick += 1) {
        dummy.getComponent(Movement).steer(tick < 30 ? { x: 1, y: 2 } : { x: -3, y: 1 });
        system.update(context);
      }
      const { x, y } = dummy.getComponent(Transform).position;
      return { x, y };
    };

    expect(run()).toEqual(run());
  });
  it('holds every entity while the match holds units idle, and lets the kept heading go after', () => {
    const { context, dummy } = setUp();
    const movement = dummy.getComponent(Movement);
    const transform = dummy.getComponent(Transform);
    movement.steer({ x: 1, y: 0 });
    context.state.match.holdIdle(true);
    const system = new MovementSystem();

    system.update(context);
    system.update(context);
    expect(movement.speed).toBe(0);
    expect(transform.position).toEqual({ x: 0, y: 0 });

    context.state.match.holdIdle(false);
    system.update(context);
    expect(transform.position.x).toBeGreaterThan(0);
  });

  it('slides a stunned Sentinel at top speed about 5 m to a stop, but the countdown hold stops it at once (DEC-330, F3)', () => {
    const config = createDefaultGameConfig();
    /** A Sentinel run east to its top speed: walk speed in about 1 s, then the 20 s ramp. */
    const atTopSpeed = () => {
      const context = { state: new GameState(config, 1), logger: new NullLogger() };
      const sentinel = new EntityFactory(
        createDefaultEntityRegistry(),
        UNIT_DEFINITIONS,
        undefined,
        loadWeapons(config.tickRate),
      ).create('sentinel', 'sentinel', { team: 'light', position: { x: 0, y: 0 } });
      context.state.entities.add(sentinel);
      const movement = sentinel.getComponent(Movement);
      movement.steer({ x: 1, y: 0 });
      for (let tick = 0; tick < 22 * config.tickRate; tick += 1)
        new MovementSystem().update(context);
      expect(movement.speed).toBe(movement.maxSpeed);
      return { context, sentinel, movement };
    };
    const stunned = atTopSpeed();
    const start = stunned.sentinel.getComponent(Transform).position.x;
    stunned.sentinel
      .getComponent(StatusEffects)
      .apply(loadStatusEffects(config.tickRate, 2).get('stun'), null, stunned.context.state.tick);
    let ticks = 0;
    while (stunned.movement.speed > 0 && ticks < 10 * config.tickRate) {
      new MovementSystem().update(stunned.context);
      ticks += 1;
    }
    const held = atTopSpeed();
    held.context.state.match.holdIdle(true);
    new MovementSystem().update(held.context);

    expect(stunned.sentinel.getComponent(Transform).position.x - start).toBeCloseTo(5, 0);
    expect(ticks / config.tickRate).toBeCloseTo(1.1, 1);
    expect(held.movement.speed).toBe(0);
  });

  it('adds forced motion to the walking step, and moves a stunned entity that cannot walk', () => {
    const { context, dummy } = setUp();
    const movement = dummy.getComponent(Movement);
    const transform = dummy.getComponent(Transform);
    movement.steer({ x: 0, y: 1 });
    movement.push({ x: 3, y: 0 }, 3);
    const system = new MovementSystem();

    system.update(context);
    expect(transform.position).toEqual({ x: 1, y: movement.acceleration });

    dummy
      .getComponent(StatusEffects)
      .apply(loadStatusEffects(30, 2).get('stun'), null, context.state.tick);
    system.update(context);
    system.update(context);
    system.update(context);
    expect(movement.speed).toBe(0);
    expect(transform.position.x).toBe(3);
  });

  it('holds forced motion while the match holds units idle, then lets it play out', () => {
    const { context, dummy } = setUp();
    const transform = dummy.getComponent(Transform);
    dummy.getComponent(Movement).push({ x: 2, y: 0 }, 2);
    context.state.match.holdIdle(true);
    const system = new MovementSystem();

    system.update(context);
    expect(transform.position.x).toBe(0);

    context.state.match.holdIdle(false);
    system.update(context);
    system.update(context);
    expect(transform.position.x).toBe(2);
  });

  it('keeps its facing while pushed: forced motion does not turn it (DEC-192)', () => {
    const { context, dummy } = setUp();
    const transform = dummy.getComponent(Transform);
    const before = { ...transform.facing };
    dummy.getComponent(Movement).push({ x: 0, y: 2 }, 2);

    new MovementSystem().update(context);

    expect(transform.position.y).toBe(1);
    expect(transform.facing).toEqual(before);
    expect(before).not.toEqual({ x: 0, y: 1 });
  });

  it('faces its own walking while pushed, not the sum with the push (DEC-192)', () => {
    const { context, dummy } = setUp();
    const transform = dummy.getComponent(Transform);
    const before = { ...transform.facing };
    const movement = dummy.getComponent(Movement);
    movement.steer({ x: -1, y: 0 });
    movement.push({ x: 0, y: 2 }, 2);

    new MovementSystem().update(context);

    expect(transform.facing).toEqual({ x: -1, y: 0 });
    expect(before).not.toEqual({ x: -1, y: 0 });
  });

  it('stops forced motion at a wall and at the world edge, as walking stops (with CollisionSystem)', () => {
    const context = {
      state: new GameState(createDefaultGameConfig(), 1),
      logger: new NullLogger(),
    };
    const factory = new EntityFactory(createDefaultEntityRegistry(), UNIT_DEFINITIONS);
    const pushed = (x: number, dx: number) => {
      const dummy = factory.create('light-mob', 'training-dummy', {
        position: { x, y: 10 },
        team: 'dark',
      });
      context.state.entities.add(dummy);
      dummy.getComponent(Movement).push({ x: dx, y: 0 }, 2);
      return dummy.getComponent(Transform);
    };
    const intoWall = pushed(2, 8);
    const intoEdge = pushed(15, 10);
    const movement = new MovementSystem();
    const collision = new CollisionSystem(
      new CollisionResolver(
        staticCollisionIndexOf(WALLED_MAP, new MapObjectBuilder().build(WALLED_MAP, WALL)),
        { x: 0, y: 0, width: WALLED_MAP.width, height: WALLED_MAP.height },
      ),
    );

    for (let tick = 0; tick < 3; tick += 1) {
      movement.update(context);
      collision.update(context);
    }

    expect(intoWall.position.x).toBeCloseTo(5 - intoWall.radius, 2);
    expect(intoEdge.position.x).toBeCloseTo(20 - intoEdge.radius, 5);
  });
});
