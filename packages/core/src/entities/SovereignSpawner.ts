import type { Throne } from '../content/maps/maps.types';
import { MONARCH } from '../content/sovereigns/monarch';
import type { GameEventMap } from '../state/GameEvents.types';
import type { GameState } from '../state/GameState';
import type { EntityFactory } from './EntityFactory';

/**
 * How the match setup adds each team's Sovereign: `Simulation` creates each King with it when it
 * builds the match, before any other unit (DEC-435). Setup, as `LegendSpawner` is for the roster.
 * The map finds the thrones (`thronesOf`, map/); this class only builds the Kings on them.
 */
export class SovereignSpawner {
  /** @param factory - Where the `monarch` definition and its kind are looked up and built. */
  public constructor(private readonly factory: EntityFactory) {}

  /**
   * Creates one Sovereign (the `monarch` definition) on each throne, facing the enemy Stronghold,
   * with its throne room (DEC-461, HC-B77 (1)). It does not announce them: the caller emits each
   * `entity-spawned` once the system pipeline listens.
   *
   * @returns Each Sovereign's `entity-spawned` payload, in `thrones` order.
   */
  public spawn(state: GameState, thrones: readonly Throne[]): GameEventMap['entity-spawned'][] {
    return thrones.map(({ team, position, throneRoom }) => {
      const { kind } = this.factory.definitions.get(MONARCH.id);
      const entity = this.factory.create(kind, MONARCH.id, {
        team,
        position,
        throneRoom,
        ...state.world?.startFacing(team, position),
      });
      state.entities.add(entity);
      return { entityId: entity.id, kind, team };
    });
  }
}
