import type { ContentCatalogue } from '../content/ContentCatalogue';
import type { ObstacleDefinition } from '../content/obstacles/obstacles.types';
import type {
  AuthoredGuardPlan,
  StructureDefinition,
} from '../content/structures/structures.types';
import type { InvariantRunner } from '../diagnostics/InvariantRunner';
import type { EntityFactory } from '../entities/EntityFactory';
import type { MatchDirector } from '../match/MatchDirector';
import type { SpaceIndex } from '../physics/SpaceIndex';
import type { GameState } from '../state/GameState';
import type { ProgressionContent } from './ProgressionSystem.types';
import type { PlayableTeam } from '../teams/teams.types';
import type { Vec2 } from '../utils/geometry.types';
import type { System } from './System.types';

/** What the default pipeline is built from. */
export type DefaultSystemPipelineOptions = {
  /** The runner the last system checks with. */
  readonly invariants: InvariantRunner;
  /**
   * The match; its config sets the tick rate and lane structure count statuses load with, and
   * systems that listen to its events subscribe here.
   */
  readonly state: GameState;
  /** The content kills are priced and levels applied with, injected. */
  readonly progression: ProgressionContent;
  /** The match's director, built and started by `Simulation`; it runs after `DeathSystem`. */
  readonly director: Pick<MatchDirector, 'update'>;
  /**
   * The factory (and its definitions), neighbour index and AI the horde systems (architecture 11,
   * 18) need; without them nothing decides, marches, steers or spawns on lanes.
   */
  /** Where a Duel's Legends start and return to after each kill; omitted outside a Duel. */
  readonly duelStarts?: Readonly<Record<PlayableTeam, Vec2>>;
  /** Whether `SpawnSystem` runs (SCRUM-445); `true` when omitted, `false` in a Duel's arena. */
  readonly spawnsMobs?: boolean;
  readonly hordes?: {
    readonly factory: EntityFactory;
    /** The index `state.space` exposes; `null` for a match without a map. */
    readonly space: SpaceIndex | null;
    /** Runs first: the AI, which `systems/` may not import, so `Simulation` composes it. */
    readonly decide: readonly System[];
    readonly collisions?: readonly System[];
    /**
     * Each guard plan, as authored, by its home's definition id or by a plan id that names its
     * `home` (DEC-454; `loadGuardPlans` loads it); `GUARD_PLANS` when omitted.
     */
    readonly guards?: Readonly<Record<string, AuthoredGuardPlan>>;
  };
  /**
   * Where each structure's definition, and so its breakability rule and aura, is looked up;
   * `STRUCTURE_DEFINITIONS` when omitted. `Simulation` injects the one set it builds the
   * structures from.
   */
  readonly structures?: Pick<ContentCatalogue<StructureDefinition>, 'get' | 'all'>;
  /**
   * What a standing wall of a lane tower's fort becomes when its tower falls (DEC-219 (a)).
   * `Simulation` passes the definition it registers with the entity factory. Required, so a
   * match with map objects (`state.worldObjects`) can never lack it; a match without them ignores it.
   */
  readonly ruinWall: ObstacleDefinition;
  /**
   * How long an enemy hit still earns a gem kill (DEC-346): the assist window, from the scoring
   * `Simulation` loads once for the match.
   */
  readonly assistWindowTicks: number;
};
