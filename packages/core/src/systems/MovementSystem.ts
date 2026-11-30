import { Jump } from '../components/Jump';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import { addInto } from '../utils/vec2';
import type { MutableVec2 } from '../utils/vec2.types';
import type { System, SystemContext } from './System.types';

/**
 * Moves every entity that has `Movement` and `Transform`, in store order: one tick of
 * acceleration toward its heading (or of slowing down without one), then the velocity plus this
 * tick's forced motion (dashes and knock-backs, `Movement.push`) is added to the position in one
 * move, so `CollisionSystem` sweeps both against walls and world bounds alike. The entity faces
 * the way it walked, its own velocity (DEC-192): a still entity keeps its facing, and forced motion
 * does not turn it. An airborne entity (`Jump`, DEC-390) walks and faces by its takeoff velocity
 * (momentum) instead, while its `Movement` still follows the input for the next takeoff. Statuses
 * scale the top speed (`moveSpeed`) and the rate at which it speeds up toward a heading
 * (`acceleration`, Berserk), or hold the entity's own walking (`cannot-move`; a unit with momentum
 * slides to a stop instead, DEC-330); forced motion still moves a stunned or airborne entity (Slam
 * knocks back and up at once). A status that steers the entity (Fear) gives this tick's heading in
 * place of its own (`StatusEffects.steering`, set by `StatusSteeringSystem`); a zero heading (a
 * cower) slows it to a stop. While the match holds units idle (`state.match.isIdleHeld`, the
 * countdown) every entity is held at once (`Movement.hold`), forced motion included, which waits
 * for the hold to end. A pending push (`Movement.pushBy`, a boss's knockback or charge) is added to
 * the step once, held, airborne or not. Allocates nothing per entity (architecture 10 §2).
 */
export class MovementSystem implements System {
  public readonly name = 'movement';

  private readonly step: MutableVec2 = { x: 0, y: 0 };

  /** Advances every moving entity by one tick. */
  public update({ state }: SystemContext): void {
    const isHeld = state.match.isIdleHeld;
    state.entities.forEach((entity) => {
      const movement = entity.findComponent(Movement);
      const transform = entity.findComponent(Transform);

      if (movement !== undefined && transform !== undefined) {
        const statuses = entity.findComponent(StatusEffects);
        if (isHeld) {
          movement.hold();
        } else {
          movement.advance(
            statuses?.has('cannot-move') === true ? 0 : (statuses?.multiplier('moveSpeed') ?? 1),
            statuses?.steering?.heading,
            statuses?.multiplier('acceleration') ?? 1,
          );
        }
        const jump = entity.findComponent(Jump);
        // No steering in the air: the takeoff velocity holds until landing (DEC-420). A pending
        // push (a knockback) moves even a held or airborne unit once; it does not turn it.
        const velocity = jump?.isAirborne === true ? jump.velocity : movement.velocity;
        const step = movement.takeStep(velocity);
        if (isHeld || !movement.isForced) {
          transform.moveBy(step);
        } else {
          transform.moveBy(addInto(this.step, step, movement.takeForcedStep()));
        }
        transform.face(velocity);
      }
    });
  }
}
