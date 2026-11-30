import type { AbilityRegistry } from '../abilities/AbilityRegistry';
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
import type { AreaHitQuery } from '../state/AreaHitQuery';
import type { GameState } from '../state/GameState';
import type { ReachQuery } from '../state/ReachQuery';
import type { SlotReadiness } from '../state/SlotReadiness.types';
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
  /**
   * The match's one entity factory (its ids come from one counter): it builds the shots ranged
   * attacks fire and, with `hordes`, the units spawned on lanes.
   */
  readonly factory: EntityFactory;
  /** The content kills are priced and levels applied with, injected. */
  readonly progression: ProgressionContent;
  /** The match's director, built and started by `Simulation`; it runs after `DeathSystem`. */
  readonly director: Pick<MatchDirector, 'update'>;
  /**
   * The match's ability registry, shared with the `cast-ability` handler; the shipped abilities
   * (`createDefaultAbilityRegistry(loadAbilities(tickRate), tickRate)`) when omitted.
   */
  readonly abilities?: AbilityRegistry;
  /**
   * The match's one cast rule over `abilities`, as the `SlotReadiness` port it is to the
   * `cast-ability` handler, the snapshot and the bots (ADR 0026 decision 2); a new
   * `CastValidator` over `abilities` when omitted.
   */
  readonly validator?: SlotReadiness;
  /** Where a Duel's Legends start and return to after each kill; omitted outside a Duel. */
  readonly duelStarts?: Readonly<Record<PlayableTeam, Vec2>>;
  /** Whether `SpawnSystem` runs (SCRUM-445); `true` when omitted, `false` in a Duel's arena. */
  readonly spawnsMobs?: boolean;
  /**
   * The neighbour index and AI the horde systems (architecture 11, 18) need; without them nothing
   * decides, marches, steers or spawns on lanes.
   */
  readonly hordes?: {
    /** The index `state.space` exposes; `null` for a match without a map. */
    readonly space: SpaceIndex | null;
    /** Runs first: the AI, which `systems/` may not import, so `Simulation` composes it. */
    readonly decide: readonly System[];
    readonly collisions?: readonly System[];
    /**
     * Each guard home's plan by definition id, as authored (`loadGuardPlans` loads it);
     * `GUARD_PLANS` when omitted.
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
  /**
   * The match's one hit rule for areas, which the casts, the shots and the sweeps share;
   * `Simulation` injects the one its bots' line of fire uses too. A new `AreaHitQuery` when
   * omitted.
   */
  readonly areas?: AreaHitQuery;
  /**
   * The match's one aim rule, which chases, combat and stuck detection share; `Simulation`
   * injects the one its bots use too. A new `ReachQuery` when omitted.
   */
  readonly reach?: ReachQuery;
};
