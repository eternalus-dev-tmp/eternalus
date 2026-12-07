import type { GameState } from '../state/GameState';
import type { DamageHit, DamageStep } from './DamageStep.types';

/** A Sovereign takes no damage while a living friendly BuffTower protects it (DEC-73). */
export class SovereignProtectionStep implements DamageStep {
  public readonly name = 'sovereign-protection';

  /** Blocks a hit only while this Sovereign's own team still has a living BuffTower. */
  public adjust({ targetId, amount }: DamageHit, state: GameState): number {
    const target = state.entities.get(targetId);
    return target !== undefined && state.isSovereignProtected(target) ? 0 : amount;
  }
}
