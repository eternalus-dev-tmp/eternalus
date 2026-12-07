import { describe, expect, it } from 'vitest';

import { Health } from '../components/Health';
import { TeamMembership } from '../components/TeamMembership';
import { Transform } from '../components/Transform';
import type { Entity } from '../entities/Entity';
import { MAP_OBJECT_DEFINITIONS } from '../content/maps/mapObjectDefinitions';
import { WorldObjectStore } from '../state/WorldObjectStore';
import { createDefaultGameConfig } from '../config/defaultGameConfig';
import type { DeepPartial, GameConfig } from '../config/GameConfig.types';
import { timelineFrameOf } from '../config/timelineFrameOf';
import { loadDefaultContent } from '../content/loadDefaultContent';
import { CHECKPOINT_DEFENDER_LIMIT } from '../content/structures/guardPlans';
import { GUARD_LEASH } from '../content/structures/guardLeash';
import { loadGuardPlans } from '../content/structures/loadGuardPlans';
import { createDefaultEntityRegistry } from '../entities/defaultEntityRegistry';
import { EntityFactory } from '../entities/EntityFactory';
import { spawnMapStructures } from '../state/__fixtures__/spawnMapStructures';
import { TWO_LANE_MAP } from '../state/__fixtures__/twoLaneMap';
import { matchWorldOf } from '../state/__fixtures__/matchWorld';
import type { GameEventMap } from '../state/GameEvents.types';
import { GameState } from '../state/GameState';
import { StateHasher } from '../state/StateHasher';
import type { MapDefinition } from '../content/maps/maps.types';
import { ZONE_DEFINITIONS } from '../content/zones/zoneCatalogue';
import type { AuthoredGuardPlan } from '../content/structures/structures.types';
import { ThroneRoom } from '../components/ThroneRoom';
import { ZoneArea } from '../components/ZoneArea';
import type { GuardSlot } from '../state/GuardStore.types';
import { isPointInRect } from '../utils/geometry';
import type { Rect, Vec2 } from '../utils/geometry.types';
import { GuardRoster } from './GuardRoster';

const TICK_RATE = 30;
/** The shipped guard plans, loaded at `TICK_RATE`. */
const GUARD_PLANS = loadGuardPlans(TICK_RATE);
/** The countdown's end tick from `config`, as `Simulation` hands it to `GameState`. */
const timingOf = (config: GameConfig) => ({
  countdownEndTick: timelineFrameOf(config).countdownEndTick,
});
/**
 * A light throne room round `throne`, shaped as on the generated map (DEC-461): its front (east)
 * edge 1.5 m past the throne point, its back 23.5 m behind it, 21 m to each side.
 */
const roomAround = (throne: Vec2): Rect => ({
  x: throne.x - 23.5,
  y: throne.y - 21,
  width: 25,
  height: 42,
});

describe('GuardRoster', () => {
  /**
   * `sovereignOffset`: a light Monarch this far from the light Stronghold's centre, with its throne
   * room round it (`roomAround`), then moved by `sovereignMove` before layout.
   * `plans`: the loaded guard plans; the shipped set by default.
   */
  const guarded = (
    overrides: DeepPartial<GameConfig> = {},
    sovereignOffset?: Vec2,
    plans = GUARD_PLANS,
    sovereignMove: Vec2 = { x: 0, y: 0 },
  ) => {
    const config = createDefaultGameConfig({
      match: { countdownSeconds: 6000 },
      ...overrides,
    });
    const state = new GameState(config, 1, matchWorldOf(TWO_LANE_MAP), {}, timingOf(config));
    spawnMapStructures(state);
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(TICK_RATE));
    if (sovereignOffset !== undefined) {
      state.entities.forEach((entity) => {
        if (entity.kind !== 'stronghold' || state.entities.teamOf(entity.id) !== 'light') return;
        const { x, y } = entity.getComponent(Transform).position;
        const at = { x: x + sovereignOffset.x, y: y + sovereignOffset.y };
        const king = factory.create('monarch', 'monarch', {
          team: 'light',
          position: at,
          throneRoom: roomAround(at),
        });
        king.getComponent(Transform).moveBy(sovereignMove);
        state.entities.add(king);
      });
    }
    const roster = new GuardRoster(
      factory,
      factory.definitions,
      plans,
      {},
      CHECKPOINT_DEFENDER_LIMIT,
    );
    roster.layOut(state);
    const step = () => {
      roster.update(state);
      state.advanceTick();
    };
    const guardsOf = (homeKind: string, team: 'light' | 'dark') => {
      const ids: (string | null)[] = [];
      state.guards.forEach((post) => {
        if (state.entities.get(post.homeId)?.kind === homeKind && post.team === team) {
          ids.push(post.guardId);
        }
      });
      return ids;
    };
    return { state, step, guardsOf };
  };

  it('posts and spawns every structure’s guards on the first tick, around the structure', () => {
    const { state, step, guardsOf } = guarded();

    step();

    expect(guardsOf('spawner-tower', 'light')).toHaveLength(4);
    expect(guardsOf('buff-tower', 'dark')).toHaveLength(6);
    // The palace guards only: this map has no King, so no throne room (DEC-454).
    expect(guardsOf('stronghold', 'light')).toHaveLength(8);
    expect(guardsOf('spawner-tower', 'light').every((id) => id !== null)).toBe(true);
    state.guards.forEach((post) => {
      const gap = Math.hypot(post.postX - post.homeX, post.postY - post.homeY);
      const plan = GUARD_PLANS[post.planId ?? ''];
      expect(gap).toBeCloseTo(post.leash.homeRadius + (plan?.postGap ?? Number.NaN));
    });
  });

  it('faces every guard out from the centre of its home, on guard (DEC-216 (6))', () => {
    const { state, step } = guarded();
    let guards = 0;

    step();

    state.guards.forEach(({ guardId, postX, postY, homeX, homeY }) => {
      const guard = guardId === null ? undefined : state.entities.get(guardId);
      if (guard === undefined) throw new Error('every post has its guard after the first tick');
      const length = Math.hypot(postX - homeX, postY - homeY);
      const { facing } = guard.getComponent(Transform);
      expect(facing.x).toBeCloseTo((postX - homeX) / length, 9);
      expect(facing.y).toBeCloseTo((postY - homeY) / length, 9);
      guards += 1;
    });
    // Two Strongholds (8 palace guards each; no King, so no throne room), two SpawnerTowers (4
    // each) and two BuffTowers (6 each).
    expect(guards).toBe(36);
  });

  it('respawns a dead guard after the respawn time, only while its structure stands', () => {
    const { state, step, guardsOf } = guarded();
    step();
    const first = guardsOf('spawner-tower', 'light')[0];
    if (first === null || first === undefined) {
      throw new Error('The first spawner-tower post holds no guard.');
    }
    state.entities.get(first)?.getComponent(Health).applyDamage(1e6);
    step();
    expect(guardsOf('spawner-tower', 'light')[0]).toBeNull();

    for (let tick = 0; tick < 120 * TICK_RATE - 1; tick += 1) {
      step();
    }
    expect(guardsOf('spawner-tower', 'light')[0]).toBeNull();
    step();
    expect(guardsOf('spawner-tower', 'light')[0]).not.toBeNull();

    const second = guardsOf('spawner-tower', 'light')[0];
    if (second === null || second === undefined) {
      throw new Error('The first spawner-tower post was not refilled.');
    }
    state.entities.forEach((entity) => {
      if (entity.kind === 'spawner-tower' && state.entities.teamOf(entity.id) === 'light') {
        entity.getComponent(Health).applyDamage(1e6);
      }
    });
    state.entities.get(second)?.getComponent(Health).applyDamage(1e6);
    for (let tick = 0; tick < 121 * TICK_RATE; tick += 1) {
      step();
    }
    expect(guardsOf('spawner-tower', 'light')[0]).toBeNull();
  });

  it('keeps 2 fewer light Stronghold guards per lost SpawnerTower (DISC-21)', () => {
    const { state, step, guardsOf } = guarded();
    step();
    state.entities.forEach((entity) => {
      const isLight = state.entities.teamOf(entity.id) === 'light';
      const isGuard = state.guards.slotOf(entity.id) !== undefined;
      if ((entity.kind === 'spawner-tower' || isGuard) && isLight) {
        entity.getComponent(Health).applyDamage(1e6);
      }
    });
    for (let tick = 0; tick < 121 * TICK_RATE; tick += 1) {
      step();
    }

    // One lost SpawnerTower: 6 - 2 light guards and both heavy guards come back (no King, so no
    // throne-room guards).
    expect(guardsOf('stronghold', 'light').filter((id) => id !== null)).toHaveLength(6);
  });

  it('keeps every throne-room guard when a SpawnerTower falls: only the palace group shrinks (DEC-460)', () => {
    const { state, step } = guarded({}, { x: -20, y: 0 });
    step();
    state.entities.forEach((entity) => {
      const isLight = state.entities.teamOf(entity.id) === 'light';
      const isGuard = state.guards.slotOf(entity.id) !== undefined;
      if ((entity.kind === 'spawner-tower' || isGuard) && isLight) {
        entity.getComponent(Health).applyDamage(1e6);
      }
    });
    for (let tick = 0; tick < 121 * TICK_RATE; tick += 1) {
      step();
    }
    const livingOn = (planId: string) => {
      let living = 0;
      state.guards.forEach((post) => {
        if (post.team === 'light' && post.planId === planId && post.guardId !== null) living += 1;
      });
      return living;
    };

    expect(livingOn('stronghold')).toBe(6);
    expect(livingOn('stronghold-throne-room')).toBe(
      GUARD_PLANS['stronghold-throne-room']?.table.reduce((sum, { count }) => sum + count, 0),
    );
  });

  it("posts the Stronghold's palace guards round the palace and its throne-room Host in its team's Sovereign's throne room (DEC-454, DEC-461)", () => {
    const { state, step } = guarded({}, { x: -20, y: 0 });
    step();
    let kingRoom: ThroneRoom | undefined;
    state.entities.forEach((entity) => {
      if (entity.family === 'sovereign') kingRoom = entity.getComponent(ThroneRoom);
    });
    if (kingRoom === undefined) throw new Error('No King with a throne room.');
    const { throne, bounds } = kingRoom;
    const ids = new Set<string>();
    const posts: (GuardSlot & { gap: number })[] = [];
    state.guards.forEach((post) => {
      if (state.entities.get(post.homeId)?.kind !== 'stronghold') return;
      ids.add(post.id);
      posts.push({ ...post, gap: Math.hypot(post.postX - post.homeX, post.postY - post.homeY) });
    });
    const of = (team: string, planId: string) =>
      posts.filter((post) => post.team === team && post.planId === planId);
    const palace = of('light', 'stronghold');
    const throneRoom = of('light', 'stronghold-throne-room');

    expect(ids.size).toBe(posts.length);
    expect(palace.map(({ mobId }) => mobId).sort()).toEqual(
      GUARD_PLANS.stronghold?.table
        .flatMap(({ mobId, count }) => Array.from({ length: count }, () => mobId))
        .sort(),
    );
    expect(throneRoom.map(({ mobId }) => mobId).sort()).toEqual(
      GUARD_PLANS['stronghold-throne-room']?.table
        .flatMap(({ mobId, count }) => Array.from({ length: count }, () => mobId))
        .sort(),
    );
    // The palace guards ring the palace's edge, leashed as a tower's guards.
    for (const post of palace) {
      expect(post.leash.homeRadius).toBeGreaterThan(0);
      expect(post.leash.leashRadius).toBe(GUARD_LEASH.tower);
      expect(post.gap).toBeCloseTo(post.leash.homeRadius + GUARD_LEASH.postGap);
    }
    // The throne-room Host rings the throne point inside the room, leashed to the room's box.
    for (const post of throneRoom) {
      expect({ x: post.homeX, y: post.homeY }).toEqual(throne);
      expect(post.leash.box).toEqual(bounds);
      expect(post.leash.homeRadius).toBe(0);
      expect(post.leash.leashRadius).toBe(0);
      expect(isPointInRect({ x: post.postX, y: post.postY }, bounds)).toBe(true);
    }
    // The dark team has no Sovereign here, so no throne room: its Stronghold gets only its palace
    // guards (DEC-72, DEC-454).
    expect(of('dark', 'stronghold-throne-room')).toEqual([]);
    expect(of('dark', 'stronghold')).toHaveLength(palace.length);
  });

  it('rings the throne point the King keeps, even when he moved before the posts were laid out (HC-B77 (1))', () => {
    const { state } = guarded({}, { x: -20, y: 0 }, GUARD_PLANS, { x: 3, y: -2 });
    let throne: Vec2 | undefined;
    state.entities.forEach((entity) => {
      if (entity.family === 'sovereign') throne = entity.getComponent(ThroneRoom).throne;
    });
    const homes: Vec2[] = [];
    state.guards.forEach((post) => {
      if (post.planId === 'stronghold-throne-room') homes.push({ x: post.homeX, y: post.homeY });
    });

    expect(throne).toBeDefined();
    expect(homes.length).toBeGreaterThan(0);
    for (const home of homes) expect(home).toEqual(throne);
  });

  it('gives no throne-room posts for a King with no throne room (DEC-461)', () => {
    const config = createDefaultGameConfig({ match: { countdownSeconds: 6000 } });
    const state = new GameState(config, 1, matchWorldOf(TWO_LANE_MAP), {}, timingOf(config));
    spawnMapStructures(state);
    const factory = new EntityFactory(createDefaultEntityRegistry(), loadDefaultContent(TICK_RATE));
    state.entities.add(
      factory.create('monarch', 'monarch', { team: 'light', position: { x: 40, y: 30 } }),
    );
    new GuardRoster(
      factory,
      factory.definitions,
      GUARD_PLANS,
      {},
      CHECKPOINT_DEFENDER_LIMIT,
    ).layOut(state);
    let throneRoomPosts = 0;
    state.guards.forEach((post) => {
      if (post.planId === 'stronghold-throne-room') throneRoomPosts += 1;
    });

    expect(throneRoomPosts).toBe(0);
  });

  it('moves a blocked throne-room post to clear ground inside the room, never out past its front edge (DEC-461)', () => {
    const config = createDefaultGameConfig({ match: { countdownSeconds: 6000 } });
    const state = new GameState(config, 1, matchWorldOf(TWO_LANE_MAP), {}, timingOf(config));
    spawnMapStructures(state);
    const units = loadDefaultContent(TICK_RATE);
    const objects = new Map(Object.values(MAP_OBJECT_DEFINITIONS).map((d) => [d.id, d]));
    const factory = new EntityFactory(createDefaultEntityRegistry(), {
      has: (id) => units.has(id) || objects.has(id),
      get: (id) => objects.get(id) ?? units.get(id),
    });
    const throne = { x: 40, y: 30 };
    const room = roomAround(throne);
    state.entities.add(
      factory.create('monarch', 'monarch', { team: 'light', position: throne, throneRoom: room }),
    );
    // A tall block over the whole post ring: straight out from a post near the front edge, the
    // first clear point lies past that edge, outside the room.
    const half = { x: 6, y: 15 };
    state.worldObjects = new WorldObjectStore({
      objects: [
        {
          id: 'block',
          kind: 'furniture',
          isBlocking: true,
          footprints: [
            [
              { x: throne.x - half.x, y: throne.y - half.y },
              { x: throne.x + half.x, y: throne.y - half.y },
              { x: throne.x + half.x, y: throne.y + half.y },
              { x: throne.x - half.x, y: throne.y + half.y },
            ],
          ],
        },
      ],
      factory,
      entities: state.entities,
      definitions: MAP_OBJECT_DEFINITIONS,
    });
    const plan = GUARD_PLANS['stronghold-throne-room'];
    if (plan === undefined) throw new Error('No throne-room plan.');
    new GuardRoster(
      factory,
      factory.definitions,
      { 'stronghold-throne-room': plan },
      {},
      CHECKPOINT_DEFENDER_LIMIT,
    ).layOut(state);

    let posts = 0;
    state.guards.forEach((post) => {
      if (post.planId !== 'stronghold-throne-room' || post.team !== 'light') return;
      posts += 1;
      const at = { x: post.postX, y: post.postY };
      expect(isPointInRect(at, room)).toBe(true);
      expect(state.worldObjects?.blockingAt(at, 0.4)).toBeNull();
    });
    expect(posts).toBe(plan.table.reduce((sum, { count }) => sum + count, 0));
  });

  it("respawns each post by its own plan's rule when a home has two plans (DEC-454)", () => {
    const throneRoom = GUARD_PLANS['stronghold-throne-room'];
    if (throneRoom === undefined) throw new Error('No throne-room plan.');
    const { state, step } = guarded(
      {},
      { x: -20, y: 0 },
      {
        ...GUARD_PLANS,
        'stronghold-throne-room': { ...throneRoom, respawn: { kind: 'never' } },
      },
    );
    step();
    const firstOf = (planId: string): string | null => {
      let id: string | null = null;
      state.guards.forEach((post) => {
        if (id === null && post.team === 'light' && post.planId === planId) id = post.id;
      });
      return id;
    };
    const guardOn = (postId: string | null): string | null => {
      let guardId: string | null = null;
      state.guards.forEach((post) => {
        if (post.id === postId) guardId = post.guardId;
      });
      return guardId;
    };
    const palacePost = firstOf('stronghold');
    const thronePost = firstOf('stronghold-throne-room');
    for (const postId of [palacePost, thronePost]) {
      const guardId = guardOn(postId);
      if (guardId === null) throw new Error(`Post ${String(postId)} holds no guard.`);
      state.entities.get(guardId)?.getComponent(Health).applyDamage(1e6);
    }
    for (let tick = 0; tick <= 121 * TICK_RATE; tick += 1) {
      step();
    }

    expect(guardOn(palacePost)).not.toBeNull();
    expect(guardOn(thronePost)).toBeNull();
  });

  it("refills a `group` plan's posts without the other plan of its home (DEC-454, 18 §7.1)", () => {
    const palace = GUARD_PLANS.stronghold;
    if (palace === undefined || palace.respawn.kind === 'never') throw new Error('No palace plan.');
    const { state, step } = guarded(
      {},
      { x: -20, y: 0 },
      {
        ...GUARD_PLANS,
        stronghold: { ...palace, respawn: { kind: 'group', ticks: palace.respawn.ticks } },
      },
    );
    step();
    const guardsOn = (planId: string) => {
      const ids: (string | null)[] = [];
      state.guards.forEach((post) => {
        if (post.team === 'light' && post.planId === planId) ids.push(post.guardId);
      });
      return ids;
    };
    const cleared: GameEventMap['camp-cleared'][] = [];
    state.events.on('camp-cleared', (event) => cleared.push(event));
    for (const guardId of guardsOn('stronghold')) {
      if (guardId === null)
        throw new Error('Every palace post holds a guard after the first tick.');
      state.entities.get(guardId)?.getComponent(Health).applyDamage(1e6);
    }
    for (let tick = 0; tick <= 121 * TICK_RATE; tick += 1) {
      step();
    }

    // The living throne-room guards are not in the palace group: the palace clears and refills.
    expect(guardsOn('stronghold-throne-room').every((id) => id !== null)).toBe(true);
    expect(guardsOn('stronghold').every((id) => id !== null)).toBe(true);
    expect(cleared).toHaveLength(1);
  });

  it('announces a home with two `group` plans cleared once, when its last group falls, and refills each group (DEC-480 (7)(d))', () => {
    const palace = GUARD_PLANS.stronghold;
    const throneRoom = GUARD_PLANS['stronghold-throne-room'];
    if (palace === undefined || throneRoom === undefined || palace.respawn.kind === 'never') {
      throw new Error('No Stronghold plans.');
    }
    const group = { kind: 'group', ticks: palace.respawn.ticks } as const;
    const { state, step } = guarded(
      {},
      { x: -20, y: 0 },
      {
        ...GUARD_PLANS,
        stronghold: { ...palace, respawn: group },
        'stronghold-throne-room': { ...throneRoom, respawn: group },
      },
    );
    step();
    const cleared: GameEventMap['camp-cleared'][] = [];
    state.events.on('camp-cleared', (event) => cleared.push(event));
    const killAll = (planId: string): void => {
      state.guards.forEach((post) => {
        if (post.team !== 'light' || post.planId !== planId) return;
        if (post.guardId === null) throw new Error(`A ${planId} post holds no guard.`);
        state.entities.get(post.guardId)?.getComponent(Health).applyDamage(1e6);
      });
      for (let tick = 0; tick < TICK_RATE; tick += 1) step();
    };

    killAll('stronghold');
    expect(cleared).toEqual([]);
    killAll('stronghold-throne-room');
    expect(cleared.map(({ entityId }) => state.entities.get(entityId)?.definitionId)).toEqual([
      'stronghold',
    ]);

    // The palace started its own timer while the throne room still held guards: both refill, and
    // a refill sends no clear.
    for (let tick = 0; tick <= 121 * TICK_RATE; tick += 1) step();
    const isHeld = (planId: string): boolean => {
      let held = true;
      state.guards.forEach((post) => {
        if (post.team === 'light' && post.planId === planId && post.guardId === null) held = false;
      });
      return held;
    };
    expect(isHeld('stronghold')).toBe(true);
    expect(isHeld('stronghold-throne-room')).toBe(true);
    expect(cleared).toHaveLength(1);
  });

  it('hashes a guard post change: filling and vacating a post each change the hash', () => {
    const hasher = new StateHasher();
    const { state, step } = guarded();
    step();
    const filled = hasher.hash(state);
    expect(state.guards.size).toBeGreaterThan(0);
    let isFirstFilled = false;
    state.guards.forEach(({ guardId }, index) => {
      if (index === 0) isFirstFilled = guardId !== null;
    });
    expect(isFirstFilled).toBe(true);

    state.guards.vacate(0, state.tick + 100);
    const vacated = hasher.hash(state);
    state.guards.vacate(0, state.tick + 200);
    const later = hasher.hash(state);
    state.guards.fill(0, 'someone-else');
    const refilled = hasher.hash(state);

    expect(new Set([filled, vacated, later, refilled]).size).toBe(4);
  });

  it('counts every refill: a blocked one once, when its post comes due, not on every tick it waits, and each one that succeeds (DEC-169)', () => {
    const cap = 5;
    const { state, step } = guarded({ limits: { maxUnitsPerTeam: cap } });
    let lightPosts = 0;
    state.guards.forEach(({ team }) => {
      lightPosts += team === 'light' ? 1 : 0;
    });
    const blocked = lightPosts - cap;
    // DEC-169: the `cap` refills that fit are requests met in full, so they count as requested
    // with nothing suppressed; `later` is the refills after the first tick, `again` those blocked.
    const asked = (later: number, again: number) => ({
      unitsRequested: lightPosts + later,
      unitsSuppressed: blocked + again,
    });
    const counters = () => {
      const { unitsRequested, unitsSuppressed } = state.teams.light;
      return { unitsRequested, unitsSuppressed };
    };

    step();
    expect(blocked).toBeGreaterThan(0);
    expect(counters()).toEqual(asked(0, 0));
    for (let tick = 0; tick < 100; tick += 1) {
      step();
    }
    expect(counters()).toEqual(asked(0, 0));

    // A dead guard frees one place, which a waiting post takes at once; when the dead guard's own
    // post comes due 120 s later, the cap is full again and that refill is counted, once.
    let fallen = '';
    state.guards.forEach(({ team, guardId }) => {
      fallen ||= team === 'light' && guardId !== null ? guardId : '';
    });
    expect(state.entities.get(fallen)).toBeDefined();
    state.entities.get(fallen)?.getComponent(Health).applyDamage(1e6);
    for (let tick = 0; tick < 120 * TICK_RATE; tick += 1) {
      step();
    }
    expect(counters()).toEqual(asked(1, 0));
    step();
    expect(counters()).toEqual(asked(2, 1));
    for (let tick = 0; tick < 100; tick += 1) {
      step();
    }
    expect(counters()).toEqual(asked(2, 1));
  });

  it('empties the post of a guard that changes team, and refills it after the respawn time', () => {
    const { state, step, guardsOf } = guarded();
    step();
    const turned = guardsOf('spawner-tower', 'light')[0];
    if (turned === null || turned === undefined) {
      throw new Error('The first spawner-tower post holds no guard.');
    }
    const from = state.entities.get(turned)?.getComponent(TeamMembership).setTeam('dark');
    state.events.emit('team-changed', {
      entityId: turned,
      from: from ?? 'light',
      to: 'dark',
      cause: 'conversion',
    });

    step();
    expect(guardsOf('spawner-tower', 'light')[0]).toBeNull();
    expect(state.guards.slotOf(turned)).toBeUndefined();
    expect(state.entities.isAlive(turned)).toBe(true);

    for (let tick = 0; tick < 120 * TICK_RATE; tick += 1) {
      step();
    }
    const [refilled] = guardsOf('spawner-tower', 'light');
    expect(refilled).not.toBeNull();
    expect(refilled).not.toBe(turned);
    expect(state.entities.teamOf(refilled ?? '')).toBe('light');
  });

  describe('forest camps (18 §7.1)', () => {
    /** The two-lane map with one neutral medium forest camp; countdown 2 s (60 ticks). */
    const camped = () => {
      const map: MapDefinition = {
        ...TWO_LANE_MAP,
        features: [
          ...TWO_LANE_MAP.features,
          {
            id: 'camp-0',
            kind: 'camp',
            team: 'neutral',
            definitionId: 'forest-camp-medium',
            position: { x: 100, y: 50 },
            minimapGlyph: { shape: 'dot', size: 4, colourRole: 'neutral' },
          },
        ],
      };
      const config = createDefaultGameConfig({ match: { countdownSeconds: 2 } });
      const state = new GameState(config, 1, matchWorldOf(map), {}, timingOf(config));
      spawnMapStructures(state);
      const factory = new EntityFactory(
        createDefaultEntityRegistry(),
        loadDefaultContent(TICK_RATE),
      );
      const roster = new GuardRoster(
        factory,
        factory.definitions,
        GUARD_PLANS,
        {},
        CHECKPOINT_DEFENDER_LIMIT,
      );
      roster.layOut(state);
      const cleared: string[] = [];
      state.events.on('camp-cleared', ({ entityId }) => cleared.push(entityId));
      const payloads: GameEventMap['camp-cleared'][] = [];
      state.events.on('camp-cleared', (payload) => payloads.push(payload));
      const step = (ticks = 1) => {
        for (let tick = 0; tick < ticks; tick += 1) {
          roster.update(state);
          state.advanceTick();
        }
      };
      const campMobs = () => {
        const ids: (string | null)[] = [];
        state.guards.forEach((post) => {
          if (post.team === 'neutral') {
            ids.push(post.guardId);
          }
        });
        return ids;
      };
      const killCamp = (count: number) => {
        campMobs()
          .slice(0, count)
          .forEach((id) =>
            state.entities
              .get(id ?? '')
              ?.getComponent(Health)
              .applyDamage(1e6),
          );
      };
      return { state, step, campMobs, killCamp, cleared, payloads };
    };

    it('stays empty until the countdown ends, then spawns its whole group', () => {
      const { step, campMobs } = camped();

      step(60);
      expect(campMobs()).toEqual([null, null, null, null]);

      step();
      expect(campMobs().every((id) => id !== null)).toBe(true);
    });

    it('waits for its last mob, emits camp-cleared once, and comes back together 120 s later', () => {
      const { step, campMobs, killCamp, cleared } = camped();
      step(61);

      killCamp(3);
      step(121 * TICK_RATE);
      expect(campMobs().filter((id) => id === null)).toHaveLength(3);
      expect(cleared).toEqual([]);

      killCamp(4);
      step();
      expect(cleared).toHaveLength(1);
      expect(campMobs()).toEqual([null, null, null, null]);

      step(120 * TICK_RATE - 1);
      expect(campMobs()).toEqual([null, null, null, null]);
      step();
      expect(campMobs().every((id) => id !== null)).toBe(true);
      expect(cleared).toHaveLength(1);
    });

    it('hashes a cleared and respawned camp the same in two runs, and a later clear differently', () => {
      const hasher = new StateHasher();
      // Clears the camp `delay` ticks after the countdown, then stops at one fixed tick.
      const play = (delay: number) => {
        const { state, step, campMobs, killCamp, cleared } = camped();
        step(61);
        const filled = hasher.hash(state);
        expect(campMobs().every((id) => id !== null)).toBe(true);
        step(delay);
        killCamp(4);
        step();
        expect(cleared).toHaveLength(1);
        const waiting = hasher.hash(state);
        step(120 * TICK_RATE);
        expect(campMobs().every((id) => id !== null)).toBe(true);
        return { filled, waiting, respawned: hasher.hash(state) };
      };

      const first = play(0);
      const second = play(0);
      expect(second).toEqual(first);
      expect(new Set([first.filled, first.waiting, first.respawned]).size).toBe(3);

      // Clearing one tick later ends at another tick, so compare the waiting hash at one tick.
      const waitingAt = (delay: number) => {
        const { state, step, killCamp } = camped();
        step(61 + delay);
        killCamp(4);
        step();
        step(65 - state.tick);
        return hasher.hash(state);
      };
      expect(waitingAt(0)).toBe(waitingAt(0));
      expect(waitingAt(0)).not.toBe(waitingAt(1));
    });

    it('gives an emptied post no respawn time while its group stands, then times all from the last loss', () => {
      const { state, step, killCamp } = camped();
      const respawnTicks = () => {
        const ticks: (number | null)[] = [];
        state.guards.forEach((post) => {
          if (post.team === 'neutral') {
            ticks.push(post.respawnAtTick);
          }
        });
        return ticks;
      };
      step(61);

      killCamp(3);
      step();
      // The group filled when the countdown ended (tick 60); the living mob's post keeps that tick.
      expect(respawnTicks()).toEqual([null, null, null, 60]);

      killCamp(4);
      const lastLoss = state.tick;
      step();
      const back = lastLoss + 120 * TICK_RATE;
      expect(respawnTicks()).toEqual([back, back, back, back]);
    });

    it('names who killed the last mob, and their team, in camp-cleared', () => {
      const { state, step, campMobs, payloads } = camped();
      step(61);
      const guardOn = (team: 'light' | 'dark') => {
        let found = '';
        state.guards.forEach(({ team: postTeam, guardId }) => {
          if (postTeam === team && guardId !== null) {
            found ||= guardId;
          }
        });
        return found;
      };
      const [light, dark] = [guardOn('light'), guardOn('dark')];
      const killBy = (victimId: string, attackerId: string) => {
        state.entities.get(victimId)?.getComponent(Health).applyDamage(1e6);
        state.events.emit('entity-died', {
          entityId: victimId,
          killer: { attackerId, kind: 'weapon', definitionId: 'test-blade' },
        });
      };
      const mobs = campMobs().map((id) => id ?? '');
      let camp = '';
      state.guards.forEach(({ team, homeId }) => {
        camp = team === 'neutral' ? homeId : camp;
      });

      // Dark kills three, Light the last: the last kill names who cleared the camp.
      mobs.slice(0, 3).forEach((id) => {
        killBy(id, dark);
      });
      step();
      killBy(mobs[3] ?? '', light);
      step();

      expect(payloads).toEqual([{ entityId: camp, team: 'light', killerId: light }]);
    });

    it('names no killer or team in camp-cleared when the killer is no longer in the store', () => {
      const { state, step, campMobs, payloads } = camped();
      step(61);
      const mobs = campMobs().map((id) => id ?? '');
      mobs.forEach((id) => {
        state.entities.get(id)?.getComponent(Health).applyDamage(1e6);
        state.events.emit('entity-died', {
          entityId: id,
          killer: { attackerId: 'removed-killer', kind: 'weapon', definitionId: 'test-blade' },
        });
      });
      step();

      expect(payloads).toMatchObject([{ team: null, killerId: null }]);
    });

    it('names no killer or team in camp-cleared when the last mob died outside the damage pipeline', () => {
      const { step, killCamp, payloads } = camped();
      step(61);

      killCamp(4);
      step();

      expect(payloads).toMatchObject([{ team: null, killerId: null }]);
    });
  });

  it('finds clear ground for a blocked post when its leash span is shorter than a nav cell', () => {
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP));
    spawnMapStructures(state);
    const units = loadDefaultContent(TICK_RATE);
    const objects = new Map(Object.values(MAP_OBJECT_DEFINITIONS).map((d) => [d.id, d]));
    // One factory for guards and the map object, so entity ids come from one counter.
    const factory = new EntityFactory(createDefaultEntityRegistry(), {
      has: (id) => units.has(id) || objects.has(id),
      get: (id) => objects.get(id) ?? units.get(id),
    });
    let home: Entity | undefined;
    state.entities.forEach((entity) => {
      if (entity.kind === 'spawner-tower' && state.entities.teamOf(entity.id) === 'light') {
        home ??= entity;
      }
    });
    const { position, radius } = home?.getComponent(Transform) ?? {
      position: { x: 0, y: 0 },
      radius: 0,
    };
    // Posts at radius + 2, the leash edge at radius + 5: a 3 m span, under the 5 m nav cell. A
    // block reaching 1 m past the posts leaves clear ground only inside that span.
    const half = radius + 3;
    const square = [
      { x: position.x - half, y: position.y - half },
      { x: position.x + half, y: position.y - half },
      { x: position.x + half, y: position.y + half },
      { x: position.x - half, y: position.y + half },
    ];
    state.worldObjects = new WorldObjectStore({
      objects: [{ id: 'block', kind: 'furniture', isBlocking: true, footprints: [square] }],
      factory,
      entities: state.entities,
      definitions: MAP_OBJECT_DEFINITIONS,
    });
    const base = GUARD_PLANS['spawner-tower'];
    if (base === undefined) {
      throw new Error('no spawner-tower guard plan');
    }
    const plan = { ...base, postGap: 2, leashRadius: 5 };
    new GuardRoster(
      factory,
      factory.definitions,
      { 'spawner-tower': plan },
      {},
      CHECKPOINT_DEFENDER_LIMIT,
    ).layOut(state);

    let posts = 0;
    state.guards.forEach((post) => {
      if (post.homeId !== home?.id) return;
      posts += 1;
      const gap = Math.hypot(post.postX - post.homeX, post.postY - post.homeY);
      expect(state.worldObjects?.blockingAt({ x: post.postX, y: post.postY }, 0.4)).toBeNull();
      expect(gap - post.leash.homeRadius).toBeLessThanOrEqual(plan.leashRadius);
    });
    expect(posts).toBe(4);
  });

  it('falls back to ground clear of map objects when the coarse nav grid blocks the whole leash', () => {
    const state = new GameState(createDefaultGameConfig(), 1, matchWorldOf(TWO_LANE_MAP));
    spawnMapStructures(state);
    const units = loadDefaultContent(TICK_RATE);
    const objects = new Map(Object.values(MAP_OBJECT_DEFINITIONS).map((d) => [d.id, d]));
    const factory = new EntityFactory(createDefaultEntityRegistry(), {
      has: (id) => units.has(id) || objects.has(id),
      get: (id) => objects.get(id) ?? units.get(id),
    });
    let home: Entity | undefined;
    state.entities.forEach((entity) => {
      if (entity.kind === 'spawner-tower' && state.entities.teamOf(entity.id) === 'light') {
        home ??= entity;
      }
    });
    const { position, radius } = home?.getComponent(Transform) ?? {
      position: { x: 0, y: 0 },
      radius: 0,
    };
    const square = (half: number) => [
      { x: position.x - half, y: position.y - half },
      { x: position.x + half, y: position.y - half },
      { x: position.x + half, y: position.y + half },
      { x: position.x - half, y: position.y + half },
    ];
    // The object covers the posts; the grid is blocked out past the leash edge, as a footprint
    // stamped onto coarse cells is.
    state.world?.grid.stampFootprint(square(radius + 10));
    state.worldObjects = new WorldObjectStore({
      objects: [
        { id: 'block', kind: 'furniture', isBlocking: true, footprints: [square(radius + 3)] },
      ],
      factory,
      entities: state.entities,
      definitions: MAP_OBJECT_DEFINITIONS,
    });
    const base = GUARD_PLANS['spawner-tower'];
    if (base === undefined) {
      throw new Error('no spawner-tower guard plan');
    }
    new GuardRoster(
      factory,
      factory.definitions,
      { 'spawner-tower': base },
      {},
      CHECKPOINT_DEFENDER_LIMIT,
    ).layOut(state);

    let posts = 0;
    state.guards.forEach((post) => {
      if (post.homeId !== home?.id) return;
      posts += 1;
      const gap = Math.hypot(post.postX - post.homeX, post.postY - post.homeY);
      expect(state.worldObjects?.blockingAt({ x: post.postX, y: post.postY }, 0.4)).toBeNull();
      expect(gap - post.leash.homeRadius).toBeLessThanOrEqual(base.leashRadius);
    });
    expect(posts).toBe(4);
  });

  describe('zone homes (18 §7)', () => {
    const CENTRE = { x: 100, y: 50 };
    const square = (half: number) => [
      { x: CENTRE.x - half, y: CENTRE.y - half },
      { x: CENTRE.x + half, y: CENTRE.y - half },
      { x: CENTRE.x + half, y: CENTRE.y + half },
      { x: CENTRE.x - half, y: CENTRE.y + half },
    ];
    const ZONE_PLAN: AuthoredGuardPlan = {
      table: [{ mobId: 'heavy-camp-mob', count: 1 }],
      leashRadius: 8,
      postGap: 0,
      leashTolerance: 5,
      activation: { at: 'match-start' },
      respawn: { kind: 'each', seconds: 5 },
      canLevel: false,
    };

    /**
     * The two-lane map with a neutral capture point at `CENTRE` (a 20 m square floor) and a
     * blocking 8 m keep on its anchor; countdown 2 s (60 ticks).
     */
    const zoned = (plan: Partial<AuthoredGuardPlan> = {}) => {
      const config = createDefaultGameConfig({ match: { countdownSeconds: 2 } });
      const state = new GameState(config, 1, matchWorldOf(TWO_LANE_MAP), {}, timingOf(config));
      spawnMapStructures(state);
      const units = loadDefaultContent(TICK_RATE);
      const objects = new Map(Object.values(MAP_OBJECT_DEFINITIONS).map((d) => [d.id, d]));
      const factory = new EntityFactory(createDefaultEntityRegistry(), {
        has: (id) => units.has(id) || objects.has(id) || ZONE_DEFINITIONS.has(id),
        get: (id) =>
          objects.get(id) ?? (ZONE_DEFINITIONS.has(id) ? ZONE_DEFINITIONS.get(id) : units.get(id)),
      });
      const zone = factory.create('capture-point', 'capture-point', {
        position: CENTRE,
        team: 'neutral',
        area: [square(10)],
      });
      state.entities.add(zone);
      state.worldObjects = new WorldObjectStore({
        objects: [{ id: 'keep', kind: 'furniture', isBlocking: true, footprints: [square(4)] }],
        factory,
        entities: state.entities,
        definitions: MAP_OBJECT_DEFINITIONS,
      });
      const roster = new GuardRoster(
        factory,
        factory.definitions,
        loadGuardPlans(TICK_RATE, { 'capture-point': { ...ZONE_PLAN, ...plan } }),
        {
          1: {
            table: [{ mobId: 'light-assist-mob', count: 2 }],
            postGap: 2,
            leashTolerance: 5,
            canLevel: true,
          },
        },
        CHECKPOINT_DEFENDER_LIMIT,
      );
      roster.layOut(state);
      const cleared: string[] = [];
      state.events.on('camp-cleared', ({ entityId }) => cleared.push(entityId));
      const step = (ticks = 1) => {
        for (let tick = 0; tick < ticks; tick += 1) {
          roster.update(state);
          state.advanceTick();
        }
      };
      const posts = () => {
        const found: GuardSlot[] = [];
        state.guards.forEach((post) => {
          if (post.homeId === zone.id) found.push(post);
        });
        return found;
      };
      const kill = () => {
        for (const { guardId } of posts()) {
          state.entities
            .get(guardId ?? '')
            ?.getComponent(Health)
            .applyDamage(1e6);
        }
      };
      return { state, zone, roster, step, posts, kill, cleared };
    };

    it('posts a zone’s guard inside its area and off the keep, with home radius 0', () => {
      const { zone, step, posts, state } = zoned();
      const area = zone.getComponent(ZoneArea);

      step();

      const [post] = posts();
      if (post === undefined) throw new Error('no zone post');
      const at = { x: post.postX, y: post.postY };
      expect(post.leash.homeRadius).toBe(0);
      expect(area.contains(at)).toBe(true);
      expect(state.worldObjects?.blockingAt(at, 0.8)).toBeNull();
      // A zone has no Health, yet counts as standing: the post is filled.
      expect(post.guardId).not.toBeNull();
    });

    it('never refills a `never` post, and announces no clear', () => {
      const { step, posts, kill, cleared } = zoned({ respawn: { kind: 'never' } });
      step();
      kill();

      step(10 * 60 * TICK_RATE);

      expect(posts().map(({ guardId }) => guardId)).toEqual([null]);
      expect(cleared).toEqual([]);
    });

    it('keeps checkpoint defenders out of a `group` plan: the plan clears and refills without them (18 §7.1)', () => {
      const { state, zone, roster, step, posts, cleared } = zoned({
        respawn: { kind: 'group', seconds: 5 },
      });
      step();
      roster.defend(state, zone.id, 1, 'neutral');
      step();
      const own = () => posts().filter(({ checkpoint }) => checkpoint === undefined);
      const defenders = () => posts().filter(({ checkpoint }) => checkpoint !== undefined);
      const held = defenders().map(({ guardId }) => guardId);
      expect(held).toHaveLength(2);
      expect(held.every((id) => id !== null)).toBe(true);

      state.entities
        .get(own()[0]?.guardId ?? '')
        ?.getComponent(Health)
        .applyDamage(1e6);
      step();
      expect(cleared).toEqual([zone.id]);
      expect(defenders().map(({ guardId }) => guardId)).toEqual(held);

      step(5 * TICK_RATE);
      expect(own()[0]?.guardId).not.toBeNull();
      expect(defenders().map(({ guardId }) => guardId)).toEqual(held);
    });

    it('fills its posts `delaySeconds` after the countdown ends', () => {
      const { step, posts } = zoned({ activation: { at: 'countdown-end', delaySeconds: 120 } });

      // The countdown ends at tick 60; the posts fill on tick 60 + 120 s.
      step(60 + 120 * TICK_RATE);
      expect(posts().map(({ guardId }) => guardId)).toEqual([null]);
      step();
      expect(posts()[0]?.guardId).not.toBeNull();
    });

    it('runs the same way twice: the same state hash', () => {
      const hashes = [1, 2].map(() => {
        const { state, step, kill } = zoned({
          activation: { at: 'countdown-end', delaySeconds: 1 },
        });
        step(200);
        kill();
        step(10 * TICK_RATE);
        return new StateHasher().hash(state);
      });

      expect(hashes[0]).toBe(hashes[1]);
    });
  });
});
