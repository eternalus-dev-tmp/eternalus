import { Transform } from '../../components/Transform';
import type { UnitAttack } from '../../content/units/units.types';
import type { Entity } from '../Entity';
import type { AttackAim, AttackContext, AttackStrategy } from './AttackStrategy.types';
import { weaponSourceOf } from './weaponSourceOf';

/** Hits the target in the same tick, through the damage pipeline, then runs the hit's effects. */
export class MeleeAttackStrategy implements AttackStrategy {
  /**
   * Deals `attack.damage` to the target. The source is the attacker and its weapon
   * (`weaponSourceOf`). The hit comes from the attacker's position (DEC-381), so a hit from behind
   * a big boss gets its bonus. The hit lands in this tick, so its `onHit` effects run here too (05
   * §10), after the damage, and it is recorded as the attack's hit (`EntityStore.recordHits`). An
   * aim with no target is a whiff: it hits nothing (a one-target attack has no area, DEC-184 is
   * about weapons). So is a target that ignores hits (`EntityStore.ignoresHits`: it takes no damage
   * now): no damage, no on-hit step, no hit (DEC-317 addendum). The Cathedral gem takes the hit, so
   * it strikes back (DEC-292).
   */
  public attack(
    attacker: Entity,
    { targetId }: AttackAim,
    attack: UnitAttack,
    { state, damage, hits }: AttackContext,
  ): void {
    if (targetId === null || state.entities.ignoresHits(targetId)) {
      return;
    }
    const position = attacker.findComponent(Transform)?.position;
    damage.apply(
      state,
      targetId,
      attack.damage,
      weaponSourceOf(attacker),
      position === undefined ? undefined : { origin: position },
    );
    hits?.afterHit(state, attacker.id, targetId, attack);
    state.entities.recordHits(attacker.id, [targetId], state.tick);
  }
}
