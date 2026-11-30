import { describe, expect, it } from 'vitest';

import { Combat } from '../components/Combat';
import { Jump } from '../components/Jump';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { loadWeapons } from '../content/weapons/loadWeapons';
import type { WeaponDefinition } from '../content/weapons/weapons.types';
import { Warrior } from './legends/Warrior';

const TEST_TALONS: WeaponDefinition = {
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

    knight.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR, weapons: WEAPONS, specId: 'knight' });
    plain.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR, weapons: WEAPONS });

    expect([knight.specId, plain.specId]).toEqual(['knight', null]);
  });

  it('builds its Combat from its default weapon', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({ ...PLACEMENT, definition: ARMED_WARRIOR, weapons: WEAPONS });

    const combat = legend.getComponent(Combat);
    expect(combat.weaponId).toBe('test-talons');
    expect(combat.attack).toMatchObject({ damage: 50, reach: 1.5, interval: 15 });
  });

  it('builds its Combat from the weapon its spawn loadout names, over the default', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({
      ...PLACEMENT,
      definition: WARRIOR,
      weapons: loadWeapons(30),
      loadout: { classId: 'warrior', specId: 'knight', primaryWeaponId: 'wuuthrad' },
    });

    expect(legend.getComponent(Combat).weaponId).toBe('wuuthrad');
  });

  it('takes a spawn loadout with no Legend field for no loadout, and keeps the default weapon', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({
      ...PLACEMENT,
      definition: WARRIOR,
      weapons: loadWeapons(30),
      loadout: { classId: 'warrior', primaryWeaponId: 'wuuthrad' },
    });

    expect(legend.getComponent(Combat).weaponId).toBe('raptor-talons');
  });

  it('builds its Combat from its shipped default weapon', () => {
    const legend = new Warrior('entity-1', 'warrior');

    legend.spawn({ ...PLACEMENT, definition: WARRIOR, weapons: loadWeapons(30) });

    const combat = legend.getComponent(Combat);
    expect(combat.weaponId).toBe('raptor-talons');
    expect(combat.attack).toMatchObject({ damage: 45, reach: 1.5, interval: 21 });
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
});
