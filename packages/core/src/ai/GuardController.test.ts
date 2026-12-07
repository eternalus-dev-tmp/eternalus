import { describe, expect, it } from 'vitest';

import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadAggroRules } from '../content/ai/aggro/loadAggroRules';
import { TOWER_GUARD_AGGRO } from '../content/ai/aggro/towerGuard';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadWeapons } from '../content/weapons/loadWeapons';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { SpaceIndex } from '../physics/SpaceIndex';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import type { AiMemory } from '../state/AiState.types';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { GameState } from '../state/GameState';
import type { GuardSlot } from '../state/GuardStore.types';
import type { Team } from '../teams/teams.types';
import { pointRect } from '../utils/geometry';
import { GuardController } from './GuardController';
import { Perception } from './perception/Perception';

const controller = new GuardController({
  aggro: loadAggroRules(createDefaultGameConfig().tickRate),
  classOf: (kind) => (kind === 'warrior' ? 'legend' : kind.endsWith('-mob') ? 'minion' : null),
});

/**
 * A light guard posted at (60, 20) by a home of radius 10 at (50, 20), leash 8; `leash` changes
 * the post's home and leash.
 */
const setUp = (
  leash: Partial<
    Pick<GuardSlot, 'homeX' | 'homeY' | 'homeBox' | 'homeRadius' | 'leashRadius'>
  > = {},
) => {
  const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
  const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), { space });
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(30),
    undefined,
    loadWeapons(30),
  );
  const perception = new Perception(state);
  const add = (
    team: Team,
    x: number,
    definitionId = 'light-minion',
    kind = 'light-mob',
    y = 20,
  ) => {
    const entity = factory.create(kind, definitionId, { team, position: { x, y } });
    state.entities.add(entity);
    return entity.id;
  };
  /** Puts `guardId` on a new post at `postX` of the home `homeId` (same place and size). */
  const post = (guardId: string, homeId: string, postX: number, team: Team = 'light') => {
    const index = state.guards.size;
    state.guards.add({
      id: `${homeId}:${String(index)}`,
      homeId,
      team,
      mobId: 'light-guard',
      row: 0,
      indexInRow: index,
      postX,
      postY: 20,
      homeX: 50,
      homeY: 20,
      homeBox: pointRect({ x: 50, y: 20 }),
      homeRadius: 10,
      leashRadius: 8,
      leashTolerance: 2,
      respawnTicks: 3600,
      canLevel: false,
      ...leash,
    });
    state.guards.fill(index, guardId);
  };
  const guard = add('light', 60, 'light-guard');
  post(guard, 'home', 60);
  const moveTo = (entityId: string, x: number) => {
    const transform = state.entities.get(entityId)?.getComponent(Transform);
    transform?.moveBy({ x: x - transform.position.x, y: 0 });
  };
  const moveGuardTo = (x: number) => {
    moveTo(guard, x);
  };
  const decide = (memory: AiMemory = {}, profileId = 'tower-guard') => {
    space.begin(state.entities.size);
    state.entities.forEach((entity) => {
      const { x, y } = entity.getComponent(Transform).position;
      space.add(entity.id, x, y);
    });
    space.commit();
    return controller.decide({
      state,
      entityId: guard,
      perception,
      brain: {
        controllerId: 'guard',
        profileId,
        memory,
        rngState: { seed: 1, words: [1, 2, 3, 4] as const },
      },
    });
  };
  return { state, guard, add, post, decide, moveTo, moveGuardTo };
};

describe('GuardController', () => {
  it('holding: attacks the nearest enemy that comes in range, and does nothing otherwise', () => {
    const { guard, add, decide } = setUp();
    expect(decide()).toMatchObject({ commands: [], memory: { fsm: 'holding' } });

    const enemy = add('dark', 64);

    expect(decide()).toMatchObject({
      commands: [{ type: 'attack-target', actorId: guard, targetId: enemy }],
      memory: { fsm: 'engaging', targetId: enemy },
    });
  });

  it('engaging: stops at once, with no grace, when its target leaves the circle around the structure’s edge (DEC-144 E)', () => {
    const { state, guard, add, decide, moveTo } = setUp();
    const enemy = add('dark', 68); // 8 past the edge at 60: still inside
    const engaging = { fsm: 'engaging', targetId: enemy, leashX: 64, leashY: 20 };
    moveTo(guard, 64);

    expect(decide(engaging).commands).toEqual([]);

    moveTo(enemy, 70);
    expect(decide(engaging)).toMatchObject({
      commands: [{ type: 'stop', actorId: guard }],
      memory: {
        fsm: 'holding',
        targetId: null,
        breakAtTick: 0,
        cooldownUntilTick:
          state.tick + TOWER_GUARD_AGGRO.aggroCooldownSeconds * state.config.tickRate,
        escapedId: enemy,
      },
    });
  });

  it('engaging: on a throne-room post the box is the leash: it fights 0.1 m inside the edge and stops 0.1 m outside (DEC-461)', () => {
    // The room's box, its front (east) edge 1.5 m past the throne point at (60, 20).
    const { guard, add, decide, moveTo } = setUp({
      homeX: 60,
      homeBox: { x: 36.5, y: -1, width: 25, height: 42 },
      homeRadius: 0,
      leashRadius: 0,
    });
    const enemy = add('dark', 61.4);
    const engaging = { fsm: 'engaging', targetId: enemy, leashX: 60, leashY: 20 };

    expect(decide(engaging).commands).toEqual([]);

    moveTo(enemy, 61.6);
    expect(decide(engaging)).toMatchObject({
      commands: [{ type: 'stop', actorId: guard }],
      memory: { fsm: 'holding', targetId: null, escapedId: enemy },
    });
  });

  it('holding: never takes an enemy in reach that stands outside its circle (MS-36)', () => {
    const { add, decide, moveGuardTo } = setUp();
    moveGuardTo(66);
    add('dark', 70); // 4 from the guard, 10 past the edge

    expect(decide()).toMatchObject({ commands: [], memory: { fsm: 'holding' } });
  });

  it('engaging: fights a target inside its circle with no time limit, a Legend too (MS-36)', () => {
    for (const [definitionId, kind] of [
      ['light-minion', 'light-mob'],
      ['warrior', 'warrior'],
    ] as const) {
      const { state, add, decide } = setUp();
      const target = add('dark', 64, definitionId, kind);
      while (state.tick < 200) {
        state.advanceTick();
      }

      expect(decide({ fsm: 'engaging', targetId: target })).toMatchObject({
        commands: [],
        memory: { fsm: 'engaging', targetId: target },
      });
    }
  });

  it('reads a memory saved as `returning` (merged into holding, DEC-144 G) as holding off its post, keeping the cooldown fields LeashBehaviour carries (guard content sets the cooldown to 0)', () => {
    const { add, decide, moveGuardTo } = setUp();
    moveGuardTo(63);
    expect(decide({ fsm: 'returning' }).memory).toMatchObject({ fsm: 'holding' });

    const escaped = add('dark', 62, 'warrior', 'warrior');
    const cooling = { cooldownUntilTick: 10, escapedId: escaped };
    expect(decide({ fsm: 'returning', ...cooling }).memory).toEqual(
      expect.objectContaining({ fsm: 'holding', ...cooling }),
    );
    expect(decide({ fsm: 'holding', ...cooling }).commands).toEqual([]);
  });

  it('holding with a cooldown in memory (shared LeashBehaviour; 0 in guard content): still fights a minion in range (MS-36)', () => {
    const { guard, add, decide } = setUp();
    const escaped = add('dark', 62, 'warrior', 'warrior');
    const minion = add('dark', 63);

    expect(decide({ fsm: 'holding', cooldownUntilTick: 10, escapedId: escaped }).commands).toEqual([
      { type: 'attack-target', actorId: guard, targetId: minion },
    ]);
  });

  it('after a leash break: no rest, so it fights the escaped enemy at once when it comes back in (DEC-144)', () => {
    const { guard, add, decide, moveTo } = setUp();
    const enemy = add('dark', 70, 'warrior', 'warrior'); // 10 past the edge at 60: outside
    moveTo(guard, 64);
    const broken = decide({ fsm: 'engaging', targetId: enemy, leashX: 64, leashY: 20 });
    expect(broken.commands).toEqual([{ type: 'stop', actorId: guard }]);

    moveTo(enemy, 66);

    expect(decide(broken.memory).commands).toEqual([
      { type: 'attack-target', actorId: guard, targetId: enemy },
    ]);
  });

  it('answers a call for help: fights an enemy hitting a guard of its structure, anywhere in its circle (DEC-144)', () => {
    const { state, guard, add, post, decide } = setUp();
    const mate = add('light', 38, 'light-guard'); // the far side of the home (radius 10 at 50)
    post(mate, 'home', 38);
    const enemy = add('dark', 34); // 26 from the guard, 6 past the home's edge: inside
    state.entities.setAttackTarget(enemy, mate);

    expect(decide().commands).toEqual([{ type: 'attack-target', actorId: guard, targetId: enemy }]);
  });

  it('answers no call from outside its circle, or from a guard of another structure (DEC-144)', () => {
    const { state, add, post, decide } = setUp();
    const mate = add('light', 38, 'light-guard');
    post(mate, 'home', 38);
    // 9 past the home's edge, yet 21.5 from the guard: inside its help query, outside the circle.
    const outside = add('dark', 50, 'light-minion', 'light-mob', 39);
    state.entities.setAttackTarget(outside, mate);
    const stranger = add('light', 40, 'light-guard');
    post(stranger, 'other', 40);
    const enemy = add('dark', 36); // inside the circle
    state.entities.setAttackTarget(enemy, stranger);

    expect(decide().commands).toEqual([]);
  });

  it('answers no call from a guard of the same home on another team (capture-point defenders)', () => {
    const { state, add, post, decide } = setUp();
    const other = add('neutral', 38, 'light-guard');
    post(other, 'home', 38, 'neutral');
    const enemy = add('dark', 36); // inside the circle, 24 from the guard
    state.entities.setAttackTarget(enemy, other);

    expect(decide().commands).toEqual([]);
  });

  it('takes any enemy inside its leash with the checkpoint-defender profile, past the tower range (DEC-260)', () => {
    const { guard, add, decide } = setUp();
    const enemy = add('dark', 36); // inside the circle, 24 from the guard: past 6 m

    expect(decide().commands).toEqual([]);
    expect(decide({}, 'checkpoint-defender').commands).toEqual([
      { type: 'attack-target', actorId: guard, targetId: enemy },
    ]);
  });

  it('fights back against a neutral camp mob that attacks it, and leaves alone one that does not (DEC-166)', () => {
    const { state, guard, add, decide } = setUp();
    const camp = add('neutral', 64, 'light-camp-mob'); // inside its circle

    expect(decide().commands).toEqual([]);

    state.entities.setAttackTarget(camp, guard);
    expect(decide().commands).toEqual([{ type: 'attack-target', actorId: guard, targetId: camp }]);
  });

  it('does nothing for an entity on no post, and knows its profiles', () => {
    const { state, add } = setUp();
    const stray = add('light', 30);
    const decision = controller.decide({
      state,
      entityId: stray,
      perception: new Perception(state),
      brain: {
        controllerId: 'guard',
        profileId: 'tower-guard',
        memory: {},
        rngState: { seed: 1, words: [1, 2, 3, 4] as const },
      },
    });

    expect(decision.commands).toEqual([]);
    expect(controller.hasProfile('tower-guard')).toBe(true);
    expect(controller.hasProfile('camp-mob')).toBe(true);
    expect(controller.hasProfile('nope')).toBe(false);
    // Only its own profiles (AI56-F9): a guard naming a minion's fails validation.
    expect(controller.hasProfile('lane-minion')).toBe(false);
  });

  it('throws on an aggro profile that does not exist', () => {
    const { state, guard } = setUp();

    expect(() =>
      controller.decide({
        state,
        entityId: guard,
        perception: new Perception(state),
        brain: {
          controllerId: 'guard',
          profileId: 'nope',
          memory: {},
          rngState: { seed: 1, words: [1, 2, 3, 4] as const },
        },
      }),
    ).toThrow('names aggro profile "nope"');
  });

  it('holds a neutral camp mob at its camp: it attacks either team and returns past its leash', () => {
    const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), {
      space,
    });
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const add = (team: 'light' | 'dark' | 'neutral', x: number, definitionId: string) => {
      const entity = factory.create('light-mob', definitionId, { team, position: { x, y: 20 } });
      state.entities.add(entity);
      return entity;
    };
    // A camp of radius 1 at (100, 20), post 3 out, leash 6 from its edge.
    const mob = add('neutral', 103, 'light-camp-mob');
    state.guards.add({
      id: 'camp:0',
      homeId: 'camp',
      team: 'neutral',
      mobId: 'light-camp-mob',
      row: 0,
      indexInRow: 0,
      postX: 103,
      postY: 20,
      homeX: 100,
      homeY: 20,
      homeBox: pointRect({ x: 100, y: 20 }),
      homeRadius: 1,
      leashRadius: 6,
      leashTolerance: 2,
      respawnTicks: 3600,
      canLevel: false,
    });
    state.guards.fill(0, mob.id);
    const decide = (memory: AiMemory = {}) => {
      space.begin(state.entities.size);
      state.entities.forEach((entity) => {
        const { x, y } = entity.getComponent(Transform).position;
        space.add(entity.id, x, y);
      });
      space.commit();
      return controller.decide({
        state,
        entityId: mob.id,
        perception: new Perception(state),
        brain: {
          controllerId: 'guard',
          profileId: 'camp-mob',
          memory,
          rngState: { seed: 1, words: [1, 2, 3, 4] as const },
        },
      });
    };
    const intruder = add('light', 106, 'light-minion');

    expect(decide().commands).toEqual([
      { type: 'attack-target', actorId: mob.id, targetId: intruder.id },
    ]);

    // Its target inside the 6 m leash from the camp's edge: it fights on.
    const engaging = { fsm: 'engaging', targetId: intruder.id, leashX: 103, leashY: 20 };
    expect(decide(engaging).commands).toEqual([]);

    // The target 7.5 past the camp's edge, outside the leash: it stops at once, with no grace
    // (DEC-144 E), and rests again; its movement walks it back to its post.
    intruder.getComponent(Transform).moveBy({ x: 2.5, y: 0 });
    expect(decide(engaging)).toMatchObject({
      commands: [{ type: 'stop', actorId: mob.id }],
      memory: { fsm: 'holding', targetId: null, escapedId: intruder.id },
    });
  });
});
