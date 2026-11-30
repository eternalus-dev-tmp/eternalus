import type { PlayableTeam, Team } from '../teams/teams.types';
import type { BossPhaseId, EntityId } from '../state/EntityStore.types';
import type { Vec2 } from '../utils/geometry.types';

/** An ability bar slot (architecture 05 §6); `ability-4` is the ultimate. */
export type AbilitySlot =
  | 'ability-1'
  | 'ability-2'
  | 'ability-3'
  | 'ability-4'
  | 'gadget-1'
  | 'gadget-2'
  | 'default-action';

/** Where a developer-menu horde appears (architecture 13 §4). */
export type SpawnOrigin =
  | { readonly kind: 'structure'; readonly structureId: string }
  | { readonly kind: 'lane'; readonly lane: string; readonly t: number }
  | { readonly kind: 'point'; readonly at: Vec2 };

/** Where an ability is aimed: a world point and, for targeted abilities, the target. */
export type Aim = { readonly point: Vec2; readonly targetId: EntityId | null };

/**
 * The human's per-tick input with no key names in it (architecture 13 §6.2): movement axes as one
 * normalised vector (zero when idle), the world point under the pointer and the slots pressed
 * this tick.
 */
export type InputIntent = {
  /** Whether the existing basic-attack binding is held. */
  readonly isAttacking?: boolean;
  /** Whether the jump binding is held (DEC-390). */
  readonly isJumping?: boolean;
  readonly move: Vec2;
  readonly aim: Vec2 | null;
  readonly triggered: readonly AbilitySlot[];
};

/**
 * The fields of every command, by type. The single place of change for commands: a new line here
 * does not compile until `defaultCommandHandlers.ts` has a handler for it.
 */
type CommandPayloads = {
  readonly move: { readonly actorId: EntityId; readonly direction: Vec2 };
  readonly stop: { readonly actorId: EntityId };
  /**
   * Holds or releases a Legend's jump key (DEC-390): a held key lifts the Legend from the ground
   * and again on each landing. Sent only when the held state changes, like `move`.
   */
  readonly jump: { readonly actorId: EntityId; readonly isHeld: boolean };
  readonly 'attack-target': { readonly actorId: EntityId; readonly targetId: EntityId };
  readonly 'cast-ability': {
    readonly actorId: EntityId;
    readonly slot: AbilitySlot;
    readonly aim: Aim;
  };
  readonly intent: { readonly actorId: EntityId; readonly intent: InputIntent };
  /**
   * A boss telegraphs `moveId` now; it lands the move's telegraph later (architecture 11 §4.6).
   * With `targetId` the boss first turns to face that unit, so a move along its facing aims there.
   */
  readonly 'boss-move': {
    readonly actorId: EntityId;
    readonly moveId: string;
    readonly targetId?: EntityId;
  };
  /** Developer menu: spawn `count` entities of `kind` at `at`. */
  readonly 'dev-spawn': {
    readonly kind: string;
    readonly definitionId: string;
    readonly team: Team;
    readonly at: Vec2;
    readonly count: number;
  };
  /**
   * Developer menu: spawn `count` mobs of `definitionId` as one horde (architecture 13 §4,
   * 18 §3.5), clipped to the unit cap. The origin picks the lane: a structure's own lane, a lane
   * and a fraction `t` of it from the Light gate, or the lane nearest a point.
   */
  readonly 'dev-spawn-mobs': {
    readonly team: PlayableTeam;
    readonly definitionId: string;
    readonly count: number;
    readonly origin: SpawnOrigin;
  };
  /**
   * Developer menu: add one bot Legend of class `definitionId` at `team`'s Stronghold, played by
   * the Rover controller (it takes no lane). Refused at `maxLegendsPerTeam`.
   */
  readonly 'dev-spawn-legend': { readonly team: PlayableTeam; readonly definitionId: string };
  /**
   * Developer menu: remove an entity (cause `dev-removed`). A Legend a human plays is refused
   * (`human-legend`): the human is removed only in sim mode (13 §4).
   */
  readonly 'dev-remove-entity': { readonly entityId: EntityId };
  /**
   * Developer menu: remove a Legend (cause `dev-removed`; FR-097, DEC-293). Refused for an entity
   * that is not a Legend (`not-a-legend`) and refused (`human-legend`) while a human seat holds
   * the Legend, that is, outside sim mode.
   */
  readonly 'dev-remove-legend': { readonly entityId: EntityId };
  /** Developer menu: put a boss in `phase` (DEC-417), as if its health had crossed the line. */
  readonly 'dev-set-boss-phase': { readonly entityId: EntityId; readonly phase: BossPhaseId };
  /**
   * Developer menu, sim mode: hand a Legend to a controller. `controllerId` is `player` (the Legend
   * becomes the human's; a Legend of `playerTeam` only; a seated human is swapped off to the bot
   * its team lacks, DEC-294), a bot's id (the Rover's or the lane bot's: that bot plays it; the
   * game picks the lane) or `null` (the bot its team lacks plays it). On the human's Legend, a bot
   * id or `null` leaves no human (DEC-356).
   */
  readonly 'dev-set-controller': {
    readonly entityId: EntityId;
    readonly controllerId: string | null;
  };
};

/** The name of a command. */
export type CommandType = keyof CommandPayloads;

/**
 * Every change of intent, from the player, a bot or the developer menu: a plain, serialisable
 * object discriminated by `type` (architecture 03 §3). `Command<'move'>` is one member.
 */
export type Command<K extends CommandType = CommandType> = {
  readonly [P in K]: { readonly type: P } & CommandPayloads[P];
}[K];

/** Why a command was not applied; sent with `command-rejected`. */
export type CommandRejectReason =
  | 'unknown-entity'
  | 'unknown-kind'
  | 'unknown-definition'
  | 'unknown-controller'
  | 'invalid-count'
  | 'invalid-position'
  | 'invalid-origin'
  | 'cap-exceeded'
  | 'not-a-legend'
  | 'no-stronghold'
  | 'horde-only'
  | 'map-only'
  | 'invalid-direction'
  | 'not-movable'
  | 'cannot-attack'
  | 'cannot-jump'
  | 'invalid-target'
  | 'not-supported'
  | 'human-legend'
  | 'not-player-team'
  | 'match-ended';
