import type { Team } from '../teams/teams.types';
import type { EntityId } from './EntityStore.types';
import type { LeashArea } from './guardLeashArea.types';

/**
 * One guard post of a structure, camp or capture point (architecture 18 §7, §7.1): where the
 * guard stands, how far it may chase, and who holds the post now. `SpawnSystem` fills and refills posts; `GuardController`,
 * `PathingSystem` and `GuardWithinLeashInvariant` read them.
 */
export type GuardSlot = {
  readonly id: string;
  readonly homeId: EntityId;
  /**
   * The guard's team: the home's; `neutral` for a camp; for a capture point's defenders, the
   * point's owner when they were called (`neutral` while it had none).
   */
  readonly team: Team;
  readonly mobId: string;
  /**
   * The guard plan this post belongs to, by its key in the plans (`GUARD_PLANS`); absent for a
   * checkpoint defender's post, which has no plan of its home.
   */
  readonly planId?: string;
  /** The guard plan row this post belongs to, and its place in that row. */
  readonly row: number;
  readonly indexInRow: number;
  readonly postX: number;
  readonly postY: number;
  /**
   * The point the posts ring and the guard faces out from (`guardOutward`): the home's centre, or
   * the throne point, which is not the throne room's centre. The leash is not measured from it.
   */
  readonly homeX: number;
  readonly homeY: number;
  /**
   * The area the guard stays in (DEC-461, DEC-486): the only home of its leash geometry, read
   * through `state/guardLeashArea.ts`.
   */
  readonly leash: LeashArea;
  readonly leashTolerance: number;
  readonly respawnTicks: number;
  /**
   * The capture-point checkpoint whose defenders hold this post (07 §7, DEC-257); absent for a
   * post of the home's own guard plan.
   */
  readonly checkpoint?: number;
  /**
   * The defender set this post belongs to: one per reached checkpoint (`checkpoint-reached`), as
   * a checkpoint can be reached again after its point changes owner. Absent with `checkpoint`.
   */
  readonly defenceId?: string;
  /** Whether the post's guard levels and is rallied (its plan's `canLevel`, 18 MS-16). */
  readonly canLevel: boolean;
  /** The guard holding the post, or `null` while it waits to respawn. */
  readonly guardId: EntityId | null;
  /**
   * The first tick an empty post may be filled; `null` while it waits for the rest of its group
   * (a `group` plan, 18 §7.1), whose last loss sets it.
   */
  readonly respawnAtTick: number | null;
};
