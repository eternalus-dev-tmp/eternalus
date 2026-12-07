import type { Entity } from '../entities/Entity';
import type { Rect, Vec2 } from '../utils/geometry.types';

/** The unique id of an entity instance (`entity-1`, `entity-2`, ... from `EntityFactory`). */
export type EntityId = Entity['id'];

/** Why an entity left the world. Every removal names one (architecture 01 rule B). */
export type RemovalCause = 'died' | 'despawned' | 'consumed' | 'dev-removed' | 'match-ended';

/** An entity class, concrete or abstract, used to ask "how many of these?" (`Unit`, `Legend`). */
export type EntityClass = abstract new (id: string, definitionId: string) => Entity;

/** One removal the store made this tick. */
export type RemovalRecord = { readonly entityId: EntityId; readonly cause: RemovalCause };

/**
 * What `EntityStore.aimPointOf` aimed at: the nearest point of the target's `'outline'`, the
 * attacker's own position because it stands `'inside'` the outline (in reach, DEC-234), or the
 * target's `'centre'` (it has no outline).
 */
export type AimedAt = 'outline' | 'inside' | 'centre';

/**
 * A Sovereign's throne room as `ai/` and `systems/` read it (`EntityStore.throneRoomOf`, DEC-461):
 * its throne point and its upright box in world units.
 */
export type ThroneRoomView = { readonly throne: Vec2; readonly bounds: Rect };
