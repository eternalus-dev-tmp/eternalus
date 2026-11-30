import { type LogAttributes, makeLogRecord } from '@eternalus/core';

import type { MatchEnding } from '../bridge/domain.types';
import { canRepeatSetup, hasResultsCountdown } from '../bridge/matchSetupRules';
import type {
  AssetGroup,
  ClassSelection,
  FilledRosters,
  LoadingProgress,
  MatchSetupDraft,
  SessionPhase,
  SessionReason,
} from '../bridge/events';
import type { MatchEvidence } from '../data/logging/ErrorReport.types';
import type { MatchObserver, PreparedWorld } from './Match.types';
import type { MatchViewport } from './MatchViewport.types';
import { SESSION_TRANSITIONS } from './SessionController.constants';
import type {
  RunningMatch,
  SessionContext,
  SessionControllerDeps,
  SessionState,
} from './SessionController.types';
import { DuelSession } from './duel/DuelSession';
import { finalDuelScore } from './duel/finalDuelScore';
import { rosterSlots } from './session/rosterSlots';
import { buildMatchSetup } from './session/buildMatchSetup';
import { fillRosters } from './session/fillRosters';
import { IllegalSessionTransition } from './session/IllegalSessionTransition';
import { SessionCrashes } from './session/SessionCrashes';

/**
 * Owns the session phase machine (architecture 13 §2): boot → menu → loading → character-select
 * → pre-launch → match-loading → match → results. Each phase is a `SessionState`; UI intents go
 * to the current state; every phase change is checked against `SESSION_TRANSITIONS` and published
 * as `session-phase`. Owns the match's lifetime (DEC-50): `match-loading` prepares the world,
 * `attachViewport` in `match` creates the `Match`, leaving `match` destroys it. An online Duel
 * (`DuelSession`, ADR 0016) joins from `menu` and skips selection: when the server has paired the
 * player, `menu` goes straight to `match-loading`, and the server's `match-ended` leads to
 * `results`; a dropped connection shows "Reconnecting..." (`duel-connection`) while the session
 * takes the seat back on its own (DEC-349). Loads and releases
 * the asset groups each phase needs through the resources facade. Keeps the setup as built (what a
 * rematch republishes) apart from the rosters LOCK IN fills (what the match is built from).
 */
export class SessionController {
  private current: SessionState | null = null;
  private setup: MatchSetupDraft | null = null;
  private selection: ClassSelection | null = null;
  private rosters: FilledRosters | null = null;
  private world: PreparedWorld | null = null;
  private readonly publishedGroups = new Set<AssetGroup>();
  private stopListening = (): void => undefined;
  private readonly context: SessionContext;
  private readonly crashes: SessionCrashes;
  private readonly duel: DuelSession;
  /** The name this player joined the Duel queue with, for the VERSUS screen. */
  private duelName = '';
  /** The opponent's name from `match-found`, sent again with the final score for the results (DEC-347). */
  private duelOpponentName = '';

  /** Loads the content catalogue; nothing runs until `start()`. */
  public constructor(private readonly deps: SessionControllerDeps) {
    this.duel = new DuelSession({
      createTransport: deps.createDuelTransport,
      guestIds: deps.guestIds,
      clock: deps.clock,
      logger: deps.logger,
      handlers: {
        matched: (opponent) => {
          this.duelOpponentName = opponent;
          deps.bus.emit('duel-versus', { own: this.duelName, opponent });
          deps.bus.emit('menu-route', { route: 'duel-versus' });
        },
        started: () => {
          // The HUD reads the seat from the setup, as in a solo match; a Duel has no rosters. The
          // setup goes first: match-loading may prepare the world as soon as it is entered.
          this.publishSetup({
            mode: 'duel',
            seed: this.duel.mapSeed,
            playerTeam: this.duel.team,
            allies: [],
            enemies: [],
          });
          // The setup reset the match slice: tell it again about an opponent who dropped during VERSUS.
          const graceMs = this.duel.opponentDisconnectedGraceMs;
          if (graceMs !== null) deps.bus.emit('duel-opponent-presence', { graceMs });
          this.transition('match-loading', null);
        },
        opponentPresence: (graceMs) => {
          deps.bus.emit('duel-opponent-presence', { graceMs });
        },
        reconnecting: () => {
          deps.bus.emit('duel-connection', { isReconnecting: true });
        },
        reconnected: () => {
          deps.bus.emit('duel-connection', { isReconnecting: false });
        },
        ended: (ending) => {
          deps.bus.emit('duel-connection', { isReconnecting: false });
          this.endDuel(ending);
        },
        lost: () => {
          deps.bus.emit('duel-connection', { isReconnecting: false });
          this.loseDuel();
        },
      },
    });
    this.crashes = new SessionCrashes(deps, {
      phase: () => this.current?.phase ?? null,
      seed: () => this.setup?.seed ?? null,
      matchTick: () => this.current?.matchTick?.() ?? null,
      transition: this.transition.bind(this),
      crashToMenu: this.crashToMenu.bind(this),
    });
    this.context = {
      bus: deps.bus,
      clock: deps.clock,
      catalogue: deps.catalogue.load(),
      credits: deps.credits,
      logger: deps.logger,
      transition: (to, reason) => {
        this.transition(to, reason ?? null);
      },
      newMatchSetup: () => {
        this.newMatchSetup();
      },
      canRepeatMatchSetup: () => this.canRepeatMatchSetup(),
      hasResultsCountdown: () => hasResultsCountdown(this.setup?.mode ?? null),
      repeatMatchSetup: () => {
        if (this.setup === null || !this.canRepeatMatchSetup()) {
          throw new Error('No match setup to repeat');
        }
        this.publishSetup(this.setup);
      },
      clearMatchSetup: () => {
        this.clearMatchSetup();
      },
      selection: () => this.selection,
      rosters: () => this.rosters,
      recordSelection: (selection) => {
        this.selection = selection;
        deps.bus.emit('class-selection', selection);
      },
      joinDuelQueue: (name) => {
        this.duelName = name;
        this.duel.join(name);
      },
      leaveDuelQueue: () => {
        this.duel.leave();
      },
      forfeitDuel: () => {
        this.duel.forfeit();
      },
      lockIn: () => {
        this.lockIn();
      },
      prepareWorld: () => {
        if (this.setup === null) throw new Error('No match setup to prepare a world for');
        this.world = deps.prepareWorld(this.setup.seed);
      },
      createMatch: (viewport, observer) => this.createMatch(viewport, observer),
      dropWorld: () => {
        this.world = null;
      },
      abortMatch: (error) => {
        this.logError('The match could not start.', { error: String(error) });
        this.transition('menu', 'match-failed');
      },
      endCrashedMatch: (crash) => {
        this.crashes.endCrashedMatch(crash);
      },
      loadAssets: (groups, onReady, onFailed) => this.loadAssets(groups, onReady, onFailed),
      releaseAssets: (group) => {
        this.releaseAssets(group);
      },
    };
  }

  /** The current phase; `null` before `start()` and after `destroy()`. */
  public get phase(): SessionPhase | null {
    return this.current?.phase ?? null;
  }

  /**
   * Marks the colour set (DEC-55) and the UI enhancements (ui-enhancements-plan §2 rule 1) on the
   * theme root, subscribes to `ui-intent` and enters `boot`.
   */
  public start(): void {
    if (this.current !== null) throw new Error('SessionController is already started');
    this.deps.themeRoot.dataset.contrast = this.context.catalogue.contrastMode;
    this.deps.themeRoot.dataset.uiEnhancements = this.context.catalogue.uiEnhancements.join(' ');
    this.stopListening = this.deps.bus.on('ui-intent', (intent) => {
      this.crashes.handleIntent(intent);
      this.current?.handleIntent?.(intent, this.context);
    });
    this.enter('boot', null);
  }

  /**
   * Exits the current state (cancelling its timers and loads, destroying a running match),
   * unsubscribes and clears the colour set and the UI enhancements; safe to call twice.
   */
  public destroy(): void {
    this.current?.exit?.(this.context);
    this.current = null;
    this.stopListening();
    delete this.deps.themeRoot.dataset.contrast;
    delete this.deps.themeRoot.dataset.uiEnhancements;
  }

  /** The running match's evidence for an error report, or `null` outside a match (ADR 0025 §3). */
  public matchEvidence(): MatchEvidence | null {
    return this.current?.matchEvidence?.() ?? null;
  }

  /**
   * `GameCanvas` calls this when its canvas mounts (architecture 13 §1); call the returned
   * function when it unmounts. Outside `match` it does nothing and returns a no-op.
   */
  public attachViewport(viewport: MatchViewport): () => void {
    const state = this.current;
    if (state?.attachViewport === undefined) return () => undefined;
    return state.attachViewport(viewport, this.context);
  }

  /**
   * The screen-crash exit (DEC-149; DEC-141 for `pre-launch`): leaves any phase but `menu` for
   * `menu` with `reason`, outside `SESSION_TRANSITIONS`, so no intent can use it. `match` crashes
   * through `crashMatch`, not this method. Runs the phase's exit hook as every move does. Only
   * the screen-crash path calls it, through `SessionCrashes`.
   */
  private crashToMenu(reason: SessionReason): void {
    const from = this.current;
    if (from === null) throw new Error("Session is not running; cannot enter 'menu'");
    if (from.phase === 'menu') throw new IllegalSessionTransition('menu', 'menu');
    from.exit?.(this.context);
    this.enter('menu', reason);
  }

  private transition(to: SessionPhase, reason: SessionReason | null): void {
    const from = this.current;
    if (from === null) throw new Error(`Session is not running; cannot enter '${to}'`);
    if (!SESSION_TRANSITIONS[from.phase].includes(to)) {
      throw new IllegalSessionTransition(from.phase, to);
    }
    from.exit?.(this.context);
    this.enter(to, reason);
  }

  private enter(phase: SessionPhase, reason: SessionReason | null): void {
    const state = this.deps.states[phase];
    this.current = state;
    this.deps.bus.emit('session-phase', { phase, reason });
    state.enter?.(this.context);
  }

  private newMatchSetup(): void {
    const seed = this.deps.seedSource();
    this.publishSetup(
      buildMatchSetup({
        seed,
        rng: this.deps.createRng(seed),
        legendClasses: this.context.catalogue.legendClasses,
        botRoster: this.context.catalogue.botRoster,
        legendsPerTeam: this.deps.matchConfig.legendsPerTeam,
        playerName: this.deps.playerName,
      }),
    );
  }

  /**
   * Every published setup starts clean: no pick, no filled rosters, no world (as
   * `connectBusToStore` resets the store).
   */
  private publishSetup(setup: MatchSetupDraft): void {
    this.setup = setup;
    this.selection = null;
    this.rosters = null;
    this.world = null;
    this.deps.themeRoot.dataset.team = setup.playerTeam;
    this.deps.bus.emit('match-setup', setup);
  }

  private clearMatchSetup(): void {
    this.duel.close();
    this.setup = null;
    this.selection = null;
    this.rosters = null;
    this.world = null;
    delete this.deps.themeRoot.dataset.team;
    this.deps.bus.emit('match-setup', null);
  }

  private lockIn(): void {
    const { setup, selection } = this;
    if (setup === null || selection === null) throw new Error('LOCK IN needs a setup and a pick');
    const { legendClasses, botRoster } = this.context.catalogue;
    this.rosters = fillRosters({
      draft: setup,
      selection,
      legendClasses,
      enemyRover: botRoster.enemyRover,
      rng: this.deps.createRosterRng(setup.seed),
    });
    this.deps.bus.emit('selection-locked', this.rosters);
  }

  private createMatch(viewport: MatchViewport, observer: MatchObserver): RunningMatch {
    const { setup, selection, rosters, world } = this;
    // A Duel that dropped during match-loading builds its match while it reconnects (DEC-349).
    if (this.duel.status === 'started' || this.duel.status === 'reconnecting') {
      if (world === null) throw new Error('A Duel needs a prepared world');
      return this.deps.createDuelMatch(
        {
          world,
          captureKinds: this.context.catalogue.hud.objectiveKinds.map(({ kind }) => kind),
          link: this.duel,
          observer,
        },
        viewport,
      );
    }
    if (setup === null || selection === null || rosters === null || world === null) {
      throw new Error('A match needs a setup, a locked-in selection and a prepared world');
    }
    return this.deps.createMatch(
      {
        setup: { ...setup, ...rosters },
        world,
        captureKinds: this.context.catalogue.hud.objectiveKinds.map(({ kind }) => kind),
        roster: rosterSlots(
          rosters,
          this.context.catalogue.botRoster.difficulties,
          this.deps.playerLoadout(selection.specId),
        ),
        observer,
      },
      viewport,
    );
  }

  /** `SessionContext.canRepeatMatchSetup`: the one rematch rule, `canRepeatSetup`. */
  private canRepeatMatchSetup(): boolean {
    return canRepeatSetup(this.setup?.mode ?? null);
  }

  /**
   * The server ended the Duel: from the loading or the match phase it publishes the result and
   * shows the results screen; from the queue (the opponent left before the first snapshot) it
   * shows the home screen. Not a lost connection, so nothing is logged as an error. The results
   * name both players with the final kill score (SCRUM-449): the names again (the Duel's setup
   * cleared them) and the score from the server's last snapshot, not the HUD's throttled one.
   */
  private endDuel(ending: MatchEnding): void {
    if (this.current?.phase === 'menu') {
      this.deps.bus.emit('menu-route', { route: 'home' });
      return;
    }
    const { bus } = this.deps;
    bus.emit('duel-versus', { own: this.duelName, opponent: this.duelOpponentName });
    const score = finalDuelScore(this.duel.latestSnapshot(), this.duel.team);
    if (score !== null) bus.emit('duel-state', score);
    bus.emit('duel-ended', ending);
    this.transition('results', null);
  }

  /**
   * The Duel's connection ended before the Duel did: from the loading or the match phase the
   * session returns to the menu with a banner; from the queue, to the home screen (the menu phase
   * cannot re-enter itself).
   */
  private loseDuel(): void {
    this.logError('The Duel connection was lost.', {});
    if (this.current?.phase === 'menu') {
      this.deps.bus.emit('menu-route', { route: 'home' });
    } else {
      this.transition('menu', 'duel-unavailable');
    }
  }

  /** `SessionContext.loadAssets`: the groups one after another, each published when it is ready. */
  private loadAssets(
    groups: readonly AssetGroup[],
    onReady: () => void,
    onFailed: (error: unknown) => void,
  ): () => void {
    const { resources } = this.deps;
    let isCancelled = false;
    const step = (index: number): void => {
      const group = groups[index];
      if (group === undefined) {
        onReady();
        return;
      }
      if (resources.isLoaded(group)) {
        this.publishLoaded(group);
        step(index + 1);
        return;
      }
      this.publishProgress(group, 'loading');
      void resources
        .load(group, () => {
          if (!isCancelled) this.publishProgress(group, 'loading');
        })
        .then(
          () => {
            if (isCancelled) return;
            this.publishLoaded(group);
            step(index + 1);
          },
          (error: unknown) => {
            if (isCancelled) return;
            this.logError('An asset group could not load.', { group, error: String(error) });
            this.publishProgress(group, 'failed');
            onFailed(error);
          },
        );
    };
    step(0);
    return () => {
      isCancelled = true;
    };
  }

  private releaseAssets(group: AssetGroup): void {
    this.deps.resources.release(group);
    if (this.publishedGroups.delete(group)) {
      this.deps.bus.emit('asset-urls', { group, urls: {}, boxes: {} });
    }
  }

  /** `ready`, then the group's URLs and draw boxes, so the next screen's first render has them. */
  private publishLoaded(group: AssetGroup): void {
    this.publishProgress(group, 'ready');
    this.publishedGroups.add(group);
    const { resources } = this.deps;
    this.deps.bus.emit('asset-urls', {
      group,
      urls: resources.urls(group),
      boxes: resources.boxes(group),
    });
  }

  private publishProgress(group: AssetGroup, status: LoadingProgress['status']): void {
    const { loaded, total, loadedBytes, totalBytes } = this.deps.resources.progress(group);
    this.deps.bus.emit('loading-progress', {
      group,
      loaded,
      total,
      bytesLoaded: loadedBytes,
      bytesTotal: totalBytes,
      status,
    });
  }

  private logError(body: string, attributes: LogAttributes): void {
    this.deps.logger.log(makeLogRecord('ERROR', 'client.session', body, { attributes }));
  }
}
