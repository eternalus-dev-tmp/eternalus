import { describe, expect, it } from 'vitest';

import { damageStepsWithoutLaneProgress } from './combat/__fixtures__/damageSteps';
import { DamagePipeline } from './combat/DamagePipeline';
import { Health } from './components/Health';
import { ThroneRoom } from './components/ThroneRoom';
import { Transform } from './components/Transform';
import { createDefaultGameConfig } from './config/defaultGameConfig';
import { MONARCH_PROFILE } from './content/ai/sovereigns/sovereignProfiles';
import { NullLogger } from './diagnostics/NullLogger';
import { runReplay } from './diagnostics/replay';
import type { Entity } from './entities/Entity';
import { MapGenerator } from './map/MapGenerator';
import { MapObjectBuilder } from './map/MapObjectBuilder';
import { MapPresentationBuilder } from './map/MapPresentationBuilder';
import { Simulation } from './Simulation';
import type { GameEventMap } from './state/GameEvents.types';
import type { GameState } from './state/GameState';
import type { Team } from './teams/teams.types';
import { isPointInRect } from './utils/geometry';
import type { Rect, Vec2 } from './utils/geometry.types';

const seed = 7;
const config = createDefaultGameConfig({ match: { countdownSeconds: 1 } });
const map = new MapGenerator().generate(config, seed);
const mapObjects = new MapObjectBuilder().build(map, new MapPresentationBuilder().build(map));
const build = () => new Simulation({ config, seed, map, mapObjects, logger: new NullLogger() });
/** Past the 1 s countdown, so units may move and attack. */
const PAST_COUNTDOWN = 2 * config.tickRate;

const stateOf = (simulation: Simulation): GameState =>
  (simulation as unknown as { readonly state: GameState }).state;

/** The team's King, found by family: built when the match is built, or on tick 1. */
const kingOf = (state: GameState, team: Team): Entity => {
  let king: Entity | undefined;
  state.entities.forEach((entity) => {
    if (entity.family === 'sovereign' && state.entities.teamOf(entity.id) === team) king = entity;
  });
  if (king === undefined) throw new Error(`No ${team} King`);
  return king;
};

const gap = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * A match past its countdown, the `team` King's throne point and throne room (the box he keeps,
 * DEC-461), and a `dev-spawn` helper.
 */
const setUp = (team: Team = 'light') => {
  const simulation = build();
  simulation.step();
  const state = stateOf(simulation);
  const king = kingOf(state, team);
  const { throne, bounds: room } = king.getComponent(ThroneRoom);
  while (simulation.tick < PAST_COUNTDOWN) simulation.step();
  const hits: GameEventMap['damage-applied'][] = [];
  simulation.on('damage-applied', (hit) => {
    if (hit.source.attackerId === king.id) hits.push(hit);
  });
  /** Spawns one unit of `kind` at `offset` from the throne point; returns its id. */
  const spawn = (definitionId: string, team: Team, offset: Vec2, kind = 'light-mob'): string => {
    const before = new Set<string>();
    state.entities.forEach(({ id }) => before.add(id));
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind,
      definitionId,
      team,
      at: { x: throne.x + offset.x, y: throne.y + offset.y },
      count: 1,
    });
    simulation.step();
    let spawned: string | undefined;
    state.entities.forEach(({ id }) => {
      if (!before.has(id) && state.entities.get(id)?.definitionId === definitionId) spawned = id;
    });
    if (spawned === undefined) throw new Error(`${definitionId} was not spawned`);
    return spawned;
  };
  return { simulation, state, king, throne, room, hits, spawn };
};

describe('the King (DEC-72)', () => {
  it.each(['light', 'dark'] as const)(
    'fights an enemy in his throne room, never leaves its box, and walks back to his throne (%s, DEC-461)',
    (team) => {
      const { simulation, state, king, throne, room, hits, spawn } = setUp(team);
      // A Legend: it outlasts the Host's first blows, so the King reaches it (DEC-460: 10 guards).
      const enemy = team === 'light' ? 'dark' : 'light';
      const intruder = spawn('warrior', enemy, { x: 0, y: 6 }, 'warrior');
      let farthest = 0;
      let isAlwaysInRoom = true;
      const watch = () => {
        const at = king.getComponent(Transform).position;
        farthest = Math.max(farthest, gap(at, throne));
        isAlwaysInRoom &&= isPointInRect(at, room);
      };

      for (
        let tick = 0;
        tick < 30 * config.tickRate && state.entities.isAlive(intruder);
        tick += 1
      ) {
        simulation.step();
        watch();
      }
      expect(hits.some(({ targetId }) => targetId === intruder)).toBe(true);
      expect(state.entities.isAlive(intruder)).toBe(false);
      for (let tick = 0; tick < 10 * config.tickRate; tick += 1) {
        simulation.step();
        watch();
      }
      expect(farthest).toBeGreaterThan(MONARCH_PROFILE.arrivalRadius);
      expect(isAlwaysInRoom).toBe(true);
      expect(gap(king.getComponent(Transform).position, throne)).toBeLessThanOrEqual(
        MONARCH_PROFILE.arrivalRadius + 0.5,
      );

      const replay = simulation.exportReplay();
      const hash = simulation.hash();
      expect(
        runReplay(
          { ...replay, checkpoints: [...replay.checkpoints, { tick: simulation.tick, hash }] },
          build,
        ),
      ).toEqual({ firstDivergence: null, finalHash: hash });
    },
  );

  it.each(['light', 'dark'] as const)(
    'walks round the throne to an intruder 20 m behind it and hits it, inside his room (%s, DEC-461)',
    (team) => {
      const { simulation, king, throne, room, hits, spawn } = setUp(team);
      // Straight behind the throne, toward the back of the room: just past the throne furniture,
      // which blocks the ground from about 4 m to 19 m behind the throne point.
      const back = Math.sign(room.x + room.width / 2 - throne.x);
      const stray = spawn('light-camp-mob', 'neutral', { x: 20 * back, y: 0 });
      let isAlwaysInRoom = true;

      for (
        let tick = 0;
        tick < 20 * config.tickRate && !hits.some(({ targetId }) => targetId === stray);
        tick += 1
      ) {
        simulation.step();
        isAlwaysInRoom &&= isPointInRect(king.getComponent(Transform).position, room);
      }
      expect(hits.map(({ targetId }) => targetId)).toContain(stray);
      expect(isAlwaysInRoom).toBe(true);
    },
  );

  it('attacks a neutral unit in his throne room', () => {
    const { simulation, state, hits, spawn } = setUp();
    const stray = spawn('light-camp-mob', 'neutral', { x: 0, y: -6 });
    const health = state.entities.get(stray)?.getComponent(Health);

    for (let tick = 0; tick < 10 * config.tickRate && hits.length === 0; tick += 1) {
      simulation.step();
    }
    expect(hits.map(({ targetId }) => targetId)).toContain(stray);
    expect(health?.current).toBeLessThan(health?.max ?? 0);
  });

  it('hits two units in front of him with one swing (cleave, DEC-480 (6))', () => {
    const { simulation, state, king } = setUp();
    // Two strays 2.6 m from him, 0.5 m to each side of one line into his throne room: both in his
    // reach, spawned on one tick, so his first swing finds both.
    const { position } = king.getComponent(Transform);
    const before = new Set<string>();
    state.entities.forEach(({ id }) => before.add(id));
    for (const side of [-0.5, 0.5]) {
      simulation.enqueueCommand({
        type: 'dev-spawn',
        kind: 'light-mob',
        definitionId: 'light-camp-mob',
        team: 'neutral',
        at: {
          x: position.x + side,
          y: position.y - 2.6,
        },
        count: 1,
      });
    }
    simulation.step();
    const strays: string[] = [];
    state.entities.forEach(({ id }) => {
      if (!before.has(id)) strays.push(id);
    });
    const swings = new Map<number, Set<string>>();
    simulation.on('damage-applied', ({ targetId, source }) => {
      if (source.attackerId !== king.id) return;
      swings.set(simulation.tick, (swings.get(simulation.tick) ?? new Set()).add(targetId));
    });

    for (let tick = 0; tick < 5 * config.tickRate && swings.size === 0; tick += 1) {
      simulation.step();
    }
    expect(strays).toHaveLength(2);
    expect([...swings.values()]).toEqual([new Set(strays)]);
  });

  it('leaves alone a unit 1 m past a side of his throne room and stays at his throne (DEC-461)', () => {
    const { simulation, king, throne, room, hits, spawn } = setUp();
    const outside = spawn('light-camp-mob', 'neutral', { x: 0, y: room.y - 1 - throne.y });

    for (let tick = 0; tick < 5 * config.tickRate; tick += 1) simulation.step();
    expect(hits.some(({ targetId }) => targetId === outside)).toBe(false);
    expect(gap(king.getComponent(Transform).position, throne)).toBeLessThanOrEqual(
      MONARCH_PROFILE.arrivalRadius + 0.5,
    );
  });

  it('keeps the palace guards outside the palace and a second guard group of 6 light, 2 medium and 2 heavy in his throne room (DEC-454, DEC-460, DEC-461)', () => {
    const { state, throne, room } = setUp();
    type Post = {
      mobId: string;
      home: Vec2;
      post: Vec2;
      homeBox: Rect;
      homeRadius: number;
      leashRadius: number;
    };
    const palace: Post[] = [];
    const throneRoom: Post[] = [];
    state.guards.forEach((slot) => {
      if (state.entities.get(slot.homeId)?.kind !== 'stronghold' || slot.team !== 'light') return;
      const post = {
        mobId: slot.mobId,
        home: { x: slot.homeX, y: slot.homeY },
        post: { x: slot.postX, y: slot.postY },
        homeBox: slot.homeBox,
        homeRadius: slot.homeRadius,
        leashRadius: slot.leashRadius,
      };
      (slot.planId === 'stronghold-throne-room' ? throneRoom : palace).push(post);
    });

    expect(new Set(palace.map(({ mobId }) => mobId))).toEqual(
      new Set(['light-guard', 'heavy-guard']),
    );
    for (const { home, post, homeRadius } of palace) {
      expect(isPointInRect(home, room)).toBe(false);
      expect(gap(post, home)).toBeGreaterThanOrEqual(homeRadius);
    }
    const counts: Record<string, number> = {};
    for (const { mobId } of throneRoom) counts[mobId] = (counts[mobId] ?? 0) + 1;
    expect(counts).toEqual({ 'light-guard': 6, 'medium-guard': 2, 'heavy-guard': 2 });
    expect(palace.length + throneRoom.length).toBe(18);
    for (const { home, post, homeBox, leashRadius } of throneRoom) {
      expect(gap(home, throne)).toBe(0);
      expect(homeBox).toEqual(room);
      expect(leashRadius).toBe(0);
      expect(isPointInRect(post, room)).toBe(true);
    }
  });

  it('hits back at a Legend in his throne room, falls to its attack by command after his BuffTowers, and the match ends (DEC-73)', () => {
    const simulation = build();
    simulation.step();
    const state = stateOf(simulation);
    const king = kingOf(state, 'dark');
    const { throne } = king.getComponent(ThroneRoom);
    const towers: string[] = [];
    state.entities.forEach((entity) => {
      if (state.entities.teamOf(entity.id) !== 'dark') return;
      if (entity.kind === 'buff-tower') towers.push(entity.id);
    });
    while (simulation.tick < PAST_COUNTDOWN) simulation.step();
    const kingHits: string[] = [];
    const deaths: GameEventMap['entity-died'][] = [];
    const ended: GameEventMap['match-ended'][] = [];
    simulation.on('damage-applied', ({ targetId, source }) => {
      if (source.attackerId === king.id) kingHits.push(targetId);
    });
    simulation.on('entity-died', (event) => deaths.push(event));
    simulation.on('match-ended', (event) => ended.push(event));
    const damage = new DamagePipeline(damageStepsWithoutLaneProgress());
    /** Takes `amount` off a unit by an attackerless hit (test set-up, not a kill by anyone). */
    const hurt = (id: string, amount: number) => {
      damage.apply(state, id, amount, {
        attackerId: null,
        kind: 'environment',
        definitionId: 'king-test',
      });
    };
    for (const id of towers) hurt(id, state.entities.get(id)?.getComponent(Health).total ?? 0);
    // A light Legend 4 m beside the throne point: inside the throne room (DEC-461).
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'light',
      at: { x: throne.x, y: throne.y + 4 },
      count: 1,
    });
    simulation.step();
    let legendId: string | undefined;
    state.entities.forEach(({ id, family }) => {
      if (family === 'legend' && state.entities.teamOf(id) === 'light') legendId = id;
    });
    if (legendId === undefined) throw new Error('No light Legend');

    for (let tick = 0; tick < 10 * config.tickRate && !kingHits.includes(legendId); tick += 1) {
      simulation.step();
    }
    expect(kingHits).toContain(legendId);
    const kingHealth = king.getComponent(Health);
    hurt(king.id, kingHealth.total - 1);
    for (let tick = 0; tick < 10 * config.tickRate && ended.length === 0; tick += 1) {
      simulation.enqueueCommand({ type: 'attack-target', actorId: legendId, targetId: king.id });
      simulation.step();
    }

    expect(state.entities.isAlive(king.id)).toBe(false);
    expect(deaths.find(({ entityId }) => entityId === king.id)?.killer.attackerId).toBe(legendId);
    expect(ended.map(({ result: { winner, condition } }) => ({ winner, condition }))).toEqual([
      { winner: 'light', condition: 'objective-lost' },
    ]);
  });
});
