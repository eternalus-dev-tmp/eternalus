import { Transform } from '../../components/Transform';
import type { GameState } from '../../state/GameState';
import { sqrt } from '../../utils/deterministicMath';
import { distanceSquaredToRect } from '../../utils/geometry';
import type { Invariant, Violation } from '../Invariant.types';
import type { SovereignRoomTolerances } from './SovereignInRoomInvariant.types';

/**
 * `sovereign-in-room` (architecture 15 §3, 11 §4.8, DEC-72, DEC-484, DEC-486): the centre of every
 * living Sovereign that a Sovereign AI drives stands in its throne room's box, plus its profile's
 * `roomTolerance` (one decision's walk). A Sovereign with no throne room, or with no brain on a
 * Sovereign profile, is skipped: nothing keeps it in a room.
 */
export class SovereignInRoomInvariant implements Invariant {
  public readonly id = 'sovereign-in-room';

  public readonly severity = 'error';

  public readonly cadence = 'periodic';

  /** @param profiles - Every Sovereign AI profile by id, for its `roomTolerance` (content). */
  public constructor(private readonly profiles: SovereignRoomTolerances) {}

  /** Flags each living Sovereign whose centre is farther past its room's box than it allows. */
  public check(state: GameState): readonly Violation[] {
    const violations: Violation[] = [];
    state.entities.forEach((entity) => {
      const room = state.entities.throneRoomOf(entity.id);
      const brain = state.ai.get(entity.id);
      const profile =
        brain?.controllerId === 'sovereign' ? this.profiles[brain.profileId] : undefined;
      const position = entity.findComponent(Transform)?.position;
      if (
        room === undefined ||
        profile === undefined ||
        position === undefined ||
        !state.entities.isAlive(entity.id)
      ) {
        return;
      }
      const beyond = sqrt(distanceSquaredToRect(position, room.bounds));
      if (beyond > profile.roomTolerance) {
        violations.push({
          invariantId: this.id,
          severity: this.severity,
          message: `Sovereign "${entity.id}" is ${beyond.toFixed(2)} past its throne room; it may be ${String(profile.roomTolerance)}.`,
          entityId: entity.id,
          details: { beyond, allowed: profile.roomTolerance },
        });
      }
    });
    return violations;
  }
}
