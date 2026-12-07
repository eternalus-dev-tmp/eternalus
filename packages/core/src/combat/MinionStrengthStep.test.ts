import { describe, expect, it } from 'vitest';

import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { MINION_STRENGTH } from '../content/mobs/minionModifiers';
import { loadWeapons } from '../content/weapons/loadWeapons';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { GameState } from '../state/GameState';
import { MinionStrengthStep } from './MinionStrengthStep';
import type { LaneProgressOf } from './MinionStrengthStep.types';

/** The shipped curve with `balancing.md`'s 0.75 floor, so the far end shows the clamp. */
const CURVE = { ...MINION_STRENGTH, min: 0.75 };

/**
 * A light minion in a light horde on lane-0 (160 m from x 20 to x 180), a Warrior, and lane
 * progress along the lane polyline (`LaneRoutes.progress`).
 */
const setUp = () => {
  const world = matchWorldOf(TWO_LANE_MAP);
  const state = new GameState(createDefaultGameConfig(), 1, world);
  const polyline: LaneProgressOf = (laneId, team, position) =>
    world.routes.progress(laneId, team, position);
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(30),
    undefined,
    { weapons: loadWeapons(30) },
  );
  const minion = factory.create('light-mob', 'light-minion', {
    team: 'light',
    position: { x: 20, y: 20 },
  });
  const legend = factory.create('warrior', 'warrior', { team: 'dark', position: { x: 0, y: 0 } });
  state.entities.add(minion);
  state.entities.add(legend);
  state.hordes.add({
    id: 'horde-1',
    team: 'light',
    weightClass: 'light',
    lane: 'lane-0',
    formationId: 'ranks',
    memberIds: [minion.id],
    progress: 0,
  });
  const walk = (x: number) => {
    minion.getComponent(Transform).moveTo({ x, y: 20 });
  };
  return { state, minion: minion.id, legend: legend.id, walk, polyline };
};

describe('MinionStrengthStep', () => {
  it('follows m(t) = clamp(1 + k(1 − 2t)): 1.5 at home, 1 mid-lane, clamped at the far end', () => {
    const { state, minion, legend, walk, polyline } = setUp();
    const step = new MinionStrengthStep(CURVE, polyline);
    const hit = (from: string, to: string) =>
      step.adjust(
        {
          targetId: to,
          amount: 100,
          source: { attackerId: from, kind: 'weapon', definitionId: 'x' },
        },
        state,
      );

    expect(hit(minion, legend)).toBeCloseTo(150);
    expect(hit(legend, minion)).toBeCloseTo(100 / 1.5);
    walk(60);
    expect(hit(minion, legend)).toBeCloseTo(125);
    walk(100);
    expect(hit(minion, legend)).toBeCloseTo(100);
    walk(180);
    expect(hit(minion, legend)).toBeCloseTo(75);
  });

  it('never goes below base stats with the shipped curve (DISC-24), and leaves Legends at 1', () => {
    const { state, minion, legend, walk, polyline } = setUp();
    const step = new MinionStrengthStep(MINION_STRENGTH, polyline);
    walk(180);

    expect(
      step.adjust(
        {
          targetId: legend,
          amount: 100,
          source: { attackerId: minion, kind: 'weapon', definitionId: 'x' },
        },
        state,
      ),
    ).toBeCloseTo(100);
    expect(
      step.adjust(
        {
          targetId: legend,
          amount: 40,
          source: { attackerId: null, kind: 'status', definitionId: 'x' },
        },
        state,
      ),
    ).toBe(40);
  });

  it('moves the base-stat point toward the enemy per tower the enemy lost (DISC-24), capped', () => {
    const { state, minion, legend, walk, polyline } = setUp();
    const step = new MinionStrengthStep(MINION_STRENGTH, polyline);
    const hit = () =>
      step.adjust(
        {
          targetId: legend,
          amount: 100,
          source: { attackerId: minion, kind: 'weapon', definitionId: 'x' },
        },
        state,
      );
    walk(100);

    // Its own losses never shift its point: still base stats at mid-lane.
    state.recordTowerLost('light', 'lane-0');
    state.recordTowerLost('light', 'lane-0');
    expect(hit()).toBeCloseTo(100);
    // A loss on another lane changes nothing here.
    for (let loss = 0; loss < 3; loss += 1) {
      state.recordTowerLost('dark', 'lane-1');
    }
    expect(hit()).toBeCloseTo(100);
    // One dark loss: the base-stat point moves to 0.6, so mid-lane is 1 + 0.5 · (1 − 0.5 / 0.6).
    state.recordTowerLost('dark', 'lane-0');
    expect(hit()).toBeCloseTo(100 * (1 + 0.5 * (1 - 0.5 / 0.6)));
    // Home strength does not change.
    walk(20);
    expect(hit()).toBeCloseTo(150);
    // Nine losses would pass the cap: the point stops at maxBasePoint (0.9).
    for (let loss = 1; loss < 9; loss += 1) {
      state.recordTowerLost('dark', 'lane-0');
    }
    walk(100);
    expect(hit()).toBeCloseTo(100 * (1 + 0.5 * (1 - 0.5 / 0.9)));
  });

  it('refuses a base-stat point outside the lane', () => {
    const progressOf: LaneProgressOf = () => null;
    expect(() => new MinionStrengthStep({ ...MINION_STRENGTH, basePoint: 0 }, progressOf)).toThrow(
      'basePoint',
    );
    expect(
      () => new MinionStrengthStep({ ...MINION_STRENGTH, maxBasePoint: 0.4 }, progressOf),
    ).toThrow('basePoint');
  });

  it('is 1 for a hit between units outside any horde', () => {
    const state = new GameState(createDefaultGameConfig(), 1);
    const step = new MinionStrengthStep(CURVE, () => null);

    expect(
      step.adjust(
        {
          targetId: 'a',
          amount: 10,
          source: { attackerId: 'b', kind: 'weapon', definitionId: 'x' },
        },
        state,
      ),
    ).toBe(10);
  });

  it('reads t from the injected lane progress, and is 1 where it cannot say (DEC-384)', () => {
    const { state, minion, legend, walk } = setUp();
    let reported: number | null = 0.5;
    const step = new MinionStrengthStep(CURVE, (laneId, team) =>
      laneId === 'lane-0' && team === 'light' ? reported : null,
    );
    const dealt = () =>
      step.adjust(
        {
          targetId: legend,
          amount: 100,
          source: { attackerId: minion, kind: 'weapon', definitionId: 'x' },
        },
        state,
      );
    walk(20);
    expect(dealt()).toBeCloseTo(100);
    reported = 0;
    walk(100);
    expect(dealt()).toBeCloseTo(150);
    // At home the polyline would say 0 (1.5); the step has no polyline of its own any more.
    reported = null;
    walk(20);
    expect(dealt()).toBeCloseTo(100);
  });
});
