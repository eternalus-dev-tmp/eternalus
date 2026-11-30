import { Health } from '../components/Health';
import { TeamMembership } from '../components/TeamMembership';
import type { GameConfig } from '../config/GameConfig.types';
import type { ContentCatalogue } from '../content/ContentCatalogue';
import type { LevelCurveDefinition } from '../content/progression/progression.types';
import type { PlayableTeam } from '../teams/teams.types';
import { RingBuffer } from '../utils/RingBuffer';
import { SeededRandom } from '../utils/SeededRandom';
import { AiState } from './AiState';
import { AllyDamageStore } from './AllyDamageStore';
import { AllyDamageTally } from './AllyDamageTally';
import { LegendHitLog } from './LegendHitLog';
import { ChargeLedger } from './ChargeLedger';
import { DefenderDamageStore } from './DefenderDamageStore';
import { EntitySnapshotter } from './EntitySnapshotter';
import { EntityStore } from './EntityStore';
import type { EntityId, RemovalRecord } from './EntityStore.types';
import { GameEvents } from './GameEvents';
import type { DamageSource, GameEventMap } from './GameEvents.types';
import { RECENT_COMMAND_CAPACITY } from './GameState.constants';
import type {
  GameStateIndexes,
  GameStateTiming,
  RecordedCommand,
  TeamState,
} from './GameState.types';
import { MatchRecord } from './MatchRecord';
import type { HordeRequest } from './HordeRequest.types';
import { GuardStore } from './GuardStore';
import { HordeStore } from './HordeStore';
import { LaneStructures } from './LaneStructures';
import type { CollisionQuery } from './CollisionQuery.types';
import { RespawnQueue } from './RespawnQueue';
import type { MatchWorld } from './MatchWorld';
import type { PathQuery } from './PathQuery.types';
import type { PlacedWalls } from './PlacedWalls.types';
import type { EntitySnapshot, HordeSnapshot, Snapshot } from './Snapshot.types';
import { PlayerSnapshotter } from './PlayerSnapshotter';
import type { SlotReadiness } from './SlotReadiness.types';
import type { SpaceQuery } from './SpaceQuery.types';

import type { WorldObjectStore } from './WorldObjectStore';

/**
 * The aggregate root of one match: config, the seeded RNG, the world, the entities, the hordes, the
 * team counters, the event channel and the tick. Changed only inside `Simulation.step()`.
 */
export class GameState {
  /** Present only for simulations created with an authored map. */
  public worldObjects: WorldObjectStore | undefined;

  /** Living real BuffTower entities protecting this team's King; decorative proxies never count. */
  public livingBuffTowerCount(team: PlayableTeam): number {
    let count = 0;
    this.entities.forEach((entity) => {
      if (
        entity.family === 'structure' &&
        entity.kind === 'buff-tower' &&
        entity.findComponent(TeamMembership)?.team === team &&
        entity.findComponent(Health)?.isDead === false
      )
        count++;
    });
    return count;
  }
  /** The only source of randomness in the match. */
  public readonly rng: SeededRandom;
  public readonly entities = new EntityStore();
  /** The brains of every controlled entity and the deferred decisions (architecture 11 §2). */
  public readonly ai = new AiState();
  /** The lane hordes (architecture 18 §4). */
  public readonly hordes = new HordeStore();
  /** Every structure's guard posts (architecture 18 §7). */
  public readonly guards = new GuardStore();
  /** Dead Legends waiting to return to their Stronghold (FR-051). */
  public readonly respawns = new RespawnQueue();
  /** Each team's ally damage per lane since its last heavy wave (DEC-89, architecture 18 §3.3). */
  public readonly allyDamage = new AllyDamageStore();
  /** The damage each Legend dealt to each checkpoint defender set (07 §7). */
  public readonly defenderDamage = new DefenderDamageStore();
  /** When each Legend last hit a Legend of each other team: a turret's defend-ally rule (11 §4.5). */
  public readonly legendHits: LegendHitLog;
  /** Hordes asked for this tick (developer menu), fulfilled by `SpawnSystem` in order. */
  public readonly hordeRequests: HordeRequest[] = [];
  private readonly teamCounters: Record<
    PlayableTeam,
    { unitsRequested: number; unitsSuppressed: number; towersLostByLane: Record<string, number> }
  > = {
    light: { unitsRequested: 0, unitsSuppressed: 0, towersLostByLane: {} },
    dark: { unitsRequested: 0, unitsSuppressed: 0, towersLostByLane: {} },
  };
  /**
   * Each playable team's match counters; changed only through `recordSpawnRequest` and
   * `recordTowerLost`.
   */
  public readonly teams: Readonly<Record<PlayableTeam, TeamState>> = this.teamCounters;
  /** Every unit's position at the last rebuild, for neighbour queries (architecture 11 §3). */
  public readonly space: SpaceQuery | null;

  /** A\* for Legends over the map's grid (architecture 10 §9); `null` without a map. */
  public readonly paths: PathQuery | null;

  /**
   * The match's collision rule, the one `CollisionSystem` walks units with (architecture 10 §7):
   * how far a dash goes before a wall or the map's edge stops it. `null` without map objects, where
   * no `CollisionSystem` runs and nothing stops a unit.
   */
  public readonly collisions: CollisionQuery | null;
  /**
   * The walls bodies placed during the match join and leave (architecture 10 §5): whether an
   * outline has room, and what makes it block walking and paths. `null` without map objects, as
   * `collisions`.
   */
  public readonly walls: PlacedWalls | null;
  public readonly events: GameEvents;
  /**
   * Where the match is in its timeline and the only writers of it (architecture 12 §4, DEC-172,
   * DEC-177); a match starts in `countdown`.
   */
  public readonly match: MatchRecord;
  private structureIndex = LaneStructures.EMPTY;
  private currentTick = 0;
  private readonly recent = new RingBuffer<RecordedCommand>(RECENT_COMMAND_CAPACITY);
  private readonly announcedRemovals: RemovalRecord[] = [];

  private readonly xpAwards: GameEventMap['xp-gained'][] = [];
  private readonly phaseChanges: GameEventMap['phase-changed'][] = [];
  private readonly killers = new Map<EntityId, DamageSource>();

  /** The ultimate charge each entity was last announced to hold (for the invariant, 05 §16). */
  public readonly charges: ChargeLedger;

  /**
   * @param config - A config that passed `validateGameConfig()`.
   * @param seed - The match seed (a whole number from 0 to 2^32 - 1).
   * @param world - The match's map at runtime; without one, nothing spawns on lanes.
   * @param indexes - The neighbour index `SpaceSystem` refills each tick, A\* for Legends, the
   *   collision rule and the placed walls; each `null` without a map, the collision rule and the
   *   placed walls also without map objects.
   * @param timing - The resolved timeline marks and the countdown's end tick (`Simulation`);
   *   none in most unit tests.
   */
  public constructor(
    public readonly config: GameConfig,
    /** The match seed, kept for diagnostic reports (seed + tick reproduce the moment). */
    public readonly seed: number,
    /** The map, its lane routes and its grid, or `null` (most unit tests). */
    public readonly world: MatchWorld | null = null,
    indexes: GameStateIndexes = {},
    { schedule = [], countdownEndTick = 0 }: GameStateTiming = {},
  ) {
    this.space = indexes.space ?? null;
    this.paths = indexes.paths ?? null;
    this.collisions = indexes.collisions ?? null;
    this.walls = indexes.walls ?? null;
    this.rng = new SeededRandom(seed);
    this.events = new GameEvents(() => this.currentTick);
    this.match = new MatchRecord(
      config.match.playerTeam,
      schedule,
      countdownEndTick,
      this.events,
      () => this.currentTick,
    );
    this.events.on('entity-removed', (removal) => {
      this.announcedRemovals.push({ entityId: removal.entityId, cause: removal.cause });
    });
    this.events.on('entity-died', ({ entityId, killer }) => {
      this.killers.set(entityId, killer);
    });
    this.events.on('xp-gained', (award) => {
      this.xpAwards.push(award);
    });
    this.events.on('phase-changed', (change) => {
      this.phaseChanges.push(change);
    });
    new AllyDamageTally(this.events, this.entities, this.world, this.allyDamage);
    this.legendHits = new LegendHitLog(this.events, this.entities, () => this.currentTick);
    this.charges = new ChargeLedger(this.events, this.respawns);
  }

  /** The lane structures as they stood at match start (architecture 18 §6.2); empty until indexed. */
  public get laneStructures(): LaneStructures {
    return this.structureIndex;
  }

  /** Indexes the lane structures now in the store; call once, after the map's structures spawn. */
  public indexStructures(): void {
    this.structureIndex = LaneStructures.build(this.entities, this.world?.routes ?? null);
  }

  /** Number of ticks completed. */
  public get tick(): number {
    return this.currentTick;
  }

  /** Counts one completed tick and starts the next tick's bookkeeping. Called once per `Simulation.step()`. */
  public advanceTick(): void {
    this.currentTick += 1;
    this.entities.beginTick();
    this.announcedRemovals.length = 0;
    this.killers.clear();
    this.xpAwards.length = 0;
    this.phaseChanges.length = 0;
  }

  /**
   * Who dealt the lethal hit to `entityId` this tick (from its `entity-died` event), or
   * `undefined` when it did not die through the damage pipeline this tick.
   */
  public killerOf(entityId: EntityId): DamageSource | undefined {
    return this.killers.get(entityId);
  }

  /** Every `entity-removed` event of the current tick, in order (whatever the ring buffer keeps). */
  public removalsAnnouncedThisTick(): readonly RemovalRecord[] {
    return [...this.announcedRemovals];
  }

  /** Every `xp-gained` event of the current tick, in order (whatever the ring buffer keeps). */
  public xpAwardsThisTick(): readonly GameEventMap['xp-gained'][] {
    return [...this.xpAwards];
  }

  /** Every `phase-changed` event of the current tick, in order (whatever the ring buffer keeps). */
  public phaseChangesThisTick(): readonly GameEventMap['phase-changed'][] {
    return [...this.phaseChanges];
  }

  /** Records a command applied this tick, for diagnostic reports. Called by `Simulation.step()`. */
  public recordCommand(command: RecordedCommand['command']): void {
    this.recent.push({ tick: this.currentTick, command });
  }

  /**
   * Counts a horde request against `team`'s spawn counters (architecture 18 §3.4): `requested`
   * members were asked for and `spawned` of them fit under the unit cap.
   *
   * @throws RangeError when `spawned` is not a whole number from 0 to `requested`.
   */
  public recordSpawnRequest(team: PlayableTeam, requested: number, spawned: number): void {
    if (!Number.isInteger(spawned) || spawned < 0 || spawned > requested) {
      throw new RangeError(
        `Spawned ${String(spawned)} of ${String(requested)} requested members on ${team}.`,
      );
    }
    const counters = this.teamCounters[team];
    counters.unitsRequested += requested;
    counters.unitsSuppressed += requested - spawned;
  }

  /** Counts one lane tower `team` lost on `lane` (architecture 18 MS-16). */
  public recordTowerLost(team: PlayableTeam, lane: string): void {
    const byLane = this.teamCounters[team].towersLostByLane;
    byLane[lane] = (byLane[lane] ?? 0) + 1;
  }

  /** The most recently applied commands, oldest first. */
  public recentCommands(): readonly RecordedCommand[] {
    return this.recent.toArray();
  }

  /**
   * The current state as a structured-clone-safe snapshot.
   *
   * @param curves - The level curves a `Progression` levels along (the catalogue
   *   `ProgressionSystem` uses), to report the XP inside each level.
   * @param readiness - The cast rules the player's slots are judged by (the match's `CastValidator`).
   */
  public snapshot(
    curves: Pick<ContentCatalogue<LevelCurveDefinition>, 'get'>,
    readiness: SlotReadiness,
  ): Snapshot {
    const entities: EntitySnapshot[] = [];
    const snapshotter = new EntitySnapshotter(
      this.config.match.capturePoints.checkpoints,
      curves,
      this.currentTick,
    );
    this.entities.forEach((entity) => {
      entities.push(snapshotter.snapshotOf(entity));
    });
    const {
      phase,
      phaseEnteredTick,
      timelineCursor,
      schedule,
      countdownEndTick,
      humanLegendId,
      duel,
    } = this.match;
    const hordes: HordeSnapshot[] = [];
    this.hordes.forEach((horde) => {
      hordes.push({ ...horde });
    });
    const { light, dark } = this.teamCounters;
    const human = humanLegendId === null ? undefined : this.entities.get(humanLegendId);
    return {
      tick: this.currentTick,
      match: {
        phase,
        phaseEnteredTick,
        upcoming: schedule.slice(timelineCursor),
        countdownEndTick,
        humanLegendId,
        ...(duel !== null && { duel }),
      },
      player: human === undefined ? null : new PlayerSnapshotter(readiness).snapshotOf(this, human),
      entities,
      hordes,
      teams: {
        light: { ...light, towersLostByLane: { ...light.towersLostByLane } },
        dark: { ...dark, towersLostByLane: { ...dark.towersLostByLane } },
      },
      ...(this.worldObjects === undefined ? {} : { mapObjects: this.worldObjects.snapshot() }),
    };
  }
}
