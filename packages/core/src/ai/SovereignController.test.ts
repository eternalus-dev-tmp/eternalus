import { describe, expect, it } from 'vitest';

import type { Command } from '../commands/Command.types';
import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { MONARCH_PROFILE, SOVEREIGN_PROFILES } from '../content/ai/sovereigns/sovereignProfiles';
import type { EntityDefinitionBase } from '../content/EntityDefinition.types';
import { loadDefaultContent } from '../content/loadDefaultContent';
import type { UnitDefinition } from '../content/units/units.types';
import { loadWeapons } from '../content/weapons/loadWeapons';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { SpaceIndex } from '../physics/SpaceIndex';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import type { AiMemory } from '../state/AiState.types';
import { GameState } from '../state/GameState';
import type { PathQuery } from '../state/PathQuery.types';
import type { Team } from '../teams/teams.types';
import type { Vec2 } from '../utils/geometry.types';
import { TickRate } from '../utils/TickRate';
import { Perception } from './perception/Perception';
import { SovereignController } from './SovereignController';

const PROFILE = MONARCH_PROFILE;
const CONFIG = createDefaultGameConfig();
const ticks = (seconds: number): number => new TickRate(CONFIG.tickRate).toTicks(seconds);
const THRONE = { x: 100, y: 30 };
/**
 * The throne room, shaped as the light one on the generated map: the throne point stands 1.5 m
 * inside the east (front) edge and 21 m from each side (DEC-461).
 */
const ROOM = { x: THRONE.x - 23.5, y: THRONE.y - 21, width: 25, height: 42 };
const EAST = ROOM.x + ROOM.width;
const SOUTH = ROOM.y + ROOM.height;
/** An enemy whose attack reaches 20 m: it out-ranges the Sovereign's 1.5 m cleave. */
const ARCHER_ID = 'test-archer';

const controller = new SovereignController(SOVEREIGN_PROFILES);

/**
 * A light Monarch spawned on `THRONE` with the throne room `ROOM` (none with `hasRoom` false), then
 * moved to `at`; `paths` is the match's pathfinding (none by default: straight lines). `add` places
 * units, `decide` decides.
 */
const setUp = (at: Vec2 = THRONE, hasRoom = true, paths: PathQuery | null = null) => {
  const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
  const state = new GameState(CONFIG, 1, matchWorldOf(TWO_LANE_MAP), { space, paths });
  const content = loadDefaultContent(CONFIG.tickRate);
  const minion = content.get('light-minion');
  const archer: UnitDefinition = {
    ...minion,
    id: ARCHER_ID,
    attack: { strategy: 'melee', damage: 1, reach: 20, interval: 30 },
  };
  const definitions = {
    has: (id: string): boolean => id === ARCHER_ID || content.has(id),
    get: (id: string): EntityDefinitionBase => (id === ARCHER_ID ? archer : content.get(id)),
  };
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    definitions,
    undefined,
    loadWeapons(CONFIG.tickRate),
  );
  const king = factory.create('monarch', 'monarch', {
    team: 'light',
    position: THRONE,
    ...(hasRoom && { throneRoom: ROOM }),
  });
  king.getComponent(Transform).moveTo(at);
  state.entities.add(king);
  const add = (position: Vec2, team: Team = 'dark', id = 'light-minion'): string => {
    const unit = factory.create('light-mob', id, { team, position });
    state.entities.add(unit);
    return unit.id;
  };
  const perception = new Perception(state);
  const decide = (memory: AiMemory = {}) => {
    space.begin(state.entities.size);
    state.entities.forEach((entity) => {
      const { x, y } = entity.getComponent(Transform).position;
      space.add(entity.id, x, y);
    });
    space.commit();
    return controller.decide({
      state,
      entityId: king.id,
      perception,
      brain: {
        controllerId: 'sovereign',
        profileId: PROFILE.id,
        memory,
        rngState: { seed: 1, words: [1, 2, 3, 4] as const },
      },
    });
  };
  const advance = (count: number): void => {
    for (let tick = 0; tick < count; tick += 1) state.advanceTick();
  };
  return { state, king: king.id, add, decide, advance };
};

/** The direction of the one `move` among `commands`. */
const moveOf = (commands: readonly Command[]): Vec2 => {
  const move = commands.find((command) => command.type === 'move');
  if (move?.type !== 'move') throw new Error('no move command');
  return move.direction;
};

const unit = (from: Vec2, to: Vec2): Vec2 => {
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
};

describe('SovereignController', () => {
  it('knows only Sovereign profiles, and stops on one it does not know (a content error)', () => {
    expect(controller.hasProfile(PROFILE.id)).toBe(true);
    expect(controller.hasProfile('greater-boss')).toBe(false);
    const { state, king } = setUp();
    const perception = new Perception(state);
    expect(() =>
      controller.decide({
        state,
        entityId: king,
        perception,
        brain: {
          controllerId: 'sovereign',
          profileId: 'greater-boss',
          memory: {},
          rngState: { seed: 1, words: [1, 2, 3, 4] as const },
        },
      }),
    ).toThrow('greater-boss');
  });

  it('reads its throne point and room from the King, not from where it stands at its first decision (HC-B77 (1))', () => {
    const at = { x: 97, y: 31 };
    const { decide } = setUp(at);

    const first = decide();
    const expected = unit(at, THRONE);
    expect(moveOf(first.commands).x).toBeCloseTo(expected.x, 6);
    expect(moveOf(first.commands).y).toBeCloseTo(expected.y, 6);
    expect(first.memory).not.toHaveProperty('throneX');
    expect(first.memory).not.toHaveProperty('throneY');
  });

  it('decides nothing without a throne room', () => {
    const { add, decide } = setUp(THRONE, false);
    add({ x: 98, y: 30 }, 'dark');

    expect(decide().commands).toEqual([]);
  });

  it('takes an intruder 0.1 m inside each edge of the room, and none 0.1 m outside it (DEC-461)', () => {
    const middleX = ROOM.x + ROOM.width / 2;
    const edges = [
      { inside: { x: EAST - 0.1, y: 40 }, outside: { x: EAST + 0.1, y: 40 } },
      { inside: { x: ROOM.x + 0.1, y: 30 }, outside: { x: ROOM.x - 0.1, y: 30 } },
      { inside: { x: middleX, y: ROOM.y + 0.1 }, outside: { x: middleX, y: ROOM.y - 0.1 } },
      { inside: { x: middleX, y: SOUTH - 0.1 }, outside: { x: middleX, y: SOUTH + 0.1 } },
    ];
    for (const { inside, outside } of edges) {
      const outer = setUp();
      outer.add(outside);
      expect(outer.decide().memory.targetId).toBeNull();
      const inner = setUp();
      const intruder = inner.add(inside);
      expect(inner.decide().memory.targetId).toBe(intruder);
    }
  });

  it('attacks the nearest enemy or neutral unit in its throne room and walks to it (DEC-72)', () => {
    const { king, add, decide } = setUp();
    add({ x: 94, y: 30 }, 'dark');
    const neutral = add({ x: 100, y: 34 }, 'neutral');
    add({ x: 99, y: 30 }, 'light');
    add({ x: EAST + 3, y: 30 }, 'dark');
    add({ x: 100, y: SOUTH + 3 }, 'dark');

    const { commands, memory } = decide();

    expect(commands[0]).toEqual({ type: 'attack-target', actorId: king, targetId: neutral });
    expect(moveOf(commands).x).toBeCloseTo(0);
    expect(moveOf(commands).y).toBeCloseTo(1);
    expect(memory.targetId).toBe(neutral);
  });

  it('keeps its target while it stays in the room, and stands while the target is in reach', () => {
    const { state, king, add, decide } = setUp();
    const far = add({ x: 94, y: 30 });
    const first = decide();
    const near = add({ x: 98.6, y: 30 });

    const kept = decide(first.memory);
    expect(kept.commands.some(({ type }) => type === 'attack-target')).toBe(false);
    expect(kept.memory.targetId).toBe(far);

    state.entities.remove(far, 'despawned');
    const swing = decide(kept.memory);
    expect(swing.commands).toEqual([
      { type: 'attack-target', actorId: king, targetId: near },
      { type: 'move', actorId: king, direction: { x: 0, y: 0 } },
    ]);
  });

  it('also fights an enemy outside the room that attacks it from within its reach, and stands (DEC-484)', () => {
    // Past the front edge, and past a corner, outside the circle round the room's box.
    const pastCorner = { x: EAST + 0.5, y: ROOM.y - 0.5 };
    const centre = { x: ROOM.x + ROOM.width / 2, y: ROOM.y + ROOM.height / 2 };
    expect(Math.hypot(pastCorner.x - centre.x, pastCorner.y - centre.y)).toBeGreaterThan(
      Math.hypot(ROOM.width / 2, ROOM.height / 2),
    );
    const cases = [
      { at: THRONE, enemy: { x: EAST + 1.2, y: THRONE.y } },
      { at: { x: EAST - 1, y: ROOM.y + 1 }, enemy: pastCorner },
    ];
    for (const { at, enemy } of cases) {
      const { state, king, add, decide } = setUp(at);
      const attacker = add(enemy);
      state.entities.setAttackTarget(attacker, king);
      expect(state.entities.isInReach(king, attacker)).toBe(true);

      const { commands, memory } = decide();
      expect(commands).toEqual([
        { type: 'attack-target', actorId: king, targetId: attacker },
        { type: 'move', actorId: king, direction: { x: 0, y: 0 } },
      ]);
      expect(memory.targetId).toBe(attacker);
    }
  });

  it('never takes an enemy outside the room that it cannot reach or that does not attack it (DEC-484)', () => {
    const { state, king, add, decide } = setUp();
    add({ x: EAST + 1.2, y: THRONE.y + 1 });
    const far = add({ x: EAST + 6, y: THRONE.y });
    state.entities.setAttackTarget(far, king);
    expect(state.entities.isInReach(king, far)).toBe(false);

    expect(decide().memory.targetId).toBeNull();
  });

  it('never walks past the room: it heads for the target clamped to roomMargin inside each edge (DEC-461)', () => {
    const at = { x: THRONE.x - 3, y: THRONE.y };
    for (const target of [
      { x: ROOM.x + 0.1, y: THRONE.y + 0.2 },
      { x: ROOM.x + 0.1, y: SOUTH - 0.1 },
      { x: EAST - 0.2, y: ROOM.y + 0.5 },
    ]) {
      const { add, decide } = setUp(at);
      add(target);
      const goal = {
        x: Math.min(Math.max(target.x, ROOM.x + PROFILE.roomMargin), EAST - PROFILE.roomMargin),
        y: Math.min(Math.max(target.y, ROOM.y + PROFILE.roomMargin), SOUTH - PROFILE.roomMargin),
      };

      const direction = moveOf(decide().commands);
      const expected = unit(at, goal);
      expect(direction.x).toBeCloseTo(expected.x, 6);
      expect(direction.y).toBeCloseTo(expected.y, 6);
    }
  });

  it('heads for the A* waypoint round blocked ground, and stands when there is no way or the way leaves the room (DEC-461, DEC-484)', () => {
    const at = { x: THRONE.x - 3, y: THRONE.y };
    const pathsWith = (hasWay: boolean, waypoint: Vec2): PathQuery => ({
      version: 0,
      waypoint: (_start, _goal, out) => {
        out.x = waypoint.x;
        out.y = waypoint.y;
        return hasWay;
      },
      exitWaypoint: () => false,
      isLineClear: () => false,
    });
    const inRoom = { x: THRONE.x - 3, y: THRONE.y + 4 };
    const pastFront = { x: EAST + 2, y: THRONE.y };

    const round = setUp(at, true, pathsWith(true, inRoom)).decide();
    expect(moveOf(round.commands).x).toBeCloseTo(0);
    expect(moveOf(round.commands).y).toBeCloseTo(1);
    expect(moveOf(setUp(at, true, pathsWith(false, inRoom)).decide().commands)).toEqual({
      x: 0,
      y: 0,
    });
    expect(moveOf(setUp(at, true, pathsWith(true, pastFront)).decide().commands)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it('drops a target that left the room and walks back to its throne point, then stands', () => {
    const at = { x: 96, y: 33 };
    const { state, king, add, decide } = setUp(at);
    const enemy = add({ x: 92, y: 30 });
    const first = decide();
    state.entities.get(enemy)?.getComponent(Transform).moveBy({ x: 20, y: 0 });

    const back = decide(first.memory);
    expect(back.commands[0]).toEqual({ type: 'stop', actorId: king });
    const expected = unit(at, THRONE);
    expect(moveOf(back.commands).x).toBeCloseTo(expected.x, 6);
    expect(moveOf(back.commands).y).toBeCloseTo(expected.y, 6);
    expect(back.memory.targetId).toBeNull();

    state.entities.get(king)?.getComponent(Transform).moveBy({ x: 3.8, y: -2.8 });
    expect(decide(back.memory).commands).toEqual([
      { type: 'move', actorId: king, direction: { x: 0, y: 0 } },
    ]);
  });

  it('snipes an enemy that keeps attacking it from out of its reach, after its patience (DEC-72)', () => {
    const { state, king, add, decide, advance } = setUp();
    const archer = add({ x: 100 + 15, y: 30 }, 'dark', ARCHER_ID);
    state.entities.setAttackTarget(archer, king);

    const seen = decide();
    expect(seen.memory).toMatchObject({ sniperId: archer, sniperSince: state.tick });
    expect(seen.commands.some(({ type }) => type === 'boss-move')).toBe(false);
    advance(ticks(PROFILE.snipePatienceSeconds) - 1);
    const waiting = decide(seen.memory);
    expect(waiting.commands.some(({ type }) => type === 'boss-move')).toBe(false);
    advance(1);

    const shot = decide(waiting.memory);
    expect(shot.commands).toEqual([
      { type: 'move', actorId: king, direction: { x: 0, y: 0 } },
      { type: 'attack-target', actorId: king, targetId: archer },
      { type: 'boss-move', actorId: king, moveId: PROFILE.snipe.id },
    ]);
    const landTick = state.tick + 1 + ticks(PROFILE.snipe.telegraphSeconds);
    expect(shot.memory).toMatchObject({
      standUntil: landTick + ticks(PROFILE.snipe.recoverSeconds),
      snipeReadyAt: landTick + ticks(PROFILE.snipe.cooldownSeconds),
    });

    // It stands through the telegraph and the recovery, then waits out the cooldown.
    advance(Number(shot.memory.standUntil) - state.tick - 1);
    expect(decide(shot.memory).commands).toEqual([]);
    advance(1);
    const after = decide(shot.memory);
    expect(after.commands.some(({ type }) => type === 'boss-move')).toBe(false);
    advance(Number(shot.memory.snipeReadyAt) - state.tick);
    expect(decide(after.memory).commands.at(-1)).toEqual({
      type: 'boss-move',
      actorId: king,
      moveId: PROFILE.snipe.id,
    });
  });

  it('never snipes an enemy it can reach, or one that does not attack it', () => {
    const { state, king, add, decide, advance } = setUp();
    const close = add({ x: 101.5, y: 30 }, 'dark');
    state.entities.setAttackTarget(close, king);
    add({ x: 100 + 15, y: 30 }, 'dark', ARCHER_ID);

    const first = decide();
    advance(ticks(PROFILE.snipePatienceSeconds) + 1);
    const later = decide(first.memory);

    expect(first.memory.sniperId).toBeNull();
    expect(later.commands.some(({ type }) => type === 'boss-move')).toBe(false);
  });
});
