import { describe, expect, it } from 'vitest';

import { damageStepsWithoutLaneProgress } from './combat/__fixtures__/damageSteps';
import { DamagePipeline } from './combat/DamagePipeline';
import { Health } from './components/Health';
import { Transform } from './components/Transform';
import { createDefaultGameConfig } from './config/defaultGameConfig';
import { MONARCH_PROFILE } from './content/ai/sovereigns/sovereignProfiles';
import { GUARD_LEASH } from './content/structures/guardLeash';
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
import type { Vec2 } from './utils/geometry.types';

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

/** A match past its countdown, its light King's throne point, and a `dev-spawn` helper. */
const setUp = () => {
  const simulation = build();
  simulation.step();
  const state = stateOf(simulation);
  const king = kingOf(state, 'light');
  const throne = { ...king.getComponent(Transform).position };
  while (simulation.tick < PAST_COUNTDOWN) simulation.step();
  const hits: GameEventMap['damage-applied'][] = [];
  simulation.on('damage-applied', (hit) => {
    if (hit.source.attackerId === king.id) hits.push(hit);
  });
  /** Spawns one unit `dx` m toward the palace centre from the throne point; returns its id. */
  const spawn = (definitionId: string, team: Team, dx: number): string => {
    const before = new Set<string>();
    state.entities.forEach(({ id }) => before.add(id));
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'light-mob',
      definitionId,
      team,
      at: { x: throne.x + dx, y: throne.y },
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
  return { simulation, state, king, throne, hits, spawn };
};

describe('the King (DEC-72)', () => {
  it('fights an enemy in his throne room, never leaves it, and walks back to his throne', () => {
    const { simulation, state, king, throne, hits, spawn } = setUp();
    const intruder = spawn('light-guard', 'dark', 6);
    let farthest = 0;

    for (let tick = 0; tick < 30 * config.tickRate && state.entities.isAlive(intruder); tick += 1) {
      simulation.step();
      farthest = Math.max(farthest, gap(king.getComponent(Transform).position, throne));
    }
    expect(hits.some(({ targetId }) => targetId === intruder)).toBe(true);
    expect(state.entities.isAlive(intruder)).toBe(false);
    for (let tick = 0; tick < 10 * config.tickRate; tick += 1) {
      simulation.step();
      farthest = Math.max(farthest, gap(king.getComponent(Transform).position, throne));
    }
    expect(farthest).toBeGreaterThan(MONARCH_PROFILE.arrivalRadius);
    expect(farthest).toBeLessThanOrEqual(MONARCH_PROFILE.roomRadius);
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
  });

  it('attacks a neutral unit in his throne room', () => {
    const { simulation, state, hits, spawn } = setUp();
    const stray = spawn('light-camp-mob', 'neutral', 5);
    const health = state.entities.get(stray)?.getComponent(Health);

    for (let tick = 0; tick < 10 * config.tickRate && hits.length === 0; tick += 1) {
      simulation.step();
    }
    expect(hits.map(({ targetId }) => targetId)).toContain(stray);
    expect(health?.current).toBeLessThan(health?.max ?? 0);
  });

  it('leaves alone a unit outside his throne room and stays at his throne', () => {
    const { simulation, king, throne, hits, spawn } = setUp();
    const outside = spawn('light-camp-mob', 'neutral', MONARCH_PROFILE.roomRadius + 4);

    for (let tick = 0; tick < 5 * config.tickRate; tick += 1) simulation.step();
    expect(hits.some(({ targetId }) => targetId === outside)).toBe(false);
    expect(gap(king.getComponent(Transform).position, throne)).toBeLessThanOrEqual(
      MONARCH_PROFILE.arrivalRadius + 0.5,
    );
  });

  it('keeps the palace guards outside the palace and a second guard group of 6 light, 2 medium and 2 heavy in his throne room (DEC-454, DEC-460)', () => {
    const { state, throne } = setUp();
    type Post = { mobId: string; home: Vec2; post: Vec2; homeRadius: number };
    const palace: Post[] = [];
    const throneRoom: Post[] = [];
    state.guards.forEach((slot) => {
      if (state.entities.get(slot.homeId)?.kind !== 'stronghold' || slot.team !== 'light') return;
      const post = {
        mobId: slot.mobId,
        home: { x: slot.homeX, y: slot.homeY },
        post: { x: slot.postX, y: slot.postY },
        homeRadius: slot.homeRadius,
      };
      (slot.planId === 'stronghold-throne-room' ? throneRoom : palace).push(post);
    });

    expect(new Set(palace.map(({ mobId }) => mobId))).toEqual(
      new Set(['light-guard', 'heavy-guard']),
    );
    for (const { home, post, homeRadius } of palace) {
      expect(gap(home, throne)).toBeGreaterThan(GUARD_LEASH.throneRoom);
      expect(gap(post, home)).toBeGreaterThanOrEqual(homeRadius);
    }
    const counts: Record<string, number> = {};
    for (const { mobId } of throneRoom) counts[mobId] = (counts[mobId] ?? 0) + 1;
    expect(counts).toEqual({ 'light-guard': 6, 'medium-guard': 2, 'heavy-guard': 2 });
    expect(palace.length + throneRoom.length).toBe(18);
    for (const { home, post } of throneRoom) {
      expect(gap(home, throne)).toBe(0);
      expect(gap(post, throne)).toBeLessThanOrEqual(GUARD_LEASH.throneRoom);
    }
  });

  it('hits back at a Legend in his throne room, falls to its attack by command after his BuffTowers, and the match ends (DEC-73)', () => {
    const simulation = build();
    simulation.step();
    const state = stateOf(simulation);
    const king = kingOf(state, 'dark');
    const throne = { ...king.getComponent(Transform).position };
    let palace: Vec2 | undefined;
    const towers: string[] = [];
    state.entities.forEach((entity) => {
      if (state.entities.teamOf(entity.id) !== 'dark') return;
      if (entity.kind === 'stronghold') palace = { ...entity.getComponent(Transform).position };
      if (entity.kind === 'buff-tower') towers.push(entity.id);
    });
    if (palace === undefined) throw new Error('No dark Stronghold');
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
    // A light Legend 4 m from the throne, toward the palace centre: inside the throne room.
    const reach = gap(throne, palace);
    simulation.enqueueCommand({
      type: 'dev-spawn',
      kind: 'warrior',
      definitionId: 'warrior',
      team: 'light',
      at: {
        x: throne.x + (4 * (palace.x - throne.x)) / reach,
        y: throne.y + (4 * (palace.y - throne.y)) / reach,
      },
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
