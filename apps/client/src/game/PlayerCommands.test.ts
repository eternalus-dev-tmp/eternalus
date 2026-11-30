import type {
  AbilitySlot,
  Command,
  EntitySnapshot,
  Team,
  InputIntent,
  MapObject,
  MapObjectSnapshot,
  Simulation,
  Vec2,
} from '@eternalus/core';
import { describe, expect, it, vi } from 'vitest';
import { createDefaultViewRegistry } from './views/defaultViewRegistry';
import { LEGEND_VISUAL_DIAMETER } from './views/entityViews.constants';
import { LegendSpriteView } from './views/LegendSpriteView';
import type { ViewRegistry } from './views/ViewRegistry';

import { AbilityCasts } from './AbilityCasts';
import type { IntentSource } from './Match.types';
import { PlayerCommands } from './PlayerCommands';

const ACTOR = 'legend-1';
const HOUSE_ENTITY = 'house-entity';

/** An intent source the test steers by hand. */
class ScriptedIntent implements IntentSource {
  public move: Vec2 = { x: 0, y: 0 };

  public isAttacking = false;

  public isMeleeAttacking = false;

  public isJumping = false;

  public aim: Vec2 | null = null;

  public triggered: readonly AbilitySlot[] = [];

  public read(): InputIntent {
    return {
      move: this.move,
      isAttacking: this.isAttacking,
      isMeleeAttacking: this.isMeleeAttacking,
      isJumping: this.isJumping,
      aim: this.aim,
      triggered: this.triggered,
    };
  }
}

/** One living house, 4 × 4 at the origin; the attack aims at its centre. */
const HOUSE: MapObject = {
  id: 'house',
  kind: 'house',
  isBlocking: true,
  footprints: [
    [
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 4, y: 4 },
      { x: 0, y: 4 },
    ],
  ],
};
const HOUSE_STATES: readonly MapObjectSnapshot[] = [
  {
    id: 'house',
    entityId: HOUSE_ENTITY,
    health: { current: 100, max: 100 },
    condition: 'standing',
  },
];

const unit = (id: string, team: Team, x: number, y: number): EntitySnapshot => ({
  id,
  kind: 'minion',
  family: 'mob',
  definitionId: 'minion',
  team,
  transform: { x, y, radius: 1, facing: { x: 1, y: 0 } },
  health: { current: 10, max: 10 },
  elevation: null,
  progression: null,
  aether: null,
  area: null,
  capture: null,
  statuses: null,
  projectile: null,
  aura: null,
  gem: null,
  swing: null,
});
const PLAYER: EntitySnapshot = { ...unit(ACTOR, 'light', 20, 20), family: 'legend' };
/** A dark-team minion standing on the house, so the house and the unit overlap. */
const ENEMY = unit('enemy-1', 'dark', 2, 2);
/** The Cathedral gem, standing on the house too. */
const GEM: EntitySnapshot = {
  ...unit('gem-1', 'neutral', 2, 2),
  kind: 'cathedral-gem',
  family: 'structure',
  gem: { holder: 'neutral', glowTicksLeft: 0, glowHits: 0, ticksSinceHit: null },
};

/** The snapshot parts a target is picked from: `entities` and the house's state. */
const snapshotOf = (
  entities: readonly EntitySnapshot[],
  mapObjects: readonly MapObjectSnapshot[] = HOUSE_STATES,
) => ({ entities, mapObjects });

const setUp = (views: ViewRegistry = createDefaultViewRegistry()) => {
  const input = new ScriptedIntent();
  const enqueueCommand = vi.fn<Simulation['enqueueCommand']>();
  const casts = new AbilityCasts({ enqueueCommand }, vi.fn(), {
    usesAim: () => true,
    legendAt: () => null,
  });
  const commands = new PlayerCommands(
    input,
    { enqueueCommand },
    { screenToWorld: (point) => point },
    [HOUSE],
    views,
    casts,
  );
  const queued = (type: Command['type']): number =>
    enqueueCommand.mock.calls.filter(([command]) => command.type === type).length;
  const tick = (entities: readonly EntitySnapshot[] = [PLAYER]): boolean => {
    return commands.apply(ACTOR, snapshotOf(entities));
  };
  return { input, commands, casts, enqueueCommand, queued, tick };
};

describe('PlayerCommands', () => {
  it.each([
    ['legend', { x: 0.1, y: 2 }],
    ['mob', { x: 0.7, y: 2 }],
  ] as const)('targets the visible edge of an enemy %s over a building', (family, aim) => {
    const { input, commands, enqueueCommand, tick } = setUp();
    const enemy = { ...ENEMY, family };
    expect(commands.attackUnitAt(ACTOR, aim, snapshotOf([PLAYER, enemy]))).toBe(true);

    input.isAttacking = true;
    input.aim = aim;
    tick([PLAYER, enemy]);

    // The held attack sends only its point; core picks what is hit (DEC-184).
    expect(enqueueCommand.mock.calls).toEqual([
      [{ type: 'attack-target', actorId: ACTOR, targetId: enemy.id }],
      [{ type: 'attack-aim', actorId: ACTOR, aim }],
    ]);
  });

  it('selects a minion by its drawn figure beyond the ordinary mob disc', () => {
    const { commands, enqueueCommand } = setUp();
    const minion = { ...ENEMY, kind: 'heavy-mob', definitionId: 'heavy-minion' };
    const snapshot = snapshotOf([PLAYER, minion]);
    expect(commands.attackUnitAt(ACTOR, { x: 2, y: -0.7 }, snapshot)).toBe(true);
    expect(enqueueCommand).toHaveBeenCalledWith({
      type: 'attack-target',
      actorId: ACTOR,
      targetId: minion.id,
    });
    expect(commands.attackUnitAt(ACTOR, { x: 2, y: -20 }, snapshot)).toBe(false);
  });

  it('picks a sprite Legend inside its 2.6 m click circle, not 3 m above its feet (DEC-238)', () => {
    // The sprite stands about 4.8 m above the feet; its top must not reach the click test.
    const legendView = new LegendSpriteView({
      sizeOf: () => ({ width: LEGEND_VISUAL_DIAMETER, top: 4.8 }),
      frameOf: () => ({ atlasId: 'knight-sprites', frame: 0 }),
    });
    const { commands } = setUp(createDefaultViewRegistry(undefined, legendView));
    const foe = { ...unit('foe', 'dark', 10, 10), family: 'legend' };
    const snapshot = snapshotOf([PLAYER, foe]);

    expect(commands.attackUnitAt(ACTOR, { x: 10, y: 7 }, snapshot)).toBe(false);
    expect(commands.attackUnitAt(ACTOR, { x: 10, y: 8 }, snapshot)).toBe(true);
  });

  it("picks a Sentinel's 13 m sprite inside half its width, 6.5 m (DEC-424)", () => {
    const legendView = new LegendSpriteView({
      sizeOf: () => ({ width: 13, top: 12 }),
      frameOf: () => ({ atlasId: 'colossus-sprites', frame: 0 }),
    });
    const { commands } = setUp(createDefaultViewRegistry(undefined, legendView));
    const foe = { ...unit('foe', 'dark', 10, 10), family: 'legend' };
    const snapshot = snapshotOf([PLAYER, foe]);

    expect(commands.attackUnitAt(ACTOR, { x: 10, y: 3 }, snapshot)).toBe(false);
    expect(commands.attackUnitAt(ACTOR, { x: 10, y: 4 }, snapshot)).toBe(true);
  });

  it('queues attack-aim only when the held point changes (DEC-184: no target needed)', () => {
    const { input, queued, tick, enqueueCommand } = setUp();
    input.isAttacking = true;
    input.aim = { x: 40, y: 40 };

    for (let count = 0; count < 5; count += 1) tick();
    expect(queued('attack-aim')).toBe(1);
    expect(enqueueCommand).toHaveBeenCalledWith({
      type: 'attack-aim',
      actorId: ACTOR,
      aim: { x: 40, y: 40 },
    });
    input.aim = { x: 41, y: 40 };
    tick();
    tick();
    expect(queued('attack-aim')).toBe(2);
    expect(enqueueCommand).toHaveBeenLastCalledWith({
      type: 'attack-aim',
      actorId: ACTOR,
      aim: { x: 41, y: 40 },
    });
    expect(queued('attack-target')).toBe(0);
  });

  it('queues one attack-aim with a null aim on release, and nothing while up', () => {
    const { input, queued, tick, enqueueCommand } = setUp();
    input.aim = { x: 2, y: 2 };
    tick();
    expect(queued('attack-aim')).toBe(0);
    input.isAttacking = true;
    tick();
    input.isAttacking = false;
    tick();
    tick();
    tick();

    expect(queued('attack-aim')).toBe(2);
    expect(enqueueCommand).toHaveBeenLastCalledWith({
      type: 'attack-aim',
      actorId: ACTOR,
      aim: null,
    });
  });

  it('queues attack-aim again after a stop while the button is still held', () => {
    const { input, queued, tick } = setUp();
    input.isAttacking = true;
    input.aim = { x: 2, y: 2 };
    tick();
    input.move = { x: 1, y: 0 };
    tick();
    input.move = { x: 0, y: 0 };
    tick();
    tick();
    expect(queued('attack-aim')).toBe(2);
  });

  it('queues attack-aim with mode melee while the melee key is held, once per point and mode (DEC-308)', () => {
    const { input, queued, tick, enqueueCommand } = setUp();
    input.isMeleeAttacking = true;
    input.aim = { x: 2, y: 2 };

    for (let count = 0; count < 4; count += 1) tick();
    expect(queued('attack-aim')).toBe(1);
    expect(enqueueCommand).toHaveBeenCalledWith({
      type: 'attack-aim',
      actorId: ACTOR,
      aim: { x: 2, y: 2 },
      mode: 'melee',
    });
    // Both held: melee wins, so nothing new is queued.
    input.isAttacking = true;
    tick();
    expect(queued('attack-aim')).toBe(1);
    // Melee released, the click still held on the same point: a new basic command.
    input.isMeleeAttacking = false;
    tick();
    expect(queued('attack-aim')).toBe(2);
    expect(enqueueCommand).toHaveBeenLastCalledWith({
      type: 'attack-aim',
      actorId: ACTOR,
      aim: { x: 2, y: 2 },
    });
  });

  it('queues a cast-ability for each pressed slot in quick cast, aimed at the pointer', () => {
    const { input, queued, tick, enqueueCommand } = setUp();
    input.aim = { x: 12, y: 3 };
    input.triggered = ['ability-3'];

    tick();
    input.triggered = [];
    tick();

    expect(queued('cast-ability')).toBe(1);
    expect(enqueueCommand).toHaveBeenCalledWith({
      type: 'cast-ability',
      actorId: ACTOR,
      slot: 'ability-3',
      aim: { point: { x: 12, y: 3 }, targetId: null },
    });
  });

  it('in aim-then-click, the confirming click casts and does not also attack', () => {
    const { input, casts, queued, tick, enqueueCommand } = setUp();
    casts.setCastMode('aim-then-click');
    input.aim = { x: 2, y: 2 };

    input.triggered = ['ability-1'];
    tick();
    input.triggered = [];
    input.isAttacking = true;
    tick();
    tick();

    expect(queued('cast-ability')).toBe(1);
    expect(queued('attack-aim')).toBe(0);
    expect(enqueueCommand).toHaveBeenCalledWith({
      type: 'cast-ability',
      actorId: ACTOR,
      slot: 'ability-1',
      aim: { point: { x: 2, y: 2 }, targetId: null },
    });
    input.isAttacking = false;
    tick();
    input.isAttacking = true;
    tick();
    expect(queued('attack-aim')).toBe(1);
  });

  it('in aim-then-click, a held attack pauses while a slot is selected and resumes on cancel', () => {
    const { input, casts, queued, tick } = setUp();
    casts.setCastMode('aim-then-click');
    input.aim = { x: 2, y: 2 };
    input.isAttacking = true;
    tick();
    expect(queued('attack-aim')).toBe(1);

    input.triggered = ['ability-2'];
    tick();
    input.triggered = [];
    tick();
    // The pause releases the attack: one null aim, then nothing more while paused.
    expect(queued('attack-aim')).toBe(2);
    casts.cancel();
    tick();

    expect(queued('attack-aim')).toBe(3);
    expect(queued('cast-ability')).toBe(0);
  });

  it('a click picks a unit over the Cathedral gem, and the gem over the house behind it (DEC-292)', () => {
    const { commands, enqueueCommand } = setUp();
    const point = { x: 2, y: 2 };

    expect(commands.attackUnitAt(ACTOR, point, snapshotOf([PLAYER, GEM]))).toBe(false);
    commands.attackUnitAt(ACTOR, point, snapshotOf([PLAYER, GEM, ENEMY]));
    commands.attackObjectAt(ACTOR, point, snapshotOf([PLAYER, GEM]));

    expect(enqueueCommand.mock.calls.map(([command]) => command)).toEqual([
      { type: 'attack-target', actorId: ACTOR, targetId: ENEMY.id },
      { type: 'attack-target', actorId: ACTOR, targetId: 'gem-1' },
    ]);
  });

  it('sends only the aim point over the Cathedral gem; core picks the hit (DEC-184, DEC-292)', () => {
    const { input, tick, enqueueCommand } = setUp();
    input.isAttacking = true;
    input.aim = { x: 2, y: 2 };

    tick([PLAYER, GEM]);

    expect(enqueueCommand.mock.calls.map(([command]) => command)).toEqual([
      { type: 'attack-aim', actorId: ACTOR, aim: { x: 2, y: 2 } },
    ]);
  });

  it('queues no attack while the canvas gestures own the press (minimap or explorer)', () => {
    const { input, commands, queued, tick } = setUp();
    input.isAttacking = true;
    input.aim = { x: 2, y: 2 };

    commands.setPointerClaimed(true);
    tick();
    tick();
    expect(queued('attack-aim')).toBe(0);
    commands.setPointerClaimed(false);
    tick();

    expect(queued('attack-aim')).toBe(1);
  });

  it("queues one attack-target on the living map object under the explorer's click (DEC-150)", () => {
    const { commands, enqueueCommand } = setUp();

    commands.attackObjectAt(ACTOR, { x: 2, y: 2 }, snapshotOf([PLAYER]));

    expect(enqueueCommand.mock.calls.map(([command]) => command)).toEqual([
      { type: 'attack-target', actorId: ACTOR, targetId: HOUSE_ENTITY },
    ]);
  });

  it("queues no attack on the explorer's click on open ground or a destroyed object", () => {
    const { commands, enqueueCommand } = setUp();
    const destroyed = HOUSE_STATES.map((state) => ({ ...state, condition: 'destroyed' as const }));

    commands.attackObjectAt(ACTOR, { x: 10, y: 10 }, snapshotOf([PLAYER]));
    commands.attackObjectAt(ACTOR, { x: 2, y: 2 }, snapshotOf([PLAYER], destroyed));
    // A snapshot with no map objects (`mapObjects` is optional) has none to hit.
    commands.attackObjectAt(ACTOR, { x: 2, y: 2 }, { entities: [PLAYER] });

    expect(enqueueCommand).not.toHaveBeenCalled();
  });

  it('attacks the enemy unit under a click, not the house it overlaps', () => {
    const { commands, enqueueCommand } = setUp();

    const isUnit = commands.attackUnitAt(ACTOR, { x: 2, y: 2 }, snapshotOf([PLAYER, ENEMY]));

    expect(isUnit).toBe(true);
    expect(enqueueCommand.mock.calls.map(([command]) => command)).toEqual([
      { type: 'attack-target', actorId: ACTOR, targetId: 'enemy-1' },
    ]);
  });

  it("ignores allies and dead units on the explorer's click on a unit", () => {
    const { commands, enqueueCommand } = setUp();
    const ally = unit('ally-1', 'light', 2, 2);
    const dead = { ...ENEMY, health: { current: 0, max: 10 } };

    expect(commands.attackUnitAt(ACTOR, { x: 2, y: 2 }, snapshotOf([PLAYER, ally, dead]))).toBe(
      false,
    );
    expect(enqueueCommand).not.toHaveBeenCalled();
  });

  it('queues move or stop only when the axes change; returns whether the player moves', () => {
    const { input, enqueueCommand, tick } = setUp();
    expect(tick()).toBe(false);
    expect(enqueueCommand).not.toHaveBeenCalled();

    input.move = { x: 1, y: 0 };
    expect(tick()).toBe(true);
    expect(tick()).toBe(true);
    input.move = { x: 0, y: 0 };
    expect(tick()).toBe(false);

    expect(enqueueCommand.mock.calls.map(([command]) => command)).toEqual([
      { type: 'move', actorId: ACTOR, direction: { x: 1, y: 0 } },
      { type: 'stop', actorId: ACTOR },
    ]);
  });

  it('sends held movement and the held attack again when the Legend returns from a respawn', () => {
    const { input, queued, tick } = setUp();
    input.move = { x: 1, y: 0 };
    input.isAttacking = true;
    input.aim = { x: 2, y: 2 };
    tick();
    tick([]);
    tick([]);
    expect([queued('move'), queued('attack-aim')]).toEqual([1, 1]);

    tick([PLAYER]);

    expect([queued('move'), queued('attack-aim')]).toEqual([2, 2]);
  });

  it('queues jump only when the held state of the jump key changes (DEC-390)', () => {
    const { input, enqueueCommand, tick } = setUp();
    tick();
    input.isJumping = true;
    tick();
    tick();
    input.isJumping = false;
    tick();

    expect(enqueueCommand.mock.calls.map(([command]) => command)).toEqual([
      { type: 'jump', actorId: ACTOR, isHeld: true },
      { type: 'jump', actorId: ACTOR, isHeld: false },
    ]);
  });

  it('sends a held jump key again when the Legend returns from a respawn', () => {
    const { input, queued, tick } = setUp();
    input.isJumping = true;
    tick();
    tick([]);
    expect(queued('jump')).toBe(1);

    tick([PLAYER]);

    expect(queued('jump')).toBe(2);
  });
});
