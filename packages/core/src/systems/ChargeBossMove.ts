import { Movement } from '../components/Movement';
import type { BossMoveOf } from '../content/ai/ai.types';
import type { BossMoveEffect, BossMoveLanding } from './BossMoveSystem.types';
import { reachInZone, unitsAlong } from './unitsAlong';

/**
 * The `charge` boss move: the boss dashes `length` metres along its facing, cut short where its
 * zone (its guard post's circle) ends, and every unit on its path takes `damage`: the strip
 * `width` wide ahead of it, out to `length` past its drawn body (DEC-429) and inside the zone
 * (`unitsAlong`). The dash is `Movement.pushBy` on the boss, so it moves on the next movement step
 * and stops at walls; the hits are taken on the whole path, before the dash.
 */
export class ChargeBossMove implements BossMoveEffect<'charge'> {
  /** Hits every unit on the path, in id order, then pushes the boss along it. */
  public land(move: BossMoveOf<'charge'>, landing: BossMoveLanding): void {
    for (const id of unitsAlong(landing, move.length, move.width)) {
      landing.strike(id, move.damage);
    }
    const length = reachInZone(landing, move.length);
    const { facing } = landing;
    landing.state.entities
      .get(landing.bossId)
      ?.findComponent(Movement)
      ?.pushBy({ x: facing.x * length, y: facing.y * length });
  }
}
