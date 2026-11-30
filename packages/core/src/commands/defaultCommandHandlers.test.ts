import { describe, expect, it } from 'vitest';

import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { ContentCatalogue } from '../content/ContentCatalogue';
import { EntityFactory } from '../entities/EntityFactory';
import { EntityRegistry } from '../entities/EntityRegistry';
import { GameState } from '../state/GameState';
import { applyCommand } from './applyCommand';
import type { Command } from './Command.types';
import type { CommandHandlers } from './CommandHandler.types';
import { createDefaultCommandHandlers } from './defaultCommandHandlers';
import { UnsupportedCommandHandler } from './handlers/UnsupportedCommandHandler';

const CAST: Command<'cast-ability'> = {
  type: 'cast-ability',
  actorId: 'entity-1',
  slot: 'ability-1',
  aim: { point: { x: 1, y: 1 }, targetId: null },
};

const NOT_YET_SUPPORTED: readonly Command[] = [
  {
    type: 'intent',
    actorId: 'entity-1',
    intent: { move: { x: 1, y: 0 }, aim: null, triggered: ['ability-2'] },
  },
];

const TEST_CONTROLLER = { controllerId: 'rover', profileId: 'rover', memory: {} } as const;

const rejectionsOf = (command: Command, handlers: CommandHandlers): string[] => {
  const state = new GameState(createDefaultGameConfig(), 1);
  const reasons: string[] = [];
  state.events.on('command-rejected', ({ reason }) => reasons.push(reason));
  applyCommand(command, handlers, {
    state,
    factory: new EntityFactory(new EntityRegistry(), new ContentCatalogue([])),
  });
  return reasons;
};

describe('createDefaultCommandHandlers', () => {
  it('routes cast-ability through the injected cast check and announces its reason', () => {
    const asked: unknown[] = [];
    const handlers = createDefaultCommandHandlers({
      rover: TEST_CONTROLLER,
      cast: {
        blockedBy: (_state, actorId, slot, aim) => {
          asked.push({ actorId, slot, aim });
          return 'on-cooldown';
        },
      },
      player: 'player',
      missingRole: () => TEST_CONTROLLER,
      pickedBot: () => undefined,
      bossTelegraphTicks: {},
    });

    expect(rejectionsOf(CAST, handlers)).toEqual(['on-cooldown']);
    expect(asked).toEqual([{ actorId: 'entity-1', slot: 'ability-1', aim: CAST.aim }]);
  });

  it('routes attack-aim to its handler, which rejects an unknown actor (DEC-184)', () => {
    const handlers = createDefaultCommandHandlers({
      rover: TEST_CONTROLLER,
      cast: { blockedBy: () => null },
      player: 'player',
      missingRole: () => TEST_CONTROLLER,
      pickedBot: () => undefined,
      bossTelegraphTicks: {},
    });

    expect(
      rejectionsOf(
        { type: 'attack-aim', actorId: 'entity-404', aim: { x: 1, y: 1 }, mode: 'melee' },
        handlers,
      ),
    ).toEqual(['unknown-entity']);
  });

  it.each(NOT_YET_SUPPORTED)(
    'rejects $type as not supported until its system exists',
    (command) => {
      const handlers = createDefaultCommandHandlers({
        rover: TEST_CONTROLLER,
        cast: { blockedBy: () => null },
        player: 'player',
        missingRole: () => TEST_CONTROLLER,
        pickedBot: () => undefined,
        bossTelegraphTicks: {},
      });
      expect(rejectionsOf(command, handlers)).toEqual(['not-supported']);
    },
  );

  it('does not compile without a handler for every command type', () => {
    const unsupported = new UnsupportedCommandHandler();
    // @ts-expect-error -- 'move' has no handler, so this is not a complete registry.
    const handlers: CommandHandlers = {
      stop: unsupported,
      'attack-target': unsupported,
      'attack-aim': unsupported,
      'cast-ability': unsupported,
      intent: unsupported,
      'dev-spawn': unsupported,
      'dev-remove-entity': unsupported,
      'dev-remove-legend': unsupported,
      'dev-set-controller': unsupported,
    };
    expect(Object.keys(handlers)).not.toContain('move');
  });
});
