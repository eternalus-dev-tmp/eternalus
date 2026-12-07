import { TeamMembership } from '../components/TeamMembership';
import type { GameState } from '../state/GameState';
import type { GuardSlot } from '../state/GuardStore.types';
import type { GuardRespawnRule } from './GuardRoster.types';

/**
 * The `group` respawn (forest camps, 18 §7.1): an emptied post has no respawn time while another
 * post of its plan still holds a guard. When the plan's last guard is lost, every post of the plan
 * comes back `respawn.ticks` later, together. The group is the posts of its plan
 * (`GuardSlot.planId`): the posts of another plan on the same home (DEC-454) and a capture point's
 * checkpoint defenders (`GuardSlot.checkpoint`) are not in it (18 §7.1). The home is announced
 * with `camp-cleared`, naming whoever killed that last guard and their team, when no `group` plan
 * of the home holds a guard at that moment (a refilled group counts; DEC-480 (7)(d)).
 */
export class GroupGuardRespawn implements GuardRespawnRule {
  /**
   * @param isGroupPlan - Whether the plan with this id respawns as a group (its `respawn.kind`).
   */
  public constructor(private readonly isGroupPlan: (planId: string) => boolean) {}

  /**
   * Empties the post; if it was its plan's last guard, starts the group's timer, and if no other
   * group of its home holds a guard, announces the home cleared.
   */
  public release(state: GameState, index: number, slot: GuardSlot): void {
    state.guards.vacate(index, null);
    let heldInPlan = 0;
    let heldInHome = 0;
    state.guards.forEach((post) => {
      if (post.guardId === null || !this.isHomeGroupPost(post, slot)) return;
      heldInHome += 1;
      heldInPlan += post.planId === slot.planId ? 1 : 0;
    });
    if (heldInPlan > 0) {
      return;
    }
    const respawnAtTick = state.tick + slot.respawnTicks;
    state.guards.forEach((post, at) => {
      if (GroupGuardRespawn.isGroupPost(post, slot)) {
        state.guards.vacate(at, respawnAtTick);
      }
    });
    if (heldInHome > 0) {
      return;
    }
    const killerId =
      (slot.guardId === null ? undefined : state.killerOf(slot.guardId))?.attackerId ?? null;
    // A killer whose team cannot be read is not named: both or neither. A Legend waiting to
    // respawn (DEC-295) is out of the store but keeps its team.
    const team =
      killerId === null
        ? null
        : (state.entities.teamOf(killerId) ??
          state.respawns.legendOf(killerId)?.findComponent(TeamMembership)?.team ??
          null);
    state.events.emit('camp-cleared', {
      entityId: slot.homeId,
      team,
      killerId: team === null ? null : killerId,
    });
  }

  /** Whether `post` is a post of a `group` plan of `slot`'s home, not a checkpoint defender's. */
  private isHomeGroupPost(post: GuardSlot, slot: GuardSlot): boolean {
    return (
      post.homeId === slot.homeId &&
      post.checkpoint === slot.checkpoint &&
      post.planId !== undefined &&
      this.isGroupPlan(post.planId)
    );
  }

  /** Whether `post` is in `slot`'s group: a post of the same home and the same plan. */
  private static isGroupPost(post: GuardSlot, slot: GuardSlot): boolean {
    return (
      post.homeId === slot.homeId &&
      post.planId === slot.planId &&
      post.checkpoint === slot.checkpoint
    );
  }
}
