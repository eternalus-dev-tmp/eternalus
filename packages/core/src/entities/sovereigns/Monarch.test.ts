import { expect, it } from 'vitest';

import { Health } from '../../components/Health';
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
