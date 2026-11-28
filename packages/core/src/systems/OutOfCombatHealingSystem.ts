import { CombatClock } from '../components/CombatClock';
import { Health } from '../components/Health';
import { Transform } from '../components/Transform';
import type { OutOfCombatHealing } from '../content/healing/outOfCombatHealing.types';
import type { Entity } from '../entities/Entity';
import { Structure } from '../entities/structures/Structure';
import type { GameState } from '../state/GameState';
import { HealingZones } from './HealingZones';
import type { BonusZone, HealRule } from './OutOfCombatHealingSystem.types';
import type { System, SystemContext } from './System.types';

/**
 * Heals every living Legend and mob over time once it is out of combat (DEC-188, amended by
 * DEC-215 and DEC-225). A unit is in combat from the tick it deals or takes damage
 * (`damage-applied`, attacker and target, kept in its `CombatClock`) until `delayTicks` pass. A
 * blocked or zero-damage hit emits no `damage-applied`, so it puts neither side in combat (DEC-225
 * Q-F) and does not mark a structure as under attack (DEC-225 Q-D). Out of combat a unit regains a
 * flat share of its max health per second. While its centre point is in the zone (`HealingZones`)
 * of a living friendly structure that `structureBonuses` lists and that has taken no damage for
 * `structureQuietTicks`, that structure's bonus is added. Only hits on the structure itself
 * count: a hit on a Stronghold's walls, gates or turrets, or on its palace map object, has its own
 * target id (DEC-215 (2), DEC-225 Q-G).
 * Two zones never overlap (DEC-215 (1)), so the first zone that holds the unit gives its bonus.
 * This heal only adds to health, so a heal from another source (an allied Legend's) in the same
 * tick adds to it (DEC-215 (1)). Structures are never healed, nor the dead, and health never
 * passes max. Talks to the damage systems only through events. Runs after every system that deals
 * damage and before `DeathSystem`, so a unit killed this tick stays dead.
 *
 * The rate is one flat number for every Legend and mob (owner, MVP). A family with its own rule
 * in `content.familyRules` heals by that delay and rate instead, with no structure bonus (DEC-74:
 * the Sovereign heals slowly after 90 s). Other families never heal. A per-class rate would
 * replace the family lookup in `rules` with one keyed by the unit's definition id.
 */
export class OutOfCombatHealingSystem implements System {
  public readonly name = 'out-of-combat-healing';
  private readonly zones: HealingZones;
  /** By unit family, how it heals; a family not listed never heals. */
  private readonly rules: ReadonlyMap<string, HealRule>;

  /**
   * @param state - The match whose events this system listens to; its map sets the Strongholds'
   *   zones.
   * @param content - The rates, delays and structure bonuses, loaded (`loadOutOfCombatHealing`):
   *   ticks and rates per tick.
   */
  public constructor(
    state: GameState,
    private readonly content: OutOfCombatHealing,
  ) {
    this.zones = new HealingZones(state.world?.definition);
    const { delayTicks, healthFractionPerTick, familyRules } = content;
    const base: HealRule = { delayTicks, healthFractionPerTick, hasStructureBonus: true };
    this.rules = new Map<string, HealRule>([
      ['legend', base],
      ['mob', base],
      ...Object.entries(familyRules).map(([family, rule]): [string, HealRule] => [
        family,
        { ...rule, hasStructureBonus: false },
      ]),
    ]);
    state.events.on('damage-applied', ({ targetId, source }) => {
      const target = state.entities.get(targetId);
      if (target !== undefined) OutOfCombatHealingSystem.clockOf(target).recordHurt(state.tick);
      const attacker =
        source.attackerId === null ? undefined : state.entities.get(source.attackerId);
      if (attacker !== undefined) {
        OutOfCombatHealingSystem.clockOf(attacker).recordDealt(state.tick);
      }
    });
  }

  /** Heals this tick's out-of-combat Legends, mobs and families with their own rule, in store order. */
  public update({ state }: SystemContext): void {
    const zones = this.quietZones(state);
    state.entities.forEach((entity) => {
      const rule = this.rules.get(entity.family);
      const health = entity.findComponent(Health);
      if (
        rule === undefined ||
        health === undefined ||
        health.isDead ||
        health.current >= health.max ||
        state.tick - (entity.findComponent(CombatClock)?.activeTick ?? 0) < rule.delayTicks
      ) {
        return;
      }
      const team = state.entities.teamOf(entity.id);
      const position = entity.findComponent(Transform)?.position;
      const bonus =
        !rule.hasStructureBonus || position === undefined
          ? 0
          : (zones.find((zone) => zone.team === team && zone.zone.contains(position))
              ?.bonusPerTick ?? 0);
      health.heal(health.max * (rule.healthFractionPerTick + bonus));
    });
  }

  /** The zones of the living structures with a bonus that are quiet (`structureQuietTicks`). */
  private quietZones(state: GameState): BonusZone[] {
    const zones: BonusZone[] = [];
    state.entities.forEach((entity) => {
      if (!(entity instanceof Structure)) return;
      const bonus = this.content.structureBonuses[entity.kind];
      if (
        bonus === undefined ||
        entity.findComponent(Health)?.isDead !== false ||
        state.tick - (entity.findComponent(CombatClock)?.hurtTick ?? 0) <
          this.content.structureQuietTicks
      ) {
        return;
      }
      const team = state.entities.teamOf(entity.id);
      const zone = this.zones.zoneOf(bonus.zone, entity, team);
      if (zone !== undefined) {
        zones.push({ team, bonusPerTick: bonus.fractionPerTick, zone });
      }
    });
    return zones;
  }

  /** The entity's `CombatClock`, added on its first fight (as `StuckSystem` adds `ChaseWatch`). */
  private static clockOf(entity: Entity): CombatClock {
    let clock = entity.findComponent(CombatClock);
    if (clock === undefined) {
      clock = new CombatClock();
      entity.addComponent(clock);
    }
    return clock;
  }
}
