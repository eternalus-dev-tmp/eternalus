import { Health } from '../../components/Health';
import { Transform } from '../../components/Transform';
import type { UnitAttack } from '../../content/units/units.types';
import type { EntityId } from '../../state/EntityStore.types';
import type { Entity } from '../Entity';
import { Unit } from '../Unit';
import type { AttackContext, AttackStrategy } from './AttackStrategy.types';
import { MeleeAttackStrategy } from './MeleeAttackStrategy';

/**
 * The Monarch's swing hits its target and other hostile units in reach in front of it. It finds
 * the other units through the neighbour index (`state.space`, DEC-480 (6)), in store order; with
 * no index (a match with no map) it hits only its target.
 */
export class CleaveAttackStrategy implements AttackStrategy {
  private readonly melee = new MeleeAttackStrategy();

  /**
   * @param bodyRadius - The farthest any unit's body reaches from its centre
   *   (`LARGEST_BODY_RADIUS`). Reach counts body edge to body edge and the index holds only
   *   centres, so the search covers the attacker's body, its reach and a target's body.
   */
  public constructor(private readonly bodyRadius: number) {}

  /** Applies one melee hit per eligible unit, with the primary target first. */
  public attack(
    attacker: Entity,
    targetId: EntityId,
    attack: UnitAttack,
    context: AttackContext,
  ): void {
    const { entities, space } = context.state;
    const origin = attacker.getComponent(Transform).position;
    const aim = entities.get(targetId)?.findComponent(Transform)?.position;
    if (aim === undefined) return;

    const dx = aim.x - origin.x;
    const dy = aim.y - origin.y;
    const team = entities.teamOf(attacker.id);
    this.melee.attack(attacker, targetId, attack, context);
    if (space === null) return;
    // One buffer per swing keeps the strategy stateless (04 §4); only the Kings cleave.
    const found = new Int32Array(space.count);
    // ponytail: the search widens by the largest body twice, so its area grows with the square of
    // that body; give the index unit radii (10 §5) when a cleave search gets slow.
    const radius = attack.reach + 2 * this.bodyRadius;
    const count = space.queryCircle(origin.x, origin.y, radius, found);
    for (let at = 0; at < count; at += 1) {
      const candidate = entities.get(space.idAt(found[at] ?? 0));
      if (
        !(candidate instanceof Unit) ||
        candidate.id === targetId ||
        entities.teamOf(candidate.id) === team ||
        candidate.getComponent(Health).isDead ||
        !entities.isInReach(attacker.id, candidate.id)
      )
        continue;
      const position = candidate.getComponent(Transform).position;
      if ((position.x - origin.x) * dx + (position.y - origin.y) * dy > 0) {
        this.melee.attack(attacker, candidate.id, attack, context);
      }
    }
  }
}
