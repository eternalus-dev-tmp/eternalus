import { expect, it } from 'vitest';

import { createDefaultGameConfig } from '../../config/defaultGameConfig';
import { loadDefaultContent } from '../../content/loadDefaultContent';
import { createDefaultEntityRegistry } from '../../entities/defaultEntityRegistry';
import { EntityFactory } from '../../entities/EntityFactory';
import { GameState } from '../../state/GameState';
import { OneSovereignPerTeamInvariant } from './OneSovereignPerTeamInvariant';

it('reports a second Sovereign on the same team', () => {
  const config = createDefaultGameConfig();
  const state = new GameState(config, 1);
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(config.tickRate),
  );
  const position = { x: 10, y: 20 };
  const add = (team: 'light' | 'dark') => {
    const king = factory.create('monarch', 'monarch', { position, team });
    state.entities.add(king);
    return king;
  };
  const invariant = new OneSovereignPerTeamInvariant();
  add('light');
  add('dark');
  expect(invariant.check(state)).toEqual([]);
  const duplicate = add('light');
  expect(invariant.check(state)).toEqual([expect.objectContaining({ entityId: duplicate.id })]);
});
