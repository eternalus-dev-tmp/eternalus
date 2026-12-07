import type { EntityId, Snapshot, Team } from '@eternalus/core';

import type { VisibilityRule } from './views/EntityLayer.types';

/**
 * Who watches the match on this screen: the player's Legend and its team, the side whose units are
 * allies here. `null` player is sim mode (no human plays). The rules that depend on the viewer read
 * it: `HealthBarVisibility` (which bars are allies') and `visibilityOf` (what a hidden unit shows).
 */
export class Viewer {
  private side: Team | null = null;

  /**
   * @param player - The player's Legend: the snapshot's human, or in an online Duel the Legend
   *   the server named (`match.humanLegendId` is only the `playerTeam` seat there, ADR 0016).
   */
  public constructor(private player: EntityId | null) {}

  /** The player's Legend, as the last `observe` named it (sim mode moves it). */
  public get playerId(): EntityId | null {
    return this.player;
  }

  /**
   * The player's team, from the first snapshot that has the player; kept after the player dies
   * (a dead player is no longer in the snapshot, and its team never changes). `null` until then.
   */
  public get team(): Team | null {
    return this.side;
  }

  /**
   * Takes the current player (`Match.playerId`, which follows the snapshot) and reads its team from
   * `snapshot` until the team is known. Call it with every snapshot.
   */
  public observe(snapshot: Snapshot, playerId: EntityId | null = this.player): void {
    this.player = playerId;
    this.side ??= snapshot.entities.find(({ id }) => id === this.player)?.team ?? null;
  }

  /**
   * How `entity` is drawn (DEC-266): a hidden (Veiled) unit of the viewer's team is `faded`, every
   * other hidden unit `hidden` (not drawn at all), including while the player's team is not known
   * yet, so nothing leaks. In sim mode every hidden unit is `faded`.
   */
  public readonly visibilityOf: VisibilityRule = (entity) => {
    if (entity.isHidden !== true) {
      return 'shown';
    }
    const isOwnSide = this.side !== null && entity.team === this.side;
    return this.playerId === null || isOwnSide ? 'faded' : 'hidden';
  };
}
