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
import type { Team } from '../teams/teams.types';
import type { Vec2 } from '../utils/geometry.types';
import { TickRate } from '../utils/TickRate';
import { Perception } from './perception/Perception';
import { SovereignController } from './SovereignController';

const PROFILE = MONARCH_PROFILE;
const CONFIG = createDefaultGameConfig();
const ticks = (seconds: number): number => new TickRate(CONFIG.tickRate).toTicks(seconds);
const THRONE = { x: 100, y: 30 };
/** How far from the throne point the Sovereign's centre may walk. */
const WALK = PROFILE.roomRadius - PROFILE.roomMargin;
/** An enemy whose attack reaches 20 m: it out-ranges the Sovereign's 1.5 m cleave. */
const ARCHER_ID = 'test-archer';

const controller = new SovereignController(SOVEREIGN_PROFILES);

/** A light Monarch at `at` whose throne is `THRONE`; `add` places units, `decide` decides. */
const setUp = (at: Vec2 = THRONE) => {
  const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
  const state = new GameState(CONFIG, 1, matchWorldOf(TWO_LANE_MAP), { space });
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
  const king = factory.create('monarch', 'monarch', { team: 'light', position: at });
  state.entities.add(king);
  const add = (position: Vec2, team: Team = 'dark', id = 'light-minion'): string => {
    const unit = factory.create('light-mob', id, { team, position });
    state.entities.add(unit);
    return unit.id;
  };
  const perception = new Perception(state);
  const decide = (memory: AiMemory = { throneX: THRONE.x, throneY: THRONE.y }) => {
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

  it('takes the place of its first decision as its throne point', () => {
    const { decide } = setUp({ x: 97, y: 31 });

    expect(decide({}).memory).toMatchObject({ throneX: 97, throneY: 31 });
    expect(decide({ throneX: 1, throneY: 2 }).memory).toMatchObject({ throneX: 1, throneY: 2 });
  });

  it('attacks the nearest enemy or neutral unit in its throne room and walks to it (DEC-72)', () => {
    const { king, add, decide } = setUp();
    add({ x: 106, y: 30 }, 'dark');
    const neutral = add({ x: 100, y: 34 }, 'neutral');
    add({ x: 99, y: 30 }, 'light');
    add({ x: 100 + PROFILE.roomRadius + 3, y: 30 }, 'dark');

    const { commands, memory } = decide();

    expect(commands[0]).toEqual({ type: 'attack-target', actorId: king, targetId: neutral });
    expect(moveOf(commands).x).toBeCloseTo(0);
    expect(moveOf(commands).y).toBeCloseTo(1);
    expect(memory.targetId).toBe(neutral);
  });

  it('keeps its target while it stays in the room, and stands while the target is in reach', () => {
    const { state, king, add, decide } = setUp();
    const far = add({ x: 106, y: 30 });
    const first = decide();
    const near = add({ x: 101.5, y: 30 });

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

  it('never walks past the room: it heads for the room point nearest a target at the edge', () => {
    const at = { x: THRONE.x - 3, y: THRONE.y };
    const { add, decide } = setUp(at);
    const target = { x: THRONE.x + PROFILE.roomRadius - 0.1, y: THRONE.y + 0.2 };
    add(target);
    const out = Math.hypot(target.x - THRONE.x, target.y - THRONE.y);
    const goal = {
      x: THRONE.x + ((target.x - THRONE.x) * WALK) / out,
      y: THRONE.y + ((target.y - THRONE.y) * WALK) / out,
    };

    const direction = moveOf(decide().commands);
    const expected = unit(at, goal);
    expect(direction.x).toBeCloseTo(expected.x, 6);
    expect(direction.y).toBeCloseTo(expected.y, 6);
  });

  it('drops a target that left the room and walks back to its throne point, then stands', () => {
    const at = { x: 104, y: 33 };
    const { state, king, add, decide } = setUp(at);
    const enemy = add({ x: 108, y: 30 });
    const first = decide();
    state.entities.get(enemy)?.getComponent(Transform).moveBy({ x: 20, y: 0 });

    const back = decide(first.memory);
    expect(back.commands[0]).toEqual({ type: 'stop', actorId: king });
    const expected = unit(at, THRONE);
    expect(moveOf(back.commands).x).toBeCloseTo(expected.x, 6);
    expect(moveOf(back.commands).y).toBeCloseTo(expected.y, 6);
    expect(back.memory.targetId).toBeNull();

    state.entities.get(king)?.getComponent(Transform).moveBy({ x: -3.8, y: -2.8 });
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
