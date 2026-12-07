import { describe, expect, it } from 'vitest';

import { Abilities } from '../components/Abilities';
import { Combat } from '../components/Combat';
import { Loadout } from '../components/Loadout';
import { KNIGHT } from '../content/legends/specs/knight';
import { LEGEND_SPECS } from '../content/legends/specs/legendSpecCatalogue';
import { Jump } from '../components/Jump';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadWeapons } from '../content/weapons/loadWeapons';
import type { AuthoredWeaponDefinition } from '../content/weapons/weapons.types';
import { Magus } from './legends/Magus';
import { Sentinel } from './legends/Sentinel';
import { Warrior } from './legends/Warrior';

const TEST_TALONS: AuthoredWeaponDefinition = {
  id: 'test-talons',
  displayName: 'Test talons',
  weaponClass: 'glove',
  attacks: [{ strategy: 'melee', damage: 50, reach: 1.5, interval: 0.5 }],
  allowedClasses: 'any',
  uniqueTo: null,
};
const WEAPONS = loadWeapons(30, [TEST_TALONS]);
const WARRIOR = loadDefaultContent(30).get('warrior');
const ARMED_WARRIOR = { ...WARRIOR, defaultLoadout: { primaryWeaponId: 'test-talons' } };
const PLACEMENT = { position: { x: 0, y: 0 }, team: 'light' } as const;

describe('Legend', () => {
  it('keeps the spec its spawn context names, and null without one (DEC-378 (2))', () => {
    const knight = new Warrior('entity-1', 'warrior');
    const plain = new Warrior('entity-2', 'warrior');

    knight.spawn({
      ...PLACEMENT,
      definition: ARMED_WARRIOR,
      weapons: loadWeapons(30),
      specs: LEGEND_SPECS,
      specId: 'knight',
    });
    plain.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR, weapons: WEAPONS });

    expect([knight.specId, plain.specId]).toEqual(['knight', null]);
  });

  it('builds its Combat from its default weapon', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR, weapons: WEAPONS });

    const combat = legend.getComponent(Combat);
    expect(combat.weaponId).toBe('test-talons');
    // The weapon's 1.5 m plus the Warrior's class reach of 2 m (DEC-305).
    expect(combat.attack).toMatchObject({ damage: 50, reach: 3.5, interval: 15 });
  });

  it('builds its Combat from its shipped default weapon', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({ ...PLACEMENT, definition: WARRIOR, weapons: loadWeapons(30) });

    const combat = legend.getComponent(Combat);
    expect(combat.weaponId).toBe('raptor-talons');
    // Talons 1 m plus the Warrior's 2 m (DEC-305), a 90 degree sweep (DEC-304).
    expect(combat.attack).toMatchObject({
      strategy: 'melee-sweep',
      damage: 45,
      reach: 3,
      interval: 21,
      arcDegrees: 90,
    });
  });

  it('adds the class reach to the melee attack of each class and not to the staff shot (DEC-305)', () => {
    const content = loadDefaultContent(30);
    const CLASSES = { warrior: Warrior, sentinel: Sentinel, magus: Magus };
    const reachOf = (kind: 'warrior' | 'sentinel' | 'magus', mode: 'basic' | 'melee') => {
      const legend = new CLASSES[kind]('entity-1', kind);
      legend.spawn({ ...PLACEMENT, definition: content.get(kind), weapons: loadWeapons(30) });
      return legend.getComponent(Combat).setTarget('t', mode)
        ? legend.getComponent(Combat).attack.reach
        : undefined;
    };

    expect(reachOf('warrior', 'basic')).toBe(3);
    expect(reachOf('sentinel', 'basic')).toBe(6);
    expect(reachOf('magus', 'melee')).toBe(4);
    expect(reachOf('magus', 'basic')).toBe(15);
  });

  it('can jump, standing on the ground with the key released (DEC-390)', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({ ...PLACEMENT, definition: WARRIOR, weapons: loadWeapons(30) });

    expect(legend.getComponent(Jump).fields).toEqual([false, null, 0, 0]);
  });

  it('throws when it names a weapon but was spawned without a weapon source', () => {
    const legend = new Warrior('entity-1', 'warrior');

    expect(() => {
      legend.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR });
    }).toThrow('Legend "entity-1" needs a weapon source to equip "test-talons".');
  });

  it('throws when its weapon has no attacks', () => {
    const legend = new Warrior('entity-1', 'warrior');
    const unarmed = { has: () => true, get: () => ({ ...TEST_TALONS, attacks: [] }) };

    expect(() => {
      legend.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR, weapons: unarmed });
    }).toThrow('Legend "entity-1": weapon "test-talons" has no attacks.');
  });

  describe('its ability bar', () => {
    const SHIPPED_WEAPONS = loadWeapons(30);

    const barOf = (legend: Warrior) =>
      legend.getComponent(Abilities).slots.map(({ slot, abilityId }) => [slot, abilityId]);

    it('equips its class kit by default: keys 1-3 the abilities, key 4 the ultimate (DEC-209 (2))', () => {
      const legend = new Warrior('entity-1', 'warrior');

      legend.spawn({ ...PLACEMENT, definition: WARRIOR, weapons: SHIPPED_WEAPONS });

      expect(barOf(legend)).toEqual([
        ['ability-1', 'blade-runner'],
        ['ability-2', 'veil'],
        ['ability-3', 'hamstring'],
        ['ability-4', 'fury'],
        ['gadget-1', null],
        ['gadget-2', null],
        ['default-action', null],
        ['granted', null],
      ]);
    });

    it('equips its spec’s own kit when the spawn names a spec that has one, else the class kit', () => {
      const own = { abilities: ['veil', 'hamstring', 'blade-runner'], ultimate: 'fury' } as const;
      const ownKnight = {
        has: (id: string) => id === 'knight',
        get: () => ({ ...KNIGHT, kit: own }),
      };
      const withKit = new Warrior('entity-1', 'warrior');
      const withoutKit = new Warrior('entity-2', 'warrior');

      withoutKit.spawn({
        ...PLACEMENT,
        definition: WARRIOR,
        weapons: SHIPPED_WEAPONS,
        specs: LEGEND_SPECS,
        specId: 'knight',
      });
      withKit.spawn({
        ...PLACEMENT,
        definition: WARRIOR,
        weapons: SHIPPED_WEAPONS,
        specs: ownKnight,
        specId: 'knight',
      });

      expect(barOf(withoutKit)[0]).toEqual(['ability-1', 'blade-runner']);
      expect(barOf(withKit).slice(0, 4)).toEqual([
        ['ability-1', 'veil'],
        ['ability-2', 'hamstring'],
        ['ability-3', 'blade-runner'],
        ['ability-4', 'fury'],
      ]);
    });

    it('has its spec’s own passive, else its class’s default passive (DEC-361)', () => {
      const withDefault = { ...WARRIOR, defaultPassiveId: 'class-passive' };
      const ownKnight = {
        has: (id: string) => id === 'knight',
        get: () => ({ ...KNIGHT, passiveId: 'own-passive' }),
      };
      const passiveOf = (spawn: object) => {
        const legend = new Warrior('entity-1', 'warrior');
        legend.spawn({ ...PLACEMENT, definition: withDefault, weapons: SHIPPED_WEAPONS, ...spawn });
        return legend.getComponent(Abilities).passiveId;
      };

      expect(passiveOf({})).toBe('class-passive');
      expect(passiveOf({ specs: LEGEND_SPECS, specId: 'knight' })).toBe('class-passive');
      expect(passiveOf({ specs: ownKnight, specId: 'knight' })).toBe('own-passive');
    });

    it('holds the Zealot’s bow as a second weapon and its swap on gadget-1; other specs hold one weapon (DEC-303)', () => {
      const zealot = new Warrior('entity-1', 'warrior');
      const knight = new Warrior('entity-2', 'warrior');
      const noSpec = new Warrior('entity-3', 'warrior');
      const spawnAs = (legend: Warrior, specId?: string) => {
        legend.spawn({
          ...PLACEMENT,
          definition: WARRIOR,
          weapons: SHIPPED_WEAPONS,
          specs: LEGEND_SPECS,
          ...(specId !== undefined && { specId }),
        });
      };

      spawnAs(zealot, 'assassin');
      spawnAs(knight, 'knight');
      spawnAs(noSpec);

      const loadout = zealot.getComponent(Loadout);
      expect(loadout.inHand.weaponId).toBe('raptor-talons');
      expect(loadout.isSecondaryInHand).toBe(false);
      expect(loadout.swap()?.weaponId).toBe('obsidian-bow');
      expect(barOf(zealot).slice(4, 6)).toEqual([
        ['gadget-1', 'weapon-swap'],
        ['gadget-2', null],
      ]);
      // The Knight starts with its spec's own weapon, the dual blades (DEC-387).
      for (const [legend, weaponId] of [
        [knight, 'dual-blades'],
        [noSpec, 'raptor-talons'],
      ] as const) {
        expect(legend.getComponent(Loadout).inHand.weaponId).toBe(weaponId);
        expect(legend.getComponent(Loadout).swap()).toBeNull();
        expect(barOf(legend).slice(4, 6)).toEqual([
          ['gadget-1', null],
          ['gadget-2', null],
        ]);
      }
    });

    it('loads each weapon once at spawn: Combat arms itself with the weapon Loadout holds', () => {
      const looked: string[] = [];
      const counted = {
        has: (id: string) => SHIPPED_WEAPONS.has(id),
        get: (id: string) => {
          looked.push(id);
          return SHIPPED_WEAPONS.get(id);
        },
      };
      const zealot = new Warrior('entity-1', 'warrior');

      zealot.spawn({
        ...PLACEMENT,
        definition: WARRIOR,
        weapons: counted,
        specs: LEGEND_SPECS,
        specId: 'assassin',
      });

      expect(looked).toEqual(['raptor-talons', 'obsidian-bow']);
      expect(zealot.getComponent(Combat).weaponId).toBe('raptor-talons');
    });

    it('throws for a spec that does not exist or belongs to another class', () => {
      for (const specId of ['no-such-spec', 'oracle']) {
        const legend = new Warrior('entity-1', 'warrior');
        expect(() => {
          legend.spawn({
            ...PLACEMENT,
            definition: WARRIOR,
            weapons: SHIPPED_WEAPONS,
            specs: LEGEND_SPECS,
            specId,
          });
        }).toThrow(`cannot use the spec "${specId}"`);
      }
    });

    it('reads specs only from the injected spec source, and throws when a spec is named without one', () => {
      const legend = new Warrior('entity-1', 'warrior');
      const noSpecs = { has: () => false, get: () => KNIGHT };

      expect(() => {
        legend.spawn({
          ...PLACEMENT,
          definition: WARRIOR,
          weapons: SHIPPED_WEAPONS,
          specs: noSpecs,
          specId: 'knight',
        });
      }).toThrow('cannot use the spec "knight"');
      expect(() => {
        new Warrior('entity-2', 'warrior').spawn({
          ...PLACEMENT,
          definition: WARRIOR,
          weapons: SHIPPED_WEAPONS,
          specId: 'knight',
        });
      }).toThrow('Legend "entity-2" needs a spec source to use the spec "knight".');
    });
  });
});
