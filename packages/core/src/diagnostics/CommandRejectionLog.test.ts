import { describe, expect, it } from 'vitest';

import { CommandRejectionLog } from './CommandRejectionLog';
import { MemoryLogger } from './MemoryLogger';

describe('CommandRejectionLog', () => {
  it('logs each rejection that is not match-ended at INFO with its tick, and only the first match-ended one (HC-S9)', () => {
    const logger = new MemoryLogger();
    const log = new CommandRejectionLog(logger);

    log.record({ command: { type: 'move' }, reason: 'not-supported' }, 3);
    log.record({ command: { type: 'move' }, reason: 'match-ended' }, 4);
    log.record({ command: { type: 'dev-spawn' }, reason: 'match-ended' }, 5);
    log.record({ command: { type: 'move' }, reason: 'not-supported' }, 6);

    expect(
      logger.records.map(({ severityText, scope, body, tick }) => ({
        severityText,
        scope,
        body,
        tick,
      })),
    ).toEqual([
      {
        severityText: 'INFO',
        scope: 'core.commands',
        body: 'Rejected move: not-supported',
        tick: 3,
      },
      { severityText: 'INFO', scope: 'core.commands', body: 'Rejected move: match-ended', tick: 4 },
      {
        severityText: 'INFO',
        scope: 'core.commands',
        body: 'Rejected move: not-supported',
        tick: 6,
      },
    ]);
    expect(logger.records[0]?.attributes).toEqual({ commandType: 'move', reason: 'not-supported' });
  });
});
