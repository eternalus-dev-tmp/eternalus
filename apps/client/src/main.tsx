import {
  createDefaultGameConfig,
  loadDisplayContent,
  loadoutContentOf,
  type Logger,
  makeLogRecord,
  SEVERITY,
} from '@eternalus/core';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';

import { connectBusToStore } from './bridge/connectBusToStore';
import { eventBus } from './bridge/eventBus';
import { store } from './bridge/store';
import { ConsoleSink } from './data/logging/ConsoleSink';
import { DevServerReportWriter } from './data/logging/DevServerReportWriter';
import type { MatchEvidence } from './data/logging/ErrorReport.types';
import { ErrorReporter } from './data/logging/ErrorReporter';
import { LOG_TAIL_RECORDS } from './data/logging/ErrorReporter.constants';
import { logWindowErrors } from './data/logging/logWindowErrors';
import { RingBufferSink } from './data/logging/RingBufferSink';
import { SinkLogger } from './data/logging/SinkLogger';
import { IndexedDbStorageAdapter } from './data/persistence/IndexedDbStorageAdapter';
import { ASSET_LICENCES } from './data/resources/assetLicences';
import { ASSET_MANIFEST } from './data/resources/AssetManifest';
import { describeCredits } from './data/resources/describeCredits';
import { FontLoader } from './data/resources/loaders/FontLoader';
import { SpriteAtlasLoader } from './data/resources/loaders/SpriteAtlasLoader';
import { UiImageLoader } from './data/resources/loaders/UiImageLoader';
import { ResourceController } from './data/resources/ResourceController';
import { createCoreCatalogue } from './game/content/coreCatalogue';
import { PLACEHOLDER_PLAYER_NAME } from './game/content/placeholderSetup';
import { createBrowserDuelMatch } from './game/createBrowserDuelMatch';
import { createBrowserMatch, type BrowserMatchDeps } from './game/createBrowserMatch';
import { legendSpriteWidthsOf } from './game/legendSpriteWidthsOf';
import { createMatchSeed } from './game/createMatchSeed';
import { createPersistence } from './game/createPersistence';
import { readDeveloperFlags } from './game/developerFlags';
import { isAppleUserAgent } from './game/isAppleUserAgent';
import { legendLoadoutOptions } from './game/loadout/legendLoadoutOptions';
import { LoadoutController } from './game/loadout/LoadoutController';
import { DEFAULT_DUEL_SERVER_URL } from './game/engine/net/DuelServer.constants';
import { WebSocketTransport } from './game/engine/net/WebSocketTransport';
import { PerformanceSessionClock } from './game/engine/time/PerformanceSessionClock';
import { GameCanvas } from './game/GameCanvas';
import { INPUT_ACTIONS } from './game/input/keybindings';
import type { MatchViewport } from './game/MatchViewport.types';
import { prepareMatchWorld } from './game/prepareMatchWorld';
import { SettingsController } from './game/settings/SettingsController';
import { SessionController } from './game/SessionController';
import { createRosterRng } from './game/session/createRosterRng';
import { createDefaultSessionStates } from './game/session/defaultSessionStates';
import { LcgRng } from './game/session/LcgRng';
import { App } from './ui/App';
import { STRINGS } from './ui/strings';
import './styles/global.css';

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Missing #root element in index.html');
}

// The composition root: the only place game/ and ui/ meet. Everything here lives as long as the
// page, except what the match factory builds, which lives as long as one match (13 §2, DEC-50).
const gameConfig = createDefaultGameConfig();
const sessionClock = new PerformanceSessionClock();
const consoleSink = new ConsoleSink();
// Error reports (ADR 0025 §3, §6): the page's last records outside a match, then the reporter,
// which sees WARN and worse from the page and every match. The page ring comes before the
// reporter, so a report holds the record that made it.
const pageLog = new RingBufferSink(LOG_TAIL_RECORDS);
const reporter = new ErrorReporter({
  writer: new DevServerReportWriter({
    fetch: (url, init) => window.fetch(url, init),
    schedule: (callback, delayMs) => sessionClock.schedule(callback, delayMs),
  }),
  now: () => Date.now(),
  environment: {
    gameVersion: __GAME_VERSION__,
    commit: __GAME_COMMIT__,
    contentVersion: null,
    userAgent: window.navigator.userAgent,
  },
  pageLogTail: (count) => pageLog.tail(count),
  // `session` is built below; the reporter asks only when a record arrives, and a throw here
  // makes a report without the match.
  matchEvidence: (): MatchEvidence | null => session.matchEvidence(),
  fallback: consoleSink,
});
const pageSinks = [consoleSink, pageLog, reporter];
const logger: Logger = new SinkLogger(
  () => sessionClock.now(),
  [
    { sink: consoleSink, minSeverity: SEVERITY.WARN },
    { sink: pageLog, minSeverity: SEVERITY.TRACE },
    { sink: reporter, minSeverity: SEVERITY.WARN },
  ],
);
logWindowErrors(window, logger);
// The developer flag of 13 §4 (query form, 13 §10), read once: explorer chrome and display
// overrides.
const developer = readDeveloperFlags(window.location.search);

// Before `persistence.open()` below: the bus keeps no events, so the store must listen before
// storage can report a fallback (DEC-447).
connectBusToStore(eventBus, store.dispatch);
// What the Loadout screen offers per Legend, and the rules loadouts are checked and repaired by (08).
const displayContent = loadDisplayContent();
// Saves go to IndexedDB (DEC-354 (5)). If it does not open, storage continues in memory and the
// switch is logged at ERROR (architecture 14 §10).
const persistence = createPersistence({
  adapter: IndexedDbStorageAdapter.inBrowser(),
  logger,
  bus: eventBus,
  knownActions: new Set(INPUT_ACTIONS),
  now: () => Date.now(),
});
// Settings, loadouts and the guest id load once storage is open. With the memory fallback, this
// catch runs only when the fallback also fails to open.
const storageOpen = persistence.open().catch((error: unknown) => {
  logger.log(
    makeLogRecord('ERROR', 'client.persistence', 'storage did not open', {
      attributes: { error: String(error) },
    }),
  );
});
const settings = new SettingsController({
  bus: eventBus,
  persistence,
  logger,
  isApplePlatform: isAppleUserAgent(window.navigator.userAgent),
  themeRoot: document.documentElement,
});
const loadouts = new LoadoutController({
  bus: eventBus,
  persistence,
  logger,
  options: legendLoadoutOptions(displayContent),
  content: loadoutContentOf(displayContent),
});
const resources = new ResourceController({
  manifest: ASSET_MANIFEST,
  loaders: [
    new SpriteAtlasLoader(async (url) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Atlas request failed: ' + String(response.status));
      return createImageBitmap(await response.blob());
    }),
    new UiImageLoader({ createImage: () => new Image() }),
    new FontLoader<FontFace>({
      createFace: (family, source, descriptors) => new FontFace(family, source, descriptors),
      fonts: document.fonts,
    }),
  ],
  pixelRatio: () => window.devicePixelRatio,
  warn: (body, attributes) => {
    logger.log(makeLogRecord('WARN', 'client.resources', body, { attributes }));
  },
});
// Loaded once at boot (a content error stops it here): the session runs on it and the viewport
// names the teams from it.
const catalogue = createCoreCatalogue({
  content: displayContent,
  knownAssetIds: new Set(ASSET_MANIFEST.assets.map((entry) => entry.id)),
  overrides: developer.displayOverrides,
}).load();
// The Duel server's address (ADR 0016): read here only, like every other build-time setting.
const duelServerUrl: unknown = import.meta.env.VITE_DUEL_SERVER_URL;
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const browserMatchDeps: BrowserMatchDeps = {
  resources,
  window,
  document,
  gameConfig,
  // Each class's sprite width (core content, DEC-424): the sprites and the player's camera.
  legendSpriteWidths: legendSpriteWidthsOf(displayContent.legends),
  bus: eventBus,
  settings,
  prefersReducedMotion: () => reducedMotionQuery.matches,
  clock: sessionClock,
  sinks: pageSinks,
};
const session = new SessionController({
  bus: eventBus,
  clock: sessionClock,
  states: createDefaultSessionStates(),
  catalogue: { load: () => catalogue },
  matchConfig: gameConfig.match,
  playerName: PLACEHOLDER_PLAYER_NAME,
  playerLoadout: (specId) => loadouts.loadoutOf(specId),
  seedSource: createMatchSeed,
  createRng: (seed) => new LcgRng(seed),
  createRosterRng,
  themeRoot: document.documentElement,
  prepareWorld: (seed) => prepareMatchWorld(gameConfig, seed),
  // The developer menu is a solo-match tool: only `createMatch` enables it, an online Duel never does.
  createMatch: createBrowserMatch({
    ...browserMatchDeps,
    isDeveloperMenuEnabled: developer.isDeveloper,
  }),
  createDuelMatch: createBrowserDuelMatch(browserMatchDeps),
  createDuelTransport: () =>
    new WebSocketTransport(
      typeof duelServerUrl === 'string' && duelServerUrl !== ''
        ? duelServerUrl
        : DEFAULT_DUEL_SERVER_URL,
    ),
  guestIds: {
    load: () => storageOpen.then(() => persistence.loadGuestId()),
    save: (guestId) => persistence.saveGuestId(guestId),
  },
  logger,
  resources,
  credits: describeCredits(ASSET_MANIFEST.assets, ASSET_LICENCES),
  reporter,
});
session.start();

// Settings and loadouts load in the background: the store has no bindings until the settings
// event arrives, and the Loadout screen no choices until the loadouts event does.
void storageOpen.then(() => Promise.all([settings.start(), loadouts.start()]));

const attachViewport = (viewport: MatchViewport): (() => void) => session.attachViewport(viewport);
createRoot(rootElement).render(
  <StrictMode>
    <Provider store={store}>
      <App
        viewport={
          <GameCanvas
            attach={attachViewport}
            isExplorerShown={developer.isDeveloper}
            labels={STRINGS.viewport}
            teamNames={catalogue.teamNames}
          />
        }
      />
    </Provider>
  </StrictMode>,
);
