import { expect, it } from 'vitest';

import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { GameState } from '../state/GameState';
import { createDefaultEntityRegistry } from './defaultEntityRegistry';
import { EntityFactory } from './EntityFactory';
import { cappedUnitsOf } from './unitCap';

it("counts a team's Units for the cap without its Sovereign (DEC-435)", () => {
  const config = createDefaultGameConfig();
  const state = new GameState(config, 1);
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(config.tickRate),
  );
  const position = { x: 10, y: 20 };
  state.entities.add(factory.create('monarch', 'monarch', { position, team: 'light' }));
  state.entities.add(factory.create('monarch', 'monarch', { position, team: 'dark' }));
  state.entities.add(factory.create('light-mob', 'light-minion', { position, team: 'light' }));
  state.entities.add(factory.create('light-mob', 'light-minion', { position, team: 'light' }));

  expect(cappedUnitsOf(state.entities, 'light')).toBe(2);
  expect(cappedUnitsOf(state.entities, 'dark')).toBe(0);
});
