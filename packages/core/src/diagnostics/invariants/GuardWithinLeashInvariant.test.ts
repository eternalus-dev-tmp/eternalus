import { describe, expect, it } from 'vitest';

import { Transform } from '../../components/Transform';
import { createDefaultGameConfig } from '../../config/defaultGameConfig';
import { loadDefaultContent } from '../../content/loadDefaultContent';
import { createDefaultEntityRegistry } from '../../entities/defaultEntityRegistry';
import { EntityFactory } from '../../entities/EntityFactory';
import { GameState } from '../../state/GameState';
import { pointRect } from '../../utils/geometry';
import { GuardWithinLeashInvariant } from './GuardWithinLeashInvariant';

const setUp = () => {
  const state = new GameState(createDefaultGameConfig(), 1);
  const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
  const guard = factory.create('light-mob', 'light-guard', {
    team: 'light',
    position: { x: 16, y: 0 },
  });
  state.entities.add(guard);
  // A home of radius 14 at the origin, leash 8 plus tolerance 2: the guard may stand up to 24 out.
  state.guards.add({
    id: 'entity-0:0',
    homeId: 'entity-0',
    team: 'light',
    mobId: 'light-guard',
    row: 0,
    indexInRow: 0,
    postX: 16,
    postY: 0,
    homeX: 0,
    homeY: 0,
    homeBox: pointRect({ x: 0, y: 0 }),
    homeRadius: 14,
    leashRadius: 8,
    leashTolerance: 2,
    respawnTicks: 3600,
    canLevel: false,
  });
  state.guards.fill(0, guard.id);
  return { state, guard };
};

const invariant = new GuardWithinLeashInvariant();

describe('GuardWithinLeashInvariant', () => {
  it('holds for a guard at its post and one at the edge of its leash', () => {
    const { state, guard } = setUp();
    expect(invariant.check(state)).toEqual([]);

    guard.getComponent(Transform).moveBy({ x: 8, y: 0 });
    expect(invariant.check(state)).toEqual([]);
  });

  it('flags a guard dragged past its leash (injected)', () => {
    const { state, guard } = setUp();

    guard.getComponent(Transform).moveBy({ x: 9, y: 0 });

    expect(invariant.check(state)).toEqual([
      expect.objectContaining({
        invariantId: 'guard-within-leash',
        entityId: guard.id,
        details: { homeId: 'entity-0', beyond: 11, allowed: 10 },
      }),
    ]);
  });

  it('measures a throne-room post from the edge of its box: it fires 5.6 m past it, not 5.4 m (DEC-461)', () => {
    const state = new GameState(createDefaultGameConfig(), 1);
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const guard = factory.create('light-mob', 'light-guard', {
      team: 'light',
      position: { x: 20, y: 21 },
    });
    state.entities.add(guard);
    // The room's box is the leash (home radius 0, leash 0), plus a tolerance of 5.5.
    state.guards.add({
      id: 'entity-0:throne-room:0',
      homeId: 'entity-0',
      team: 'light',
      mobId: 'light-guard',
      row: 0,
      indexInRow: 0,
      postX: 20,
      postY: 21,
      homeX: 23.5,
      homeY: 21,
      homeBox: { x: 0, y: 0, width: 25, height: 42 },
      homeRadius: 0,
      leashRadius: 0,
      leashTolerance: 5.5,
      respawnTicks: 3600,
      canLevel: false,
    });
    state.guards.fill(0, guard.id);
    const transform = guard.getComponent(Transform);

    transform.moveTo({ x: 12, y: 42 + 5.4 });
    expect(invariant.check(state)).toEqual([]);
    transform.moveTo({ x: 25 + 5.6, y: 21 });
    const violations = invariant.check(state);
    expect(violations).toHaveLength(1);
    expect(violations[0]?.entityId).toBe(guard.id);
    expect(violations[0]?.details.allowed).toBe(5.5);
    expect(violations[0]?.details.beyond).toBeCloseTo(5.6, 9);
  });

  it('covers a neutral camp mob too (18 §7.1)', () => {
    const state = new GameState(createDefaultGameConfig(), 1);
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const mob = factory.create('light-mob', 'light-camp-mob', {
      team: 'neutral',
      position: { x: 10, y: 0 },
    });
    state.entities.add(mob);
    state.guards.add({
      id: 'camp:0',
      homeId: 'camp',
      team: 'neutral',
      mobId: 'light-camp-mob',
      row: 0,
      indexInRow: 0,
      postX: 3,
      postY: 0,
      homeX: 0,
      homeY: 0,
      homeBox: pointRect({ x: 0, y: 0 }),
      homeRadius: 1,
      leashRadius: 6,
      leashTolerance: 2,
      respawnTicks: 3600,
      canLevel: false,
    });
    state.guards.fill(0, mob.id);

    expect(invariant.check(state)).toEqual([
      expect.objectContaining({
        entityId: mob.id,
        details: { homeId: 'camp', beyond: 9, allowed: 8 },
      }),
    ]);
  });
});
