/**
 * Public API of `@eternalus/core`. Other packages may import only from here.
 * Anything not exported from this file is internal to the simulation.
 */
import type { PlayableTeam, Team } from './teams/teams.types';

export type {
  AbilitySlot,
  Aim,
  Command,
  CommandRejectReason,
  CommandType,
  InputIntent,
} from './commands/Command.types';
export { ConfigValidationError } from './config/ConfigValidationError';
export { createDefaultGameConfig, GEM_ERUPTION_ENTRY_ID } from './config/defaultGameConfig';
export type {
  DeepPartial,
  GameConfig,
  LimitsConfig,
  MapConfig,
  MatchConfig,
} from './config/GameConfig.types';
export type { MatchPhase } from './config/matchPhases';
export type {
  MatchTimelineEntry,
  TimelineAction,
  TimelineActionKind,
  TimelineMark,
} from './config/MatchTimelineEntry.types';
export { validateGameConfig } from './config/validateGameConfig';
export type { VictoryConditionId } from './config/VictoryConditionId.types';
export type {
  ClassDetailNames,
  LegendClassId,
  LegendDefinition,
  LegendKind,
} from './content/legends/legends.types';
export type {
  LegendName,
  LegendSpecDefinition,
  RoleRatings,
} from './content/legends/specs/legendSpecs.types';
export type { ControllerId } from './content/ai/ai.types';
export { DUEL_RULES } from './content/duel/duelRules';
export { loadDisplayContent } from './content/loadDisplayContent';
export type { DisplayContent } from './content/loadDisplayContent';
export type { WeaponDisplay } from './content/weapons/weapons.types';
export { DEFAULT_MAP_CONFIG } from './content/maps/defaultMapConfig';
export { CORNER_CAMP_RING } from './content/structures/cornerCampRing';
export type {
  MapDecoration,
  MapDecorationLayer,
  MapDefinition,
  MapFeature,
  MapFeatureKind,
  MapLane,
  MapTerrain,
  MapTerrainKind,
  MinimapColourRole,
  MinimapGlyph,
  MinimapGlyphShape,
  BiomeKind,
} from './content/maps/maps.types';
export type { VerdictLines } from './content/narrative/verdictLines.types';
export type { BotRole, BotRosterDefinition, EnemyRoverRule } from './content/teams/botRoster.types';
export type {
  DiagnosticEvent,
  DiagnosticEventMap,
  DiagnosticEventName,
} from './diagnostics/DiagnosticEvent.types';
export { SEVERITY } from './diagnostics/Logger.constants';
export type {
  LogAttributes,
  LogContext,
  Logger,
  LogRecord,
  SeverityText,
} from './diagnostics/Logger.types';
export { makeLogRecord } from './diagnostics/makeLogRecord';
export { MemoryLogger } from './diagnostics/MemoryLogger';
export { NullLogger } from './diagnostics/NullLogger';
export { runReplay } from './diagnostics/replay';
export type { ReplayOutcome, ReplayTarget } from './diagnostics/Replay.types';
export { MapPresentationBuilder } from './map/MapPresentationBuilder';
export { MapGenerator } from './map/MapGenerator';
export type { MapGeneratorConfig } from './map/MapGenerator.types';
export { Simulation } from './Simulation';
export type { Replay, ReplaySetup, ReplayTargetFactory, RosterSlot } from './Simulation.types';
export type { Loadout, LoadoutSlot } from './loadout/Loadout.types';
export { autoBuildLoadout, repairLoadout, validateLoadout } from './loadout/loadoutApi';
export { loadoutContentOf } from './loadout/loadoutContentOf';
export type {
  LoadoutContent,
  LoadoutField,
  LoadoutProblem,
} from './loadout/LoadoutValidator.types';
export { isUnitFamily } from './entities/unitFamilies';
export type { EntityId, RemovalCause } from './state/EntityStore.types';
export type {
  GameEventHandler,
  GameEventMap,
  GameEventType,
  Unsubscribe,
} from './state/GameEvents.types';
export type { MatchResult, Verdict } from './state/MatchResult.types';
export type { ScheduledMark } from './state/MatchState.types';
export type { LegendStats, TeamStats } from './state/ScoringState.types';
export type {
  CaptureSnapshot,
  EntitySnapshot,
  FeatureKeyedGroup,
  GemSnapshot,
  MatchSnapshot,
  Snapshot,
} from './state/Snapshot.types';
export { StateHasher } from './state/StateHasher';
// DEC-178: the client uses core's "other team" rule instead of a copy.
export { isPlayableTeam, opponentOf, PLAYABLE_TEAMS } from './teams/playableTeams';
export type { PlayableTeam, Team } from './teams/teams.types';
export { isPointInPolygon } from './utils/geometry';
export type { Polygon, Rect, Vec2 } from './utils/geometry.types';
export { SeededRandom } from './utils/SeededRandom';
export type { SeededRandomState } from './utils/SeededRandom.types';

/**
 * The two playable teams.
 *
 * @deprecated Use `PlayableTeam`. Kept for one release for code written against `feat/map`.
 */
export type TeamId = PlayableTeam;

/**
 * Who owns a map feature when the match starts.
 *
 * @deprecated Use `Team`. Kept for one release for code written against `feat/map`.
 */
export type FeatureOwner = Team;

export type { MapBuilding, MapPresentation } from './content/maps/maps.types';

export { MapObjectBuilder } from './map/MapObjectBuilder';
export { AStarPathfinder } from './map/AStarPathfinder';
export { MatchPathfinderFactory } from './map/MatchPathfinderFactory';
export type { MatchNavigation } from './map/MatchPathfinderFactory.types';
export type { MapObject, MapObjectKind, MapObjectSnapshot } from './content/maps/mapObjects.types';
export { findBuildingAt } from './map/findBuildingAt';
export { findMapObjectAt } from './map/findMapObjectAt';
export { findGemAt } from './state/findGemAt';
export { findUnitAt } from './state/findUnitAt';
