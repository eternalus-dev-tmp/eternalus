import { describe, expect, it } from 'vitest';
import { Movement } from '../components/Movement';
import { StatusEffects } from '../components/StatusEffects';
import { Transform } from '../components/Transform';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import { ContentCatalogue } from '../content/ContentCatalogue';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { HORDE_STEERING } from '../content/ai/hordeSteering';
import { INITIAL_FACING } from '../components/Transform.constants';
import { loadStatusEffects } from '../content/status-effects/loadStatusEffects';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { SpaceIndex } from '../physics/SpaceIndex';
import { GameState } from '../state/GameState';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import { MovementSystem } from './MovementSystem';
import { PathingSystem } from './PathingSystem';
import { AStarPathfinder } from '../map/AStarPathfinder';
import { BLOCKED_LANE_MAP } from '../map/__fixtures__/blockedLaneMap';
import { stampWalledCourt, WALLED_COURT } from '../map/__fixtures__/walledCourt';
import { FORMATIONS, logger, STRATEGIES } from './__fixtures__/pathingSystemSetup';
import { ReachQuery } from '../state/ReachQuery';

describe('PathingSystem', () => {
  describe('guards (18 §7)', () => {
    /** A light guard (or `kind` `mobId`) at (60, 20) posted at (60, 30), with no horde anywhere. */
    const guarded = (kind = 'light-mob', mobId = 'light-guard') => {
      const space = new SpaceIndex(TWO_LANE_MAP.width, TWO_LANE_MAP.height, 2);
      const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP), {
        space,
      });
      // The Greater Boss keeps the guard chase it had before its BossController (#164): it is the
      // only unit with a body shape, so it stands in for a big boss PathingSystem steers (DEC-421).
      const content = new ContentCatalogue(
        loadDefaultContent(30)
          .all()
          .map((definition) =>
            definition.id === 'greater-boss'
              ? { ...definition, movementStrategy: 'leashed-chase' as const }
              : definition,
          ),
      );
      const factory = new EntityFactory(createDefaultEntityRegistry(), content);
      const add = (team: 'light' | 'dark', x: number, y: number, definitionId: string) => {
        const entityKind = definitionId === mobId ? kind : 'light-mob';
        const entity = factory.create(entityKind, definitionId, { team, position: { x, y } });
        state.entities.add(entity);
        return entity;
      };
      const guard = add('light', 60, 20, mobId);
      state.guards.add({
        id: 'home:0',
        homeId: 'home',
        team: 'light',
        mobId,
        row: 0,
        indexInRow: 0,
        postX: 60,
        postY: 30,
        homeX: 60,
        homeY: 40,
        homeRadius: 5,
        leashRadius: 8,
        leashTolerance: 2,
        respawnTicks: 3600,
        canLevel: false,
      });
      state.guards.fill(0, guard.id);
      const step = () => {
        space.begin(state.entities.size);
        state.entities.forEach((entity) => {
          const { x, y } = entity.getComponent(Transform).position;
          space.add(entity.id, x, y);
        });
        space.commit();
        new PathingSystem(
          STRATEGIES,
          FORMATIONS,
          HORDE_STEERING.slotArrivalRadius,
          new ReachQuery(),
        ).update({
          state,
          logger,
        });
      };
      return { state, guard, add, step };
    };

    it('walks a guard with no target back to its post, with no horde in the match', () => {
      const { state, guard, step } = guarded();
      expect(state.hordes.size).toBe(0);

      step();

      expect(guard.getComponent(Movement).heading).toEqual({ x: 0, y: 1 });
    });

    it('chases the guard’s attack target instead of its post', () => {
      const { state, guard, add, step } = guarded();
      const enemy = add('dark', 70, 20, 'light-minion');
      state.entities.setAttackTarget(guard.id, enemy.id);

      step();

      expect(guard.getComponent(Movement).heading).toEqual({ x: 1, y: 0 });
    });

    it('holds a big boss once its target is in reach of its drawn body, not its feet (DEC-421)', () => {
      const { state, guard, add, step } = guarded('heavy-mob', 'greater-boss');
      // 1 m past the body's right edge (x 20 at y -6), about 22 m from its feet.
      const enemy = add('dark', 81, 14, 'light-minion');
      state.entities.setAttackTarget(guard.id, enemy.id);

      step();

      expect(guard.getComponent(Movement).heading).toEqual({ x: 0, y: 0 });

      enemy.getComponent(Transform).moveTo({ x: 85, y: 14 });
      step();

      expect(guard.getComponent(Movement).heading.x).toBeGreaterThan(0.9);
    });

    it('turns a guard pulled off its post to face outward once it is back (DEC-220 (3))', () => {
      const { state, guard, add, step } = guarded();
      const transform = guard.getComponent(Transform);
      // At its post (60, 30); its home's centre (60, 40) puts outward at (0, -1).
      transform.moveTo({ x: 60, y: 30 });
      const enemy = add('dark', 66, 30, 'light-minion');
      const movement = new MovementSystem();
      // The pipeline's order: movement, then pathing.
      const tick = (count: number) => {
        for (let i = 0; i < count; i += 1) {
          movement.update({ state, logger });
          step();
        }
      };
      state.entities.setAttackTarget(guard.id, enemy.id);
      tick(30);
      expect(transform.position.x).toBeGreaterThan(62);

      state.entities.clearAttackTarget(guard.id);
      tick(3);
      expect(transform.facing.x).toBeLessThan(-0.99);

      tick(300);
      const { x, y } = transform.position;
      expect(Math.hypot(x - 60, y - 30)).toBeLessThanOrEqual(HORDE_STEERING.slotArrivalRadius);
      expect(transform.facing.x).toBeCloseTo(0, 9);
      expect(transform.facing.y).toBeCloseTo(-1, 9);
    });

    it('does not turn a guard outward at its post while it chases a target', () => {
      const { add, guard, state, step } = guarded();
      const transform = guard.getComponent(Transform);
      transform.moveTo({ x: 60, y: 30 });
      const enemy = add('dark', 66, 30, 'light-minion');
      state.entities.setAttackTarget(guard.id, enemy.id);

      step();

      expect(transform.facing).toEqual(INITIAL_FACING);
    });

    it('does not turn a stunned guard at its post (DEC-216 (7))', () => {
      const { state, guard, step } = guarded();
      const transform = guard.getComponent(Transform);
      transform.moveTo({ x: 60, y: 30 });
      const stun = loadStatusEffects(state.config.tickRate, 2).get('stun');
      guard.getComponent(StatusEffects).apply(stun, null, 0);

      step();

      expect(transform.facing).toEqual(INITIAL_FACING);
    });
  });
  describe('inside a fort court (DEC-217 (15))', () => {
    /**
     * A guard in `WALLED_COURT`, posted west of it behind the west wall (the court's doorway is
     * east), on the open blocked-lane map with 2 m cells.
     */
    const courted = () => {
      const map = { ...BLOCKED_LANE_MAP, terrain: [] };
      const space = new SpaceIndex(map.width, map.height, 2);
      const world = matchWorldOf(map, 2);
      stampWalledCourt(world.grid);
      const paths = new AStarPathfinder(world.grid, { maxSearchArea: 40_000, snapCells: 6 });
      const state = new GameState(createDefaultGameConfig(), 1, world, { space, paths });
      const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(30));
      const add = (team: 'light' | 'dark', at: { x: number; y: number }) => {
        const entity = factory.create('light-mob', 'light-guard', { team, position: at });
        state.entities.add(entity);
        return entity;
      };
      const guard = add('light', WALLED_COURT.inside);
      state.guards.add({
        id: 'home:0',
        homeId: 'home',
        team: 'light',
        mobId: 'light-guard',
        row: 0,
        indexInRow: 0,
        postX: 10,
        postY: 20,
        homeX: 30,
        homeY: 20,
        homeRadius: 10,
        leashRadius: 20,
        leashTolerance: 2,
        respawnTicks: 3600,
        canLevel: false,
      });
      state.guards.fill(0, guard.id);
      const step = () => {
        space.begin(state.entities.size);
        state.entities.forEach((entity) => {
          const { x, y } = entity.getComponent(Transform).position;
          space.add(entity.id, x, y);
        });
        space.commit();
        new PathingSystem(
          STRATEGIES,
          FORMATIONS,
          HORDE_STEERING.slotArrivalRadius,
          new ReachQuery(),
          { forts: [WALLED_COURT.box] },
        ).update({ state, logger });
      };
      return { state, guard, add, step };
    };

    it('walks a guard back to its post out through the doorway, not into the wall', () => {
      const { guard, step } = courted();

      step();

      // The post is west, behind the wall; the way out is the east doorway.
      expect(guard.getComponent(Movement).heading.x).toBeGreaterThan(0);
    });

    it('still chases a target inside the same court straight at it (DEC-185)', () => {
      const { state, guard, add, step } = courted();
      const enemy = add('dark', { x: 25, y: 14 });
      state.entities.setAttackTarget(guard.id, enemy.id);

      step();

      expect(guard.getComponent(Movement).heading).toEqual({ x: 0, y: -1 });
    });
  });
});
