import type { HealthCondition } from '../content/abilities/AbilityDefinition.types';
import type { AreaHitQuery } from '../state/AreaHitQuery';
import type { AreaAim, AreaAttacker } from '../state/AreaHitQuery.types';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { AreaShape, ShapePlacement, ShapeSpec } from './shapes/AreaShape.types';
import type { TargetFilter } from './TargetQuery.types';

/** The aim of a step run with none: it aims at no body and no point. */
const NO_AIM: AreaAim = { targetId: null, point: null };

/**
 * Finds what an effect step hits (plan arch call 10): the step's shape placed at `placement`, as
 * the one hit rule for areas sees it (`AreaHitQuery`, DEC-322 (3)), the rule weapon sweeps use. It
 * returns the live entities with a position and health that the shape overlaps, filtered by team
 * relative to the caster, sorted by id, so every run hits in the same order. A body with an
 * outline (a house, a wall, a fort, a structure footprint) is tested by its polygons, as a basic
 * attack reaches it; any other body by its circle. A walk-on outline is hit only when the cast
 * aims at it, and a body that ignores hits (`EntityStore.ignoresHits`) is not hit. A filter's
 * families keep the bodies of those families (the hit rule's own family filter), and its health
 * condition the bodies whose health, read now, meets it (DEC-204).
 */
export class TargetQuery {
  /**
   * @param shapes - Where each shape kind's `AreaShape` is found (the `AbilityRegistry`).
   * @param areas - The match's one hit rule for areas (`Simulation`'s), as weapon sweeps use it.
   */
  public constructor(
    private readonly shapes: { shapeFor(kind: string): AreaShape },
    private readonly areas: Pick<AreaHitQuery, 'find'>,
  ) {}

  /**
   * Every live entity overlapping `shape` at `placement` that passes `filter` for `casterId`, sorted
   * by id.
   *
   * @param aim - What the cast aims at (`CastFacts.aim`); a walk-on outline needs it. Absent: it
   *   aims at nothing.
   * @param caster - The caster's team and position (`CastFacts.caster`); absent, the store's.
   * @throws Error when no `AreaShape` is registered for `shape.kind`.
   */
  public find(
    state: GameState,
    casterId: EntityId,
    shape: ShapeSpec,
    placement: ShapePlacement,
    filter: TargetFilter,
    aim: AreaAim = NO_AIM,
    caster?: AreaAttacker,
  ): readonly EntityId[] {
    const area = this.shapes.shapeFor(shape.kind);
    // `exactOptionalPropertyTypes`: the hit rule's filter takes no `undefined` families.
    const { health, families, ...rule } = filter;
    const found = this.areas.find(
      state.entities,
      casterId,
      {
        overlapsBody: (body) => area.overlaps(shape, placement, body),
        overlapsOutline: (polygon, body) => area.overlapsPolygon(shape, placement, polygon, body),
      },
      aim,
      families === undefined ? rule : { ...rule, families },
      caster,
    );
    return health === undefined
      ? found
      : found.filter((id) => TargetQuery.meets(state.entities.healthFractionOf(id), health));
  }

  /** Whether a health fraction (`undefined` without `Health`) meets `condition`. */
  private static meets(
    fraction: number | undefined,
    { below, atOrAbove }: HealthCondition,
  ): boolean {
    return (
      fraction !== undefined &&
      (below === undefined || fraction < below) &&
      (atOrAbove === undefined || fraction >= atOrAbove)
    );
  }
}
