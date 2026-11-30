import type { AbilityRegistry } from './abilities/AbilityRegistry';
import type { GameConfig } from './config/GameConfig.types';
import type { MapObject } from './content/maps/mapObjects.types';
import type { MapDefinition } from './content/maps/maps.types';
import type { BotRole } from './content/teams/botRoster.types';
import type { DebugConfig } from './diagnostics/InvariantRunner.types';
import type { Logger } from './diagnostics/Logger.types';
import type { ReplayOf, ReplayTargetFactoryOf } from './diagnostics/Replay.types';
import type { ContentCatalogue } from './content/ContentCatalogue';
import type { AuthoredGuardPlan } from './content/structures/structures.types';
import type { LevelCurveDefinition } from './content/progression/progression.types';
import type { DefinitionSource, WeaponSource } from './entities/EntityFactory.types';
import type { StructureDefinition } from './content/structures/structures.types';
import type { WeaponDefinition } from './content/weapons/weapons.types';
import type { System } from './systems/System.types';
import type { PlayableTeam } from './teams/teams.types';

/**
 * Where structure definitions are found by id (architecture 07 §1), and all of them, so
 * `loadTurrets` checks the ammo lists of the ones the match builds (DEC-168 B8).
 */
export type StructureSource = Pick<ContentCatalogue<StructureDefinition>, 'has' | 'get' | 'all'>;

/** Everything a `Simulation` is built from (architecture 03 §6). Only the first three are required. */
export type SimulationOptions = {
  /** Explicit physical map placements; omitted in headless horde scenarios. Requires `map`. */
  readonly mapObjects?: readonly MapObject[];
  /** The match config; validated, so an invalid one throws `ConfigValidationError`. */
  readonly config: GameConfig;
  /** The match seed, a whole number from 0 to 2^32 - 1. */
  readonly seed: number;
  /** Where core's log records go. */
  readonly logger: Logger;
  /**
   * The tick's systems in execution order; the `DefaultSystemPipeline` when omitted. Custom
   * systems replace all of it: without a `MapDestructionSystem` among them, a destroyed map
   * object leaves no ruins and does not reopen the grid.
   */
  readonly systems?: readonly System[];
  /** Invariant settings for the default pipeline; `RELEASE_DEBUG_CONFIG` when omitted. */
  readonly debug?: DebugConfig;
  /** Where entity definitions are found by id; `loadDefaultContent(config.tickRate)` when omitted. */
  readonly content?: DefinitionSource;
  /** Where structure definitions are found by id; `STRUCTURE_DEFINITIONS` when omitted. */
  readonly structures?: StructureSource;
  /**
   * The generated map; its lanes and structures drive the lane hordes (architecture 18). Without
   * one, nothing spawns on lanes, and a `roster` throws.
   */
  readonly map?: MapDefinition;
  /** The level curves Legends level along; `loadLevelCurves()` when omitted. */
  readonly levelCurves?: Pick<ContentCatalogue<LevelCurveDefinition>, 'has' | 'get'>;
  /**
   * The match's Legends, spawned when the match is built by their role (architecture 18 §8): the
   * bots, and the human's Legend when one slot has `pilot: 'human'` (DISC-51); a match without one
   * has no Legends, and one without a human slot is in sim mode. Needs `map`.
   */
  readonly roster?: readonly RosterSlot[];
  /**
   * Where Legends find their weapons by id; `loadWeapons(config.tickRate)` when omitted. Every
   * weapon's attacks' `onHit` steps are checked against `abilities` at boot (`checkAttackLinks`).
   */
  readonly weapons?: WeaponSource & Pick<ContentCatalogue<WeaponDefinition>, 'all'>;
  /**
   * The abilities and their strategies;
   * `createDefaultAbilityRegistry(loadAbilities(config.tickRate), config.tickRate)` when omitted.
   * Every kit id a Legend equips must resolve in it.
   */
  readonly abilities?: AbilityRegistry;
  /**
   * Each guard home's plan by definition id, as authored; `GUARD_PLANS` when omitted. Tests and
   * tools only: it is not recorded in `ReplaySetup`, so a match built with other plans replays
   * only through a target factory that passes the same plans (architecture 15 §7).
   */
  readonly guardPlans?: Readonly<Record<string, AuthoredGuardPlan>>;
  /**
   * Makes the match a Duel (ADR 0016, DEC-36): both humans start in the Cathedral, each kill
   * resets both Legends, and `killTarget` kills win. Needs `map` and the default pipeline.
   */
  readonly duel?: DuelOptions;
};

/** A Duel's rules; `DUEL_RULES.killTarget` is the shipped target. */
export type DuelOptions = { readonly killTarget: number };

/** What every roster slot names: who, for which team, in which role (architecture 18 §8). */
type RosterSlotBase = {
  readonly team: PlayableTeam;
  /** The Legend definition (its class). */
  readonly definitionId: string;
  /** A `laner` gets a lane at setup; the `rover` takes none and starts at its Stronghold (MS-20). */
  readonly role: BotRole;
  /**
   * The Legend (spec) of that class whose kit, passive and start weapon it equips (DEC-198, plan
   * arch call 1, amending ADR 0018 point 2; DEC-387, ADR 0026 (PR #123)); absent = the class's
   * `defaultKit`, `defaultPassiveId` (`passiveOf`, DEC-361) and weapon. The Legend keeps it and its
   * snapshot names it, so the client draws its sprite (DEC-378 (2)).
   */
  readonly specId?: string;
};

/**
 * One Legend of a match roster (architecture 18 §8), told apart by who pilots it: a `bot` plays at
 * its difficulty; the `human` slot is the player's Legend, at most one per roster and on
 * `config.match.playerTeam`, with no controller (DISC-51: the human player is their team's Rover;
 * DEC-173).
 */
export type RosterSlot =
  | (RosterSlotBase & {
      readonly pilot: 'bot';
      /** The bot's difficulty (`content/ai/difficulties/`). */
      readonly difficulty: string;
    })
  | (RosterSlotBase & { readonly pilot: 'human' });

/**
 * What a match was built with: the seed, the config and, when the match had them, the generated
 * map, its placed objects and the roster (the human's slot among them). Plain data, so a replay
 * can rebuild the same world without the code that prepared it (architecture 03 §9, 15 §7).
 */
export type ReplaySetup = Pick<
  SimulationOptions,
  'seed' | 'config' | 'map' | 'mapObjects' | 'roster' | 'duel'
>;

/** A recorded match: its `ReplaySetup`, the commands and the checkpoint hashes. */
export type Replay = ReplayOf<ReplaySetup>;

/** Builds a fresh target (a `Simulation` with its systems) from a replay's `ReplaySetup`. */
export type ReplayTargetFactory = ReplayTargetFactoryOf<ReplaySetup>;
