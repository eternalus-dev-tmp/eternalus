import type { EntityStore } from '../state/EntityStore';
import type { Team } from '../teams/teams.types';
import { Sovereign } from './Sovereign';
import { Unit } from './Unit';

/**
 * How many of `team`'s living Units count toward `limits.maxUnitsPerTeam`: every Unit except the
 * team's Sovereign. The cap leaves the Sovereign out, so he always spawns (DEC-435). Every cap
 * check uses this count.
 */
export const cappedUnitsOf = (entities: Pick<EntityStore, 'countOnTeam'>, team: Team): number =>
  entities.countOnTeam(team, Unit) - entities.countOnTeam(team, Sovereign);
