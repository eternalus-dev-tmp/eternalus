import type { GameState } from '../../state/GameState';
import { isPlayableTeam } from '../../teams/playableTeams';
import type { PlayableTeam } from '../../teams/teams.types';
import type { Invariant, Violation } from '../Invariant.types';

/**
 * Detects duplicate Sovereigns before they can create conflicting match objectives: a playable team
 * has at most one Sovereign in the entity store. It does not check that no Sovereign spawns after
 * its team lost one (game-loop plan §4.3): a dead Sovereign counts only while its body stays in the
 * store.
 */
export class OneSovereignPerTeamInvariant implements Invariant {
  public readonly id = 'one-sovereign-per-team';
  public readonly severity = 'error';
  public readonly cadence = 'periodic';

  /** Flags every Sovereign after the first for a playable team. */
  public check(state: GameState): readonly Violation[] {
    const seen = new Set<PlayableTeam>();
    const violations: Violation[] = [];
    state.entities.forEach((entity) => {
      if (entity.family !== 'sovereign') return;
      const team = state.entities.teamOf(entity.id);
      if (!isPlayableTeam(team)) return;
      if (seen.has(team)) {
        violations.push({
          invariantId: this.id,
          severity: this.severity,
          message: `Team "${team}" has more than one Sovereign.`,
          entityId: entity.id,
          details: { team },
        });
      }
      seen.add(team);
    });
    return violations;
  }
}
