import { ThroneRoom } from '../components/ThroneRoom';
import { WinObjective } from '../components/WinObjective';
import { SpawnContextReader } from './SpawnContextReader';
import { Unit } from './Unit';

/**
 * A team-owned fighting unit whose death can end the match (ADR 0021). Given a throne room box at
 * spawn, it keeps its throne room (`ThroneRoom`, DEC-461), with its spawn position as the throne
 * point.
 */
export abstract class Sovereign extends Unit {
  /** Always `'sovereign'`. */
  public override get family(): string {
    return 'sovereign';
  }

  /**
   * Installs the common unit components, marks this unit as a live objective and keeps the throne
   * room the context gives.
   *
   * @throws Error when `Unit.installComponents` throws, or when the throne room is not valid.
   */
  protected override installComponents(context: unknown): void {
    super.installComponents(context);
    this.addComponent(new WinObjective());
    const reader = new SpawnContextReader(this);
    const room = reader.throneRoom(context);
    if (room !== null) {
      this.addComponent(new ThroneRoom(reader.positioned(context).position, room));
    }
  }
}
