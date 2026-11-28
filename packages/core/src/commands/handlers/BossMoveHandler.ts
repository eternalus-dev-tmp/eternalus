import type { Command, CommandRejectReason } from '../Command.types';
import type { CommandContext, CommandHandler } from '../CommandHandler.types';

/**
 * Starts a boss move (architecture 11 §4.6): only a unit whose AI profile lists the move may start
 * it: a boss, or a Sovereign with its snipe (DEC-72). The move lands its telegraph in ticks from
 * now, recorded on the unit (`BossMoveCast`) for `BossMoveSystem` to land, and `boss-telegraph`
 * announces it. A later move replaces one that has not landed.
 */
export class BossMoveHandler implements CommandHandler<'boss-move'> {
  /**
   * @param telegraphTicks - By boss or Sovereign profile id, its moves' telegraphs in ticks
   *   (`loadBossTelegraphTicks`).
   */
  public constructor(
    private readonly telegraphTicks: Readonly<Record<string, Readonly<Record<string, number>>>>,
  ) {}

  /** Validates the unit and the move, then starts the move. */
  public handle(
    { actorId, moveId }: Command<'boss-move'>,
    { state }: CommandContext,
  ): CommandRejectReason | null {
    if (!state.entities.isAlive(actorId)) {
      return 'unknown-entity';
    }
    const binding = state.entities.controllerOf(actorId);
    const ticks =
      binding === undefined ? undefined : this.telegraphTicks[binding.profileId]?.[moveId];
    if (ticks === undefined) {
      return 'unknown-definition';
    }
    state.entities.beginBossMove(actorId, moveId, state.tick + ticks);
    state.events.emit('boss-telegraph', { bossId: actorId, move: moveId });
    return null;
  }
}
