import type { Command } from '../commands/Command.types';
import type { SovereignProfileDefinition } from '../content/ai/ai.types';
import type { AiMemory } from '../state/AiState.types';
import type { EntityId, ThroneRoomView } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { Team } from '../teams/teams.types';
import type { Vec2 } from '../utils/geometry.types';
import type { Perception } from './perception/Perception';

/** One decision's inputs, gathered once. */
export type SovereignTurn = {
  readonly state: GameState;
  readonly id: EntityId;
  readonly team: Team;
  /** Where the Sovereign stands now. */
  readonly at: Vec2;
  /** Its throne room: the throne point and the room's box, read from the Sovereign (DEC-461). */
  readonly room: ThroneRoomView;
  readonly memory: AiMemory;
  readonly profile: SovereignProfileDefinition;
  readonly perception: Perception;
  /** Seconds to ticks at the match's tick rate. */
  readonly ticks: (seconds: number) => number;
};

/** One decision's result: the commands and the brain's memory after it. */
export type SovereignStep = { readonly commands: readonly Command[]; readonly memory: AiMemory };
