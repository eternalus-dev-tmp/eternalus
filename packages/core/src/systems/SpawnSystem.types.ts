import type { Team } from '../teams/teams.types';
import type { EntityId } from '../state/EntityStore.types';
import type { HordeSteeringProfile, LaneAssessmentWeights } from '../content/ai/ai.types';
import type {
  CheckpointDefenderPlanDefinition,
  GuardPlanDefinition,
  OpeningWaveDefinition,
  SpawnWaveDefinition,
} from '../content/structures/structures.types';
import type { DefinitionSource } from '../entities/EntityFactory.types';
import type { Structure } from '../entities/structures/Structure';

/** What `SpawnSystem` spawns, and how (architecture 18 §3); all of it content, injected. */
export type SpawnPlan = {
  /** Where each wave's mob definition, and so its entity kind, is looked up. */
  readonly definitions: DefinitionSource;
  readonly openingWave: OpeningWaveDefinition;
  /** Each spawning structure kind's horde waves, in ticks (`loadSpawnWaves`). */
  readonly waves: Readonly<Record<string, readonly SpawnWaveDefinition[]>>;
  /** The spawn grid's spacing and width, and how far a horde spawned inside its structure walks out. */
  readonly steering: Pick<
    HordeSteeringProfile,
    'spawnSpacing' | 'spawnColumns' | 'deployClearance'
  >;
  readonly weights: LaneAssessmentWeights;
  /** The formation every horde marches in. */
  readonly formationId: string;
  /**
   * Each guard plan, by its home's structure or zone definition id or by a plan id that names its
   * `home` (18 §7, DEC-454), in ticks (`loadGuardPlans`).
   */
  readonly guards: Readonly<Record<string, GuardPlanDefinition>>;
  /** Each capture-point checkpoint's defenders, keyed by checkpoint (07 §7, 18 §7.1). */
  readonly defenders: Readonly<Record<number, CheckpointDefenderPlanDefinition>>;
  /** The most checkpoint defenders one capture point holds, living or waiting (DEC-350). */
  readonly defenderLimit: number;
};

/** One spawner's repeating wave, with its times in ticks (`loadSpawnWaves`, architecture 03 §10). */
export type ScheduledWave = {
  readonly spawner: Structure;
  readonly wave: SpawnWaveDefinition;
  /** The tick of the first wave: the countdown's end plus `firstAtTicks`. */
  readonly firstTick: number;
};

/**
 * A capture point's `checkpoint` reached with a Legend present, and the point's `owner` then:
 * `SpawnSystem` adds that owner's defenders.
 */
export type CheckpointReached = {
  readonly pointId: EntityId;
  readonly checkpoint: number;
  readonly owner: Team;
};

/** A capture point whose owner changed since the last pass: `from` lost it (DEC-350). */
export type PointLost = {
  readonly pointId: EntityId;
  readonly from: Team;
};
