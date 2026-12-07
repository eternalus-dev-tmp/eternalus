import { describe, expect, it } from 'vitest';

import { Combat } from '../../components/Combat';
import { Health } from '../../components/Health';
import { Transform } from '../../components/Transform';
import { createDefaultGameConfig } from '../../config/defaultGameConfig';
import { loadDefaultContent } from '../../content/loadDefaultContent';
import { LARGEST_BODY_RADIUS } from '../../content/units/largestBodyRadius';
import { SpaceIndex } from '../../physics/SpaceIndex';
import { GameState } from '../../state/GameState';
import type { Team } from '../../teams/teams.types';
import { createDefaultEntityRegistry } from '../defaultEntityRegistry';
import { EntityFactory } from '../EntityFactory';
import { CleaveAttackStrategy } from './CleaveAttackStrategy';

/** A King at (50, 50) and a target in front of him; `hasIndex: false` gives the state no index. */
const setUp = ({ hasIndex = true } = {}) => {
  const config = createDefaultGameConfig();
  const space = new SpaceIndex(100, 100, 2);
  const state = new GameState(config, 1, null, hasIndex ? { space } : {});
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    loadDefaultContent(config.tickRate),
  );
  const spawn = (team: Team, x: number, y: number, kind = 'monarch', id = 'monarch') => {
    const unit = factory.create(kind, id, { team, position: { x: 50 + x, y: 50 + y } });
    state.entities.add(unit);
    return unit;
  };
  const king = spawn('light', 0, 0);
  const target = spawn('dark', 1, 0);
  /** Refills the index the way `SpaceSystem` does: every unit, in store order. */
  const index = () => {
    space.begin(state.entities.size);
    state.entities.forEach((entity) => {
      const { x, y } = entity.getComponent(Transform).position;
      space.add(entity.id, x, y);
    });
    space.commit();
  };
  /** The ids one swing at the target hits, in order. */
  const swing = () => {
    const hitIds: string[] = [];
    new CleaveAttackStrategy(LARGEST_BODY_RADIUS).attack(
      king,
      target.id,
      king.getComponent(Combat).attack,
      {
        state,
        damage: {
          apply: (_state, targetId) => {
            hitIds.push(targetId);
          },
        },
      },
    );
    return hitIds;
  };
  return { spawn, target, index, swing };
};

describe('CleaveAttackStrategy', () => {
  it('hits the target and other living enemies in front and in reach', () => {
    const { spawn, target, index, swing } = setUp();
    const neutral = spawn('neutral', 1, 1);
    spawn('light', 1, -1);
    spawn('dark', -1, 0);
    spawn('dark', 40, 0);
    const dead = spawn('dark', 1, -0.5);
    dead.getComponent(Health).applyDamage(dead.getComponent(Health).total);
    index();

    expect(swing()).toEqual([target.id, neutral.id]);
  });

  it('finds the other units through the neighbour index, not the whole store (DEC-480 (6))', () => {
    const { spawn, target, index, swing } = setUp();
    index();
    spawn('dark', 1, 0.5);

    expect(swing()).toEqual([target.id]);
  });

  it('hits in store order, not id order', () => {
    const { spawn, target, index, swing } = setUp();
    // Six allies away from the swing take the ids entity-3 to entity-8, so the two hits are
    // entity-9 and entity-10: as text, 'entity-10' comes first.
    for (let filler = 0; filler < 6; filler += 1) spawn('light', -30, filler);
    const first = spawn('dark', 1, 0.5);
    const second = spawn('dark', 1, -0.5);
    index();

    expect([first.id, second.id]).toEqual(['entity-9', 'entity-10']);
    expect(swing()).toEqual([target.id, first.id, second.id]);
  });

  it('hits a big boss whose body outline is in reach while its centre is far', () => {
    const { spawn, target, index, swing } = setUp();
    // Facing left, the Greater Boss's outline corner (-20, -9) lands at (2.2, 1), about 2.4 m from
    // the King: in his reach (his radius 1.2 m + reach 1.5 m). Its centre is about 24.4 m away,
    // farther than reach + LARGEST_BODY_RADIUS (23.5 m), so the search must also cover his body.
    const boss = spawn('neutral', 22.2, 10, 'heavy-mob', 'greater-boss');
    boss.getComponent(Transform).face({ x: -1, y: 0 });
    index();

    expect(swing()).toEqual([target.id, boss.id]);
  });

  it('hits only its target with no index (a match with no map)', () => {
    const { spawn, target, swing } = setUp({ hasIndex: false });
    spawn('dark', 1, 0.5);

    expect(swing()).toEqual([target.id]);
  });
});
