import type { ControllerSpawn } from './EntityFactory.types';
import { CONTROLLER_IDS } from '../content/ai/controllerIds';
import type { Polygon, Vec2 } from '../utils/geometry.types';
import type { Entity } from './Entity';
import type { LegendSpecSource, TurretAmmoSource, WeaponSource } from './EntityFactory.types';
import { SPAWNABLE_TEAMS } from './SpawnContextReader.constants';
import type {
  DefinitionRef,
  PlacedSpawnContext,
  PositionedSpawnContext,
} from './SpawnContextReader.types';

/**
 * Narrows the spawn context an entity receives in `installComponents` to its position and team,
 * and fails fast when they are missing.
 *
 * @remarks `Entity.spawn` takes `unknown`, so every family accepts the same input as `Entity`
 * (Liskov substitution) and narrows it here, in one place. The definition is the one the
 * `EntityFactory` looked up and matched to the entity's kind, so it is trusted as given.
 */
export class SpawnContextReader {
  /** Creates a reader for the spawn context of `entity`. */
  public constructor(private readonly entity: Entity) {}

  /**
   * Reads a context's position, with the definition the factory put next to it, and its start
   * facing when it gives one.
   *
   * @throws Error when the context has no position, or gives a facing that is not a finite vector.
   */
  public positioned<Definition extends DefinitionRef>(
    context: unknown,
  ): PositionedSpawnContext<Definition> {
    const { definition, position, facing } = SpawnContextReader.fields(context);

    if (!SpawnContextReader.isObject(position)) {
      throw new Error(`Entity "${this.entity.id}" needs a spawn context with a position.`);
    }
    if (facing !== undefined && !SpawnContextReader.isFiniteVector(facing)) {
      throw new Error(
        `Entity "${this.entity.id}" was given a spawn facing that is not a finite vector.`,
      );
    }

    // Safe: the factory looked the definition up and matched it to this kind (04 §6), so it is
    // not checked again; Transform rejects a position that is not a finite point.
    return {
      definition: definition as Definition,
      position: position as Vec2,
      ...(facing !== undefined && { facing }),
    };
  }

  /**
   * Reads a context with a definition, a position and a team, and its controller and start facing
   * when it gives them.
   *
   * @throws Error when `positioned` would, or the team is not light, dark or neutral.
   */
  public placed<Definition extends DefinitionRef>(
    context: unknown,
  ): PlacedSpawnContext<Definition> {
    const positioned = this.positioned<Definition>(context);
    const { team: candidate } = SpawnContextReader.fields(context);
    const team = SPAWNABLE_TEAMS.find((spawnable) => spawnable === candidate);

    if (team === undefined) {
      throw new Error(
        `Entity "${this.entity.id}" needs a spawn context with a team (light, dark or neutral).`,
      );
    }

    const controller = this.controllerOf(SpawnContextReader.fields(context).controller);
    return {
      ...positioned,
      team,
      ...(controller !== undefined && { controller }),
    };
  }

  /**
   * The context's `Placement.controller`, or `undefined` when it gives none.
   *
   * @throws Error when it gives one that is not a known controller with a profile and a memory.
   */
  private controllerOf(candidate: unknown): ControllerSpawn | undefined {
    if (candidate === undefined) {
      return undefined;
    }
    const { controllerId, profileId, memory } = SpawnContextReader.fields(candidate);
    const id = CONTROLLER_IDS.find((known) => known === controllerId);
    if (id === undefined || typeof profileId !== 'string' || !SpawnContextReader.isObject(memory)) {
      throw new Error(
        `Entity "${this.entity.id}" was given a spawn controller that is not a known controller with a profile and a memory.`,
      );
    }
    // Safe: memory is the plain data the spawner wrote (`Placement.controller` is typed).
    return { controllerId: id, profileId, memory: memory as ControllerSpawn['memory'] };
  }

  /**
   * The context's `Placement.area`: a zone's polygons in world units.
   *
   * @throws Error when the context gives no list of polygons of points.
   */
  public area(context: unknown): readonly Polygon[] {
    const { area } = SpawnContextReader.fields(context);
    if (!SpawnContextReader.isArea(area)) {
      throw new Error(`Entity "${this.entity.id}" needs a spawn context with an area.`);
    }
    return area;
  }

  /** A list of point lists; `ZoneArea` then rejects a polygon without 3 finite points. */
  private static isArea(value: unknown): value is readonly Polygon[] {
    return (
      Array.isArray(value) &&
      value.every(
        (polygon) =>
          Array.isArray(polygon) && polygon.every((point) => SpawnContextReader.isObject(point)),
      )
    );
  }

  /** The lane the context places the entity on (a lane structure's `MapLane.id`), or `null`. */
  public laneId(context: unknown): string | null {
    const { laneId } = SpawnContextReader.fields(context);
    return typeof laneId === 'string' ? laneId : null;
  }

  /** The Legend spec the context names (`Placement.specId`), or `null`. */
  public specId(context: unknown): string | null {
    const { specId } = SpawnContextReader.fields(context);
    return typeof specId === 'string' ? specId : null;
  }

  /** The weapon source the factory put in the context, or `null` when it has none. */
  public weapons(context: unknown): WeaponSource | null {
    const { weapons } = SpawnContextReader.fields(context);
    return SpawnContextReader.isWeaponSource(weapons) ? weapons : null;
  }

  /** The Legend spec source the factory put in the context, or `null` when it has none. */
  public specs(context: unknown): LegendSpecSource | null {
    const { specs } = SpawnContextReader.fields(context);
    return SpawnContextReader.isSpecSource(specs) ? specs : null;
  }

  /** The turret ammo source the factory put in the context, or `null` when it has none. */
  public ammo(context: unknown): TurretAmmoSource | null {
    const { ammo } = SpawnContextReader.fields(context);
    return SpawnContextReader.isAmmoSource(ammo) ? ammo : null;
  }

  private static isWeaponSource(value: unknown): value is WeaponSource {
    return SpawnContextReader.isLookup(value);
  }

  private static isSpecSource(value: unknown): value is LegendSpecSource {
    return SpawnContextReader.isLookup(value);
  }

  private static isAmmoSource(value: unknown): value is TurretAmmoSource {
    return SpawnContextReader.isLookup(value);
  }

  /** Whether `value` has `has()` and `get()`, as a content source does. */
  private static isLookup(value: unknown): boolean {
    return (
      SpawnContextReader.isObject(value) &&
      typeof value.has === 'function' &&
      typeof value.get === 'function'
    );
  }

  private static fields(context: unknown): Readonly<Record<string, unknown>> {
    return SpawnContextReader.isObject(context) ? context : {};
  }

  private static isObject(value: unknown): value is Readonly<Record<string, unknown>> {
    return typeof value === 'object' && value !== null;
  }

  private static isFiniteVector(value: unknown): value is Vec2 {
    return (
      SpawnContextReader.isObject(value) &&
      typeof value.x === 'number' &&
      typeof value.y === 'number' &&
      Number.isFinite(value.x) &&
      Number.isFinite(value.y)
    );
  }
}
