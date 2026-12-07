import type { Team } from '../teams/teams.types';
import type { HealingZone } from './HealingZones.types';

/** A quiet friendly structure's bonus per tick and the ground it covers. */
export type BonusZone = {
  readonly team: Team | undefined;
  readonly bonusPerTick: number;
  readonly zone: HealingZone;
};

/** How one unit heals: its delay in ticks, its rate per tick, and whether zone bonuses add. */
export type HealRule = {
  readonly delayTicks: number;
  readonly healthFractionPerTick: number;
  readonly hasStructureBonus: boolean;
};
