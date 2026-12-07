import { describe, expect, it } from 'vitest';

import { Transform } from '../components/Transform';
import { MONARCH_PROFILE, SOVEREIGN_PROFILES } from '../content/ai/sovereigns/sovereignProfiles';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadLevelCurves } from '../content/progression/loadLevelCurves';

import { TEST_DEBUG_CONFIG } from './InvariantRunner.constants';

import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { MATCH_PHASES, TERMINAL_MATCH_PHASES } from '../config/matchPhases';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { GameState } from '../state/GameState';
import { DefaultInvariantRunner } from './DefaultInvariantRunner';
import { InvariantRunner } from './InvariantRunner';
import { MemoryLogger } from './MemoryLogger';

describe('DefaultInvariantRunner', () => {
  it('is an InvariantRunner that passes on a clean state', () => {
    const runner = new DefaultInvariantRunner({
      debug: TEST_DEBUG_CONFIG,
      logger: new MemoryLogger(),
      curves: loadLevelCurves(),
      sovereigns: SOVEREIGN_PROFILES,
      phaseOrder: MATCH_PHASES,
      terminalPhases: TERMINAL_MATCH_PHASES,
    });

    expect(runner).toBeInstanceOf(InvariantRunner);
    expect(runner.run(new GameState(createDefaultGameConfig(), 1))).toEqual([]);
  });

  it('checks that a King stays in his throne room (sovereign-in-room, DEC-486)', () => {
    const runner = new DefaultInvariantRunner({
      // Every check, as in tests, but reported rather than thrown.
      debug: { ...TEST_DEBUG_CONFIG, throwOnViolation: false },
      logger: new MemoryLogger(),
      curves: loadLevelCurves(),
      sovereigns: SOVEREIGN_PROFILES,
      phaseOrder: MATCH_PHASES,
      terminalPhases: TERMINAL_MATCH_PHASES,
    });
    const state = new GameState(createDefaultGameConfig(), 1);
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
    const room = { x: 0, y: 0, width: 25, height: 42 };
    const king = factory.create('monarch', 'monarch', {
      team: 'light',
      position: { x: 20, y: 21 },
      throneRoom: room,
    });
    state.entities.add(king);
    state.ai.set(king.id, {
      controllerId: 'sovereign',
      profileId: MONARCH_PROFILE.id,
      memory: {},
      rngState: { seed: 1, words: [1, 2, 3, 4] as const },
    });
    king.getComponent(Transform).moveTo({ x: room.width + 5, y: 21 });

    expect(runner.run(state).map(({ invariantId }) => invariantId)).toEqual(['sovereign-in-room']);
  });
});
