import { describe, expect, it } from 'vitest';

import { Health } from '../components/Health';
import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { RETREAT_STRUCTURES } from '../content/ai/botLaner';
import { BOT_DIFFICULTIES } from '../content/ai/difficulties/botDifficulties';
import { ROVER_BOT } from '../content/ai/difficulties/rover';
import { LANE_ASSESSMENT_WEIGHTS } from '../content/ai/laneAssessmentWeights';
import { ROVER_TACTICS } from '../content/ai/rover';
import { LEGEND_KIND_IDS } from '../content/legends/legendKinds';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadWeapons } from '../content/weapons/loadWeapons';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { SpaceIndex } from '../physics/SpaceIndex';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { GameState } from '../state/GameState';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { allReady } from '../state/__fixtures__/stubReadiness';
import { Perception } from './perception/Perception';
import { RoverController } from './RoverController';
import { SHIPPED_LINE_OF_FIRE, SHIPPED_REACH } from '../state/__fixtures__/shippedLineOfFire';

const RNG = { seed: 1, words: [1, 2, 3, 4] as const };
const controller = new RoverController({
  difficulties: { ...BOT_DIFFICULTIES, rover: { ...ROVER_BOT, abilityUseChance: 0 } },
  retreatTo: RETREAT_STRUCTURES,
  tactics: ROVER_TACTICS,
  legendKinds: LEGEND_KIND_IDS,
  laneWeights: LANE_ASSESSMENT_WEIGHTS,
  readiness: allReady,
  lineOfFire: SHIPPED_LINE_OF_FIRE,
  reach: SHIPPED_REACH,
});

/** A dark Rover on the two-lane map (lane-0 along y 20, lane-1 along y 40, x 20 to 180). */
const setUp = (at = { x: 100, y: 30 }) => {
  const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
  const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), { space });
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(30),
    undefined,
    loadWeapons(30),
  );
  const perception = new Perception(state);
  const add = (team: 'light' | 'dark', x: number, y: number, kind = 'warrior') => {
    const entity = factory.create(kind, kind === 'warrior' ? 'warrior' : 'light-minion', {
      team,
      position: { x, y },
    });
    state.entities.add(entity);
    return entity.id;
  };
  const rover = add('dark', at.x, at.y);
  const decide = () => {
    space.begin(state.entities.size);
    state.entities.forEach((entity) => {
      const { x, y } = entity.getComponent(Transform).position;
      space.add(entity.id, x, y);
    });
    space.commit();
    return controller.decide({
      state,
      entityId: rover,
      perception,
      brain: { controllerId: 'rover', profileId: 'rover', memory: {}, rngState: RNG },
    });
  };
  const hurt = (id: string, fraction: number) => {
    const health = state.entities.get(id)?.getComponent(Health);
    health?.applyDamage((health.max * fraction) | 0);
  };
  return { state, add, rover, decide, hurt };
};

describe('RoverController (11 §4.7)', () => {
  it('Hunt: attacks the human when close and ahead on health', () => {
    const { add, rover, decide, hurt } = setUp();
    const human = add('light', 110, 30);
    hurt(human, 0.5);

    expect(decide().commands).toContainEqual({
      type: 'attack-target',
      actorId: rover,
      targetId: human,
    });
  });

  it('Lane: goes to the human’s lane when no lane is under pressure (mirror)', () => {
    const { add, rover, decide } = setUp({ x: 100, y: 30 });
    // Far beyond the engage radius, at full health: no hunt and no fight.
    add('light', 40, 42);

    // The nearest lane to (40, 42) is lane-1 along y 40: its point nearest the human is (40, 40).
    expect(decide().commands).toEqual([
      { type: 'move', actorId: rover, direction: { x: -60, y: 10 } },
    ]);
  });

  it('Lane: defends the lane the light hordes push deepest, over the human’s lane', () => {
    const { state, add, rover, decide } = setUp({ x: 100, y: 30 });
    add('light', 40, 42);
    const lightHorde = (lane: string, progress: number) => {
      state.hordes.add({
        id: `horde-${lane}`,
        team: 'light',
        weightClass: 'light',
        lane,
        formationId: 'ranks',
        memberIds: [add('light', 5, 5, 'light-mob')],
        progress,
      });
    };
    // Light has pushed all the way down lane-0 (160 m): the dark team's worst lane.
    lightHorde('lane-0', 160);

    // No dark horde there, so the Rover takes the lane point nearest it: (100, 20).
    expect(decide().commands).toEqual([
      { type: 'move', actorId: rover, direction: { x: 0, y: -10 } },
    ]);

    // Now lane-1 is pushed as deep: the tie goes to the human's lane, lane-1, at (40, 40).
    lightHorde('lane-1', 160);
    expect(decide().commands).toEqual([
      { type: 'move', actorId: rover, direction: { x: -60, y: 10 } },
    ]);
  });

  it('Lane: with no human in sight it defends the worst lane alone', () => {
    const { state, add, rover, decide } = setUp({ x: 100, y: 30 });
    state.hordes.add({
      id: 'horde-1',
      team: 'light',
      weightClass: 'light',
      lane: 'lane-1',
      formationId: 'ranks',
      memberIds: [add('light', 5, 5, 'light-mob')],
      progress: 160,
    });

    expect(decide().commands).toEqual([
      { type: 'move', actorId: rover, direction: { x: 0, y: 10 } },
    ]);
  });

  it('Lane: with no pressure and no human it goes to the middle lane', () => {
    // Two lanes: the middle is index 1, lane-1 along y 40; its point nearest (100, 30) is (100, 40).
    const { rover, decide } = setUp({ x: 100, y: 30 });

    expect(decide().commands).toEqual([
      { type: 'move', actorId: rover, direction: { x: 0, y: 10 } },
    ]);
  });

  it('treats a Legend a controller drives as a bot, not the human', () => {
    // 27 m away: inside the 30 m hunt radius, outside the 24 m engage radius (DEC-323 (2)).
    const human = setUp();
    const target = human.add('light', 127, 30);
    human.hurt(target, 0.5);
    expect(human.decide().commands).toContainEqual({
      type: 'attack-target',
      actorId: human.rover,
      targetId: target,
    });

    const bot = setUp();
    const driven = bot.add('light', 127, 30);
    bot.hurt(driven, 0.5);
    bot.state.ai.set(driven, {
      controllerId: 'bot-legend',
      profileId: 'normal',
      memory: {},
      rngState: RNG,
    });
    expect(bot.decide().commands.some(({ type }) => type === 'attack-target')).toBe(false);
    expect(controller.hasProfile('rover')).toBe(true);
    expect(controller.hasProfile('nightmare')).toBe(false);
  });
});
