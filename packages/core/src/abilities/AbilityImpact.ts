import type { ProjectileHit, ProjectileImpact } from '../combat/ProjectileImpact.types';
import { Transform } from '../components/Transform';
import type { EntityId } from '../state/EntityStore.types';
import type { GameState } from '../state/GameState';
import type { HitEffects } from './HitEffects';

/**
 * An ability's shot landing (architecture 05 §3, §10; Hamstring): the step's `onHit` steps run as
 * one cast on the struck body (`HitEffects.runCast`), placed from where the shot touched it to
 * its position. They are credited to the shot's owner under the ability and grow by the scaling
 * and the caster's level the shot carries from its cast, so the owner may be dead or gone.
 */
export class AbilityImpact implements ProjectileImpact<'ability'> {
  /** @param hits - Runs the steps as one cast. */
  public constructor(private readonly hits: Pick<HitEffects, 'runCast'>) {}

  /**
   * Runs the shot's `onHit` steps on the body. A hit on bare ground (no body) lands on nothing;
   * the steps do not run when the body has no position, but the body is still the one it landed
   * on, for the owner's hit record.
   */
  public land(state: GameState, hit: ProjectileHit<'ability'>): readonly EntityId[] {
    const { bodyId } = hit;
    if (bodyId === null) {
      return [];
    }
    const body = state.entities.get(bodyId)?.findComponent(Transform)?.position;
    if (body !== undefined) {
      const { abilityId, slot, onHit, scaling, casterLevel } = hit.impact;
      this.hits.runCast(
        state,
        { casterId: hit.ownerId, sourceId: abilityId, slot, steps: onHit, scaling, casterLevel },
        // A copy, as `afterHit` makes: the placement does not alias the live `Transform` position.
        { from: hit.point, to: { x: body.x, y: body.y } },
        bodyId,
      );
    }
    return [bodyId];
  }
}
