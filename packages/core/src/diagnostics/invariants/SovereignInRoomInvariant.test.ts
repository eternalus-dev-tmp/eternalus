import { describe, expect, it } from 'vitest';

import { Health } from '../../components/Health';
import { Transform } from '../../components/Transform';
import { createDefaultGameConfig } from '../../config/defaultGameConfig';
import { MONARCH_PROFILE, SOVEREIGN_PROFILES } from '../../content/ai/sovereigns/sovereignProfiles';
import { loadDefaultContent } from '../../content/loadDefaultContent';
import { createDefaultEntityRegistry } from '../../entities/defaultEntityRegistry';
import { EntityFactory } from '../../entities/EntityFactory';
import type { Brain } from '../../state/AiState.types';
import { GameState } from '../../state/GameState';
import { SovereignInRoomInvariant } from './SovereignInRoomInvariant';

const THRONE = { x: 100, y: 30 };
/** The light throne room's shape: the throne point 1.5 m inside the east edge (DEC-461). */
const ROOM = { x: THRONE.x - 23.5, y: THRONE.y - 21, width: 25, height: 42 };
const EAST = ROOM.x + ROOM.width;
const TOLERANCE = MONARCH_PROFILE.roomTolerance;
const BRAIN: Brain = {
  controllerId: 'sovereign',
  profileId: MONARCH_PROFILE.id,
  memory: {},
  rngState: { seed: 1, words: [1, 2, 3, 4] as const },
};

/** A light Monarch on its throne with the room `ROOM` (none with `hasRoom` false) and a brain. */
const setUp = (hasRoom = true, brain: Brain | null = BRAIN) => {
  const state = new GameState(createDefaultGameConfig(), 1);
  const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
  const king = factory.create('monarch', 'monarch', {
    team: 'light',
    position: THRONE,
    ...(hasRoom && { throneRoom: ROOM }),
  });
  state.entities.add(king);
  if (brain !== null) state.ai.set(king.id, brain);
  const moveTo = (x: number, y = THRONE.y): void => {
    king.getComponent(Transform).moveTo({ x, y });
  };
  return { state, king, moveTo };
};

const invariant = new SovereignInRoomInvariant(SOVEREIGN_PROFILES);

describe('SovereignInRoomInvariant (DEC-486)', () => {
  it('holds for a King in his room, on its edge, and one tolerance past it', () => {
    const { state, moveTo } = setUp();
    expect(invariant.check(state)).toEqual([]);

    moveTo(EAST);
    expect(invariant.check(state)).toEqual([]);

    moveTo(EAST + TOLERANCE);
    expect(invariant.check(state)).toEqual([]);
  });

  it('flags a King dragged past his room by more than his tolerance (injected)', () => {
    const { state, king, moveTo } = setUp();

    moveTo(EAST + TOLERANCE + 0.5);

    expect(invariant.check(state)).toEqual([
      expect.objectContaining({
        invariantId: 'sovereign-in-room',
        severity: 'error',
        entityId: king.id,
        details: { beyond: TOLERANCE + 0.5, allowed: TOLERANCE },
      }),
    ]);
  });

  it('skips a King with no throne room, one with no Sovereign brain, and a dead one', () => {
    const noRoom = setUp(false);
    noRoom.moveTo(EAST + 10);
    const noBrain = setUp(true, null);
    noBrain.moveTo(EAST + 10);
    const otherBrain = setUp(true, { ...BRAIN, controllerId: 'guard', profileId: 'light-guard' });
    otherBrain.moveTo(EAST + 10);
    const dead = setUp();
    dead.moveTo(EAST + 10);
    const health = dead.king.getComponent(Health);
    health.applyDamage(health.current);

    expect(health.isDead).toBe(true);
    for (const { state } of [noRoom, noBrain, otherBrain, dead]) {
      expect(invariant.check(state)).toEqual([]);
    }
  });
});
