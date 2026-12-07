import type { GameEventMap } from '../state/GameEvents.types';
import type { Logger } from './Logger.types';
import { makeLogRecord } from './makeLogRecord';

/**
 * Logs each rejected command at INFO on `core.commands`. After the match ends, every bot and human
 * command is rejected as `match-ended` through the run-on (DEC-92). Only the first of those is
 * logged, so the rejections do not flood the TRACE ring (HC-S9).
 */
export class CommandRejectionLog {
  private wasMatchEndLogged = false;

  /** @param logger - Where each logged rejection goes. */
  public constructor(private readonly logger: Logger) {}

  /** Logs `rejection` at `tick`, unless it is a `match-ended` one after the first. */
  public record({ command, reason }: GameEventMap['command-rejected'], tick: number): void {
    if (reason === 'match-ended') {
      if (this.wasMatchEndLogged) return;
      this.wasMatchEndLogged = true;
    }
    this.logger.log(
      makeLogRecord('INFO', 'core.commands', `Rejected ${command.type}: ${reason}`, {
        tick,
        event: { name: 'command-rejected', attributes: { commandType: command.type, reason } },
      }),
    );
  }
}
