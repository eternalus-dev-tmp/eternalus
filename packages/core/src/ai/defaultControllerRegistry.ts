import type {
  BossProfileDefinition,
  ControllerId,
  SovereignProfileDefinition,
} from '../content/ai/ai.types';
import { BossController } from './BossController';
import { BotLegendController } from './BotLegendController';
import type { BotLegendControllerContent } from './BotLegendController.types';
import type { Controller } from './Controller.types';
import { GuardController } from './GuardController';
import type { LeashControllerContent } from './LeashBehaviour.types';
import { MinionController } from './MinionController';
import { RoverController } from './RoverController';
import type { RoverControllerContent } from './RoverController.types';
import { SovereignController } from './SovereignController';

/** Every controller by id (architecture 11 §2); an id with no controller yet is absent. */
export type ControllerRegistry = Readonly<Partial<Record<ControllerId, Controller>>>;

/**
 * The controller registry: one line per controller (architecture 02 §9).
 *
 * @param content - What each controller reads besides the state, injected by `Simulation`.
 * @remarks ponytail: partial until every id has a controller; it becomes total (`Record`, so a
 * missing id does not compile) once the last one lands.
 */
export const createDefaultControllerRegistry = (content: {
  /** The leashed mobs' content: minions and guards each accept only their own aggro profiles. */
  readonly leash: LeashControllerContent;
  readonly botLegend: BotLegendControllerContent;
  readonly rover: RoverControllerContent;
  /** Every boss profile by id. */
  readonly bosses: Readonly<Record<string, BossProfileDefinition>>;
  /** Every Sovereign profile by id (DEC-72). */
  readonly sovereigns: Readonly<Record<string, SovereignProfileDefinition>>;
}): ControllerRegistry => ({
  minion: new MinionController(content.leash),
  guard: new GuardController(content.leash),
  'bot-legend': new BotLegendController(content.botLegend),
  rover: new RoverController(content.rover),
  boss: new BossController(content.bosses),
  sovereign: new SovereignController(content.sovereigns),
});
