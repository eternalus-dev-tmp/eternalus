import { expect, it } from 'vitest';

import { Health } from '../../components/Health';
import { ThroneRoom } from '../../components/ThroneRoom';
import { WinObjective } from '../../components/WinObjective';
import { createDefaultGameConfig } from '../../config/defaultGameConfig';
import { loadDefaultContent } from '../../content/loadDefaultContent';
import { createDefaultEntityRegistry } from '../defaultEntityRegistry';
import { EntityFactory } from '../EntityFactory';
import { Sovereign } from '../Sovereign';

it('creates a team Sovereign with health and the generic win objective', () => {
  const content = loadDefaultContent(createDefaultGameConfig().tickRate);
  const factory = new EntityFactory(createDefaultEntityRegistry(), content);
  const king = factory.create('monarch', 'monarch', { position: { x: 10, y: 20 }, team: 'light' });

  expect(king).toBeInstanceOf(Sovereign);
  expect(king.family).toBe('sovereign');
  expect(king.hasComponent(WinObjective)).toBe(true);
  expect(king.getComponent(Health).current).toBe(content.get('monarch').baseHealth);
});

it('keeps the throne room it spawns with, its spawn position as the throne point, and has none without one (DEC-461)', () => {
  const content = loadDefaultContent(createDefaultGameConfig().tickRate);
  const factory = new EntityFactory(createDefaultEntityRegistry(), content);
  const throneRoom = { x: 0, y: 10, width: 12, height: 20 };
  const king = factory.create('monarch', 'monarch', {
    position: { x: 10, y: 20 },
    team: 'light',
    throneRoom,
  });
  const roomless = factory.create('monarch', 'monarch', {
    position: { x: 10, y: 20 },
    team: 'dark',
  });

  expect(king.getComponent(ThroneRoom).throne).toEqual({ x: 10, y: 20 });
  expect(king.getComponent(ThroneRoom).bounds).toEqual(throneRoom);
  expect(roomless.hasComponent(ThroneRoom)).toBe(false);
  expect(() =>
    factory.create('monarch', 'monarch', {
      position: { x: 30, y: 20 },
      team: 'light',
      throneRoom,
    }),
  ).toThrow(/inside its box/);
});
