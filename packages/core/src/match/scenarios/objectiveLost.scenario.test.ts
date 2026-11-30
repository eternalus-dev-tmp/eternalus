import { describe, expect, it } from 'vitest';
import { loadAbilities } from '../../content/abilities/loadAbilities';

import { Health } from '../../components/Health';
import { WinObjective } from '../../components/WinObjective';
import { createDefaultGameConfig } from '../../config/defaultGameConfig';
import { MATCH_PHASES, TERMINAL_MATCH_PHASES } from '../../config/matchPhases';
import { RUINED_FORT_WALL_DEFINITION } from '../../content/maps/mapObjectDefinitions';
import { loadDefaultContent } from '../../content/loadDefaultContent';
import { loadScoring } from '../../content/match/loadScoring';
import { loadLevelCurves } from '../../content/progression/loadLevelCurves';
import { ULTIMATE_CHARGE } from '../../content/progression/ultimateCharge';
import { XP_SOURCES } from '../../content/progression/xpSources';
import { loadWeapons } from '../../content/weapons/loadWeapons';
import { DefaultInvariantRunner } from '../../diagnostics/DefaultInvariantRunner';
import { TEST_DEBUG_CONFIG } from '../../diagnostics/InvariantRunner.constants';
import { MemoryLogger } from '../../diagnostics/MemoryLogger';
import { createDefaultEntityRegistry } from '../../entities/defaultEntityRegistry';
import { EntityFactory } from '../../entities/EntityFactory';
import { GameState } from '../../state/GameState';
import { StateHasher } from '../../state/StateHasher';
import { DefaultSystemPipeline } from '../../systems/DefaultSystemPipeline';
import { createDefaultMatchDirector } from '../defaultMatchDirector';
import { MatchTimeline } from '../MatchTimeline';

/** A 0 s countdown: step 0 is held, so the first attack lands on step 1. */
const CONFIG = createDefaultGameConfig({ match: { countdownSeconds: 0 } });

/** The match's assist window, as `Simulation` passes it (DEC-346). */
const ASSIST_WINDOW_TICKS = loadScoring(CONFIG.tickRate).assistWindowTicks;
const UNITS = loadDefaultContent(CONFIG.tickRate);
const CURVES = loadLevelCurves();
/** Far past the one hit the objective has left. */
const MAX_TICKS = 30;

/**
 * Builds the real per-tick systems and director (as `Simulation` does), with a light warrior
 * beside a dark training dummy that carries `WinObjective` and one hit point, the warrior told to
 * attack it. The warrior is announced with `entity-spawned`, as a spawn does, so it has a scoring
 * row. `prepare` runs before the first step. Steps until the match ends or `MAX_TICKS`.
 */
const playOut = (prepare: (state: GameState) => void = () => undefined) => {
  const logger = new MemoryLogger();
  const timeline = MatchTimeline.resolve(CONFIG);
  const state = new GameState(CONFIG, 7, null, {}, { schedule: timeline.schedule() });
  const director = createDefaultMatchDirector({
    state,
    timeline,
    debug: TEST_DEBUG_CONFIG,
    logger,
    scoring: loadScoring(CONFIG.tickRate),
  });
  const factory = new EntityFactory(
    createDefaultEntityRegistry(),
    UNITS,
    undefined,
    loadWeapons(CONFIG.tickRate),
  );
  const pipeline = new DefaultSystemPipeline({
    assistWindowTicks: ASSIST_WINDOW_TICKS,
    invariants: new DefaultInvariantRunner({
      debug: TEST_DEBUG_CONFIG,
      logger,
      abilities: loadAbilities(30),
      curves: CURVES,
      phaseOrder: MATCH_PHASES,
      terminalPhases: TERMINAL_MATCH_PHASES,
    }),
    state,
    factory,
    progression: {
      units: UNITS,
      curves: CURVES,
      xpSources: XP_SOURCES,
      ultimateCharge: ULTIMATE_CHARGE,
    },
    director,
    ruinWall: RUINED_FORT_WALL_DEFINITION,
  });
  director.start(state);
  const warrior = factory.create('warrior', 'warrior', { position: { x: 0, y: 0 }, team: 'light' });
  const objective = factory.create('light-mob', 'training-dummy', {
    position: { x: 1, y: 0 },
    team: 'dark',
  });
  objective.addComponent(new WinObjective());
  const health = objective.getComponent(Health);
  health.applyDamage(health.max - 1);
  state.entities.add(warrior);
  state.events.emit('entity-spawned', { entityId: warrior.id, kind: 'warrior', team: 'light' });
  state.entities.add(objective);
  state.entities.setAttackTarget(warrior.id, objective.id);

  const events: string[] = [];
  state.events.on('entity-died', ({ entityId }) => {
    events.push(`${String(state.tick)}: ${entityId} died`);
  });
  state.events.on('match-ended', () => {
    events.push(`${String(state.tick)}: match-ended`);
  });
  prepare(state);
  while (state.match.result === null && state.tick < MAX_TICKS) {
    pipeline.run({ state, logger });
    state.advanceTick();
  }
  return { state, events, logger, hash: new StateHasher().hash(state) };
};

describe('losing the last win objective (scenario)', () => {
  it('ends the match on the tick the objective dies by damage, with a MatchResult', () => {
    const { state, events, logger } = playOut();

    expect(events).toEqual(['1: entity-2 died', '1: match-ended']);
    expect(state.match.phase).toBe('victory');
    expect(state.match.phaseEnteredTick).toBe(1);
    expect(state.match.result).toMatchObject({
      winner: 'light',
      condition: 'objective-lost',
      playerTeam: 'light',
      hadHuman: false,
      durationTicks: 2,
      matchTicks: 2, // no countdown in this config
      seed: 7,
    });
    expect(logger.records).toEqual([]);
  });

  it('counts the winning kill in the result: a light mob is a minion kill worth 1 (DEC-79)', () => {
    const { state } = playOut();

    expect(state.match.result?.legends).toEqual([
      {
        entityId: 'entity-1',
        team: 'light',
        classId: 'warrior',
        controller: 'bot',
        kills: 0,
        deaths: 0,
        assists: 0,
        minionKills: 1,
        neutralKills: 0,
        structureDamage: 0,
        checkpointsWon: 0,
        score: 1,
      },
    ]);
    expect(state.match.result?.teams).toEqual({
      light: { score: 1, structuresDestroyed: 0, capturesHeldTicks: 0, checkpointsReached: 0 },
      dark: { score: 0, structuresDestroyed: 0, capturesHeldTicks: 0, checkpointsReached: 0 },
    });
  });

  it("counts a fallen enemy structure in the result's team totals, not in a row (DEC-212)", () => {
    const { state } = playOut(({ events }) => {
      events.emit('structure-destroyed', {
        entityId: 'entity-99',
        kind: 'spawner-tower',
        definitionId: 'spawner-tower',
        team: 'dark',
        lane: null,
      });
    });

    expect(state.match.result?.legends.map((row) => row.score)).toEqual([1]);
    expect(state.match.result?.teams).toEqual({
      light: { score: 6, structuresDestroyed: 1, capturesHeldTicks: 0, checkpointsReached: 0 },
      dark: { score: 0, structuresDestroyed: 0, capturesHeldTicks: 0, checkpointsReached: 0 },
    });
  });

  it('is deterministic: two runs give deep-equal results and equal hashes', () => {
    const first = playOut();
    const second = playOut();

    expect(second.state.match.result).toEqual(first.state.match.result);
    expect(second.hash).toBe(first.hash);
    expect(first.state.match.result?.finalHash).toEqual(expect.any(Number));
    expect(first.state.match.result?.configHash).toEqual(expect.any(Number));
  });
});
