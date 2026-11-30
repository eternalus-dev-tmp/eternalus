import type { AiMemory, ControllerId } from '../content/ai/ai.types';
import type { LegendSpecDefinition } from '../content/legends/specs/legendSpecs.types';
import type { TurretAmmoDefinition } from '../content/structures/turrets.types';
import type { WeaponDefinition } from '../content/weapons/weapons.types';
import type { EntityDefinitionBase } from '../content/EntityDefinition.types';
import type { Team } from '../teams/teams.types';
import type { Polygon, Vec2 } from '../utils/geometry.types';

/**
 * Where the factory finds the definition named by a `definitionId`. A `ContentCatalogue`
 * satisfies it; the factory depends on this port, not on a catalogue (dependency inversion).
 */
export interface DefinitionSource {
  /** Whether a definition has the id `id`. */
  has(id: string): boolean;
  /** The definition with the id `id`; called only after `has(id)` returned true. */
  get(id: string): EntityDefinitionBase;
}

/**
 * A controller given to one entity at spawn, in place of its definition's (architecture 11 §2,
 * 18 §8): a bot Legend's `bot-legend` controller, its difficulty and its lane in `memory`.
 */
export type ControllerSpawn = {
  readonly controllerId: ControllerId;
  readonly profileId: string;
  /** The brain's memory before its first decision. */
  readonly memory: AiMemory;
};

/** Where a new entity appears and, for entities that fight, on which team. */
export type Placement = {
  readonly position: Vec2;
  readonly team?: Team;
  /** The lane a lane structure stands on (`MapLane.id`). */
  readonly laneId?: string;
  /** The map feature the entity is built from (`MapFeature.id`); the factory links it (`MapFeatureLink`). */
  readonly mapFeatureId?: string;
  /** A controller for this entity alone, in place of its definition's (a bot Legend). */
  readonly controller?: ControllerSpawn;
  /**
   * The direction a unit faces until it first moves or attacks, of any length (DEC-216 (6)). A
   * unit given none, or a zero one, starts at `INITIAL_FACING`.
   */
  readonly facing?: Vec2;
  /** The ground a zone covers, as polygons in world units (zones only, `ZoneArea`). */
  readonly area?: readonly Polygon[];
  /**
   * The Legend spec whose kit, passive and start weapon a Legend equips (`RosterSlot.specId`); the
   * Legend keeps it. Absent = it has none: its class's `defaultKit`, `defaultPassiveId`
   * (`passiveOf`, DEC-361) and default weapon.
   */
  readonly specId?: string;
};

/**
 * Where a Legend finds the weapon its definition names (architecture 05 §10). A
 * `ContentCatalogue<WeaponDefinition>` satisfies it.
 */
export interface WeaponSource {
  /** Whether a weapon has the id `id`. */
  has(id: string): boolean;
  /** The weapon with the id `id`. */
  get(id: string): WeaponDefinition;
}

/**
 * Where a Legend finds the spec a `Placement.specId` names, for its kit and start weapon (ADR 0026
 * decision 1; DEC-387).
 * A `ContentCatalogue<LegendSpecDefinition>` satisfies it.
 */
export interface LegendSpecSource {
  /** Whether a spec has the id `id`. */
  has(id: string): boolean;
  /** The spec with the id `id`. */
  get(id: string): LegendSpecDefinition;
}

/**
 * Where a turret finds the ammo its definition names (architecture 07 §5). A
 * `ContentCatalogue<TurretAmmoDefinition>` (`loadTurrets().ammo`) satisfies it.
 */
export interface TurretAmmoSource {
  /** Whether an ammo has the id `id`. */
  has(id: string): boolean;
  /** The ammo with the id `id`. */
  get(id: string): TurretAmmoDefinition;
}
