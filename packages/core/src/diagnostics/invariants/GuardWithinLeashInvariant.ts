import { Transform } from '../../components/Transform';
import type { GameState } from '../../state/GameState';
import { isInLeash, leashLimit, pastHomeEdge } from '../../state/guardLeashArea';
import type { Invariant, Violation } from '../Invariant.types';

/**
 * `guard-within-leash` (architecture 15 §3, 18 §7): every living guard (tower guard, camp mob or
 * zone guard) stands within its guard plan's `leashRadius`, plus the post's `leashTolerance` (the
 * distance it can cover between two decisions plus the farthest it stands from a target in reach),
 * of its plan's anchor edge (`GUARD_POST_ANCHORS`, `pastHomeEdge`): its home's collider edge, a
 * zone's anchor (radius 0), or the edge of the Sovereign's throne room box for a plan anchored on
 * the King (DEC-454, DEC-461).
 */
export class GuardWithinLeashInvariant implements Invariant {
  public readonly id = 'guard-within-leash';

  public readonly severity = 'error';

  public readonly cadence = 'periodic';

  /** Flags each living guard farther from its post's anchor than its leash allows. */
  public check(state: GameState): readonly Violation[] {
    const violations: Violation[] = [];
    state.guards.forEach((post) => {
      const guardId = post.guardId;
      const position =
        guardId === null
          ? undefined
          : state.entities.get(guardId)?.findComponent(Transform)?.position;
      if (
        guardId === null ||
        position === undefined ||
        !state.entities.isAlive(guardId) ||
        isInLeash(post.leash, position, post.leashTolerance)
      ) {
        return;
      }
      const beyond = pastHomeEdge(post.leash, position);
      const allowed = leashLimit(post.leash, post.leashTolerance);
      violations.push({
        invariantId: this.id,
        severity: this.severity,
        message: `Guard "${guardId}" is ${beyond.toFixed(2)} past the edge of "${post.homeId}"; its leash allows ${String(allowed)}.`,
        entityId: guardId,
        details: { homeId: post.homeId, beyond, allowed },
      });
    });
    return violations;
  }
}
