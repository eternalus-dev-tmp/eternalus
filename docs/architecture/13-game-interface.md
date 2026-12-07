---
title: Game interface
description: The presentation layer of the client - React screens and HUD, the SessionController flow, the developer menu, the bridge between the simulation and the Redux store, the keybinding architecture with press-to-bind and dynamic key glyphs, styling and accessibility rules, and the tests that prove them; read this before adding a screen, a HUD element, an InputAction or a bridge event.
audience: [humans, agents]
status: draft
owner: sholtzman
last-reviewed: 2026-11-30
tags: [architecture, ui, react, redux, hud, bridge, input, keybindings, developer-menu]
paths:
  [
    'apps/client/src/ui/**',
    'apps/client/src/bridge/**',
    'apps/client/src/game/input/**',
    'apps/client/src/game/settings/**',
  ]
related:
  [
    'docs/architecture/08-game-engine.md',
    'docs/architecture/09-hardware-abstraction.md',
    'docs/architecture/12-game-story-and-match-director.md',
    'docs/architecture/14-persistence-and-resources.md',
    'docs/architecture/15-diagnostics-and-runtime-testing.md',
    'docs/reference/game-design/09-controls.md',
    'docs/plan/phase-5-meta-ui-and-persistence.md',
  ]
---

# Game interface

**Purpose.** Read this when you touch what the player sees or presses outside the canvas: a React
screen or HUD element, the `SessionController` flow, the developer menu, a bridge event or Redux
slice, an `InputAction` or its binding. It fixes how the UI learns about the game (throttled
snapshots through one bus and one store, rule 10), how the UI talks back (intents that become
`Command`s, rule 9) and how controls stay data (requirements doc: "no hard-coded controls;
configurable via settings", and prompts that "change dynamically to reflect whatever keybindings
they chose"). React + Redux Toolkit + Vite are decided (D2, ADR 0004; confirmed with the
instructor, DEC-02). Code blocks below are **sketches**; §10 says what is built.

## 1. Where it sits

- `ui/` (L4) imports only `bridge/`, `ui/` and `styles/` (rule 5): it never sees `Simulation`,
  a device, a canvas or `PersistenceController`; it reads selectors and emits intents.
- `bridge/` (L3) is the one store and the one event bus, the two allowed singletons (rule D in
  [01](01-layered-oop-model.md) §4). It imports core as `import type` only and never `game/`,
  `ui/` or `data/`, so client-side display types it needs are defined in `bridge/` (§5).
- `game/input/` (L3) turns device snapshots into `InputIntent`s (§6); `game/SessionController.ts`,
  `game/MatchBridge.ts` ([12](12-game-story-and-match-director.md) §8) and
  `game/settings/SettingsController.ts` (§6.3) are the only producers of bridge events. `main.tsx` is the only place `game/` and `ui/` meet: it builds the
  controllers and mounts `<Provider store={store}><App viewport={<GameCanvas … />} /></Provider>`;
  `GameCanvas.tsx` (L3) owns the canvas elements and hands them to `SessionController`, `App`
  (`ui/App.tsx`) maps the session phase to a screen and passes the viewport into `MatchScreen`.

```text
ui/App.tsx            session phase → screen (the screens registry, 02 §9)
ui/screens/           *Screen.tsx (+ .module.css, .test.tsx, useXxx hooks)
ui/hud/               HealthBar, AetherBar, AbilityBar, MinimapPanel, MatchClock, Scoreboard, Announcer, DeveloperMenu, PerfOverlay
ui/components/        KeyGlyph, Prompt, Button, Dialog, ProgressBar, ErrorBoundary
ui/strings.ts         UI labels and prompt templates (Recommendation; game names stay in content)
bridge/               store.ts, eventBus.ts, events.ts, Binding.types.ts, chordKey.ts, slices/*, selectors/*, hooks.ts
game/input/           keybindings.ts, InputMapper.ts, BindingResolver.ts
```

## 2. `SessionController`

The session is a State pattern over `SessionPhase`; menu sub-screens are a `menuRoute` in the
store, not session states (plan Phase 5, sprint 5.2). `results` is a session phase, not a
`MatchPhase` ([12](12-game-story-and-match-director.md) §2).

```ts
// Sketch: apps/client/src/bridge/events.ts (types shared with ui/) and game/SessionController.ts
export type SessionPhase =
  | 'boot'
  | 'menu'
  | 'loading' // start-match loading: themed background, assets for the selection screens
  | 'character-select' // 60 s countdown; cancel to 'menu' if nothing selected (owner flow, 2026-10-03)
  | 'pre-launch' // 10 s reveal of the allied team (enemy team top right)
  | 'match-loading' // waits for the `match` group and every Legend's sprite sheet group; both rosters shown
  | 'match'
  | 'results';
export type MenuRoute = 'main' | 'loadouts' | 'profile' | 'settings' | 'about';
export interface SessionState {
  readonly phase: SessionPhase;
  enter(ctx: SessionContext): Promise<void>;
  exit(ctx: SessionContext): Promise<void>;
}

export class SessionController {
  public constructor(deps: {
    bus: TypedEventBus<BridgeEventMap>;
    persistence: PersistenceController;
    resources: ResourceController;
    prepareWorld: (seed: number) => PreparedWorld; // pure: the map from the seed, run in 'match-loading' (DEC-50)
    createMatch: (request: MatchRequest, viewport: MatchViewport) => RunningMatch; // the match factory main.tsx binds; the request carries one match observer (`crashed`, `ended`, DEC-213); Match stays the composition root of a match (DEC-50)
    states: Readonly<Record<SessionPhase, SessionState>>; // defaultSessionStates.ts, the only file naming them
    createRng: (seed: number) => Rng; // the match's random stream from its seed
    createRosterRng: (seed: number) => Pick<SeededRandom, 'nextInt'>; // LOCK IN's stream for the bots' Legends (DEC-61)
    logger: Logger;
    reporter: Pick<ErrorReporter, 'reportCrash' | 'addNote'>; // where a crash is reported and its note saved (ADR 0025 §3)
  }) {}
  public start(): Promise<void>; // enters 'boot'
  public attachViewport(viewport: MatchViewport): () => void; // from MatchScreen's GameCanvas.tsx; in 'match' it creates the Match and returns its detach (DEC-50)
  private transition(to: SessionPhase): Promise<void>; // checks TRANSITIONS, exit → enter, emits 'session-phase'
}
```

| From               | To                           | Trigger                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Work done in `enter`/`exit`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------ | ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `boot`             | `menu`                       | manifest loaded (`boot` group), `persistence.open()` resolved (`ready` or `degraded`)                                                                                                                                                                                                                                                                                                                                                                                   | creates the default profile on first boot (settings and bindings load beside the phase machine, in `SettingsController`, §6.3); projects the display content (`loadDisplayContent()`, [02](02-code-structure.md) §6) into `contentSlice`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `menu`             | `loading` / `match-loading`  | `ui-intent { kind: 'start-match' }` / the first snapshot of an online Duel (`start-duel` joins the queue from the menu; a Duel has no selection, ADR 0016)                                                                                                                                                                                                                                                                                                              | builds `MatchSetup` (seed, `GameConfig` from the preset plus developer overrides, random `playerTeam`, the saved or auto-built `Loadout`) and the allied and enemy rosters from content: each team's Rover and its lane bots by class (the bot roster), their Legends filled at LOCK IN (DEC-61, DEC-102); an online Duel's first snapshot publishes the Duel's own setup first (`mode: 'duel'`, the seat as `playerTeam`, the server's map seed, no rosters)                                                                                                                                                                                                                                                                      |
| `loading`          | `character-select` / `menu`  | selection-screen asset group loaded / cancelled or failed                                                                                                                                                                                                                                                                                                                                                                                                               | loads the selection asset groups (themed background set for the player's team): the `selection` group, the group of the class step's layout and, with the Figma-raster effects, the plate groups ([14](14-persistence-and-resources.md) §11; DEC-52, DEC-54) and shows `LoadingScreen`; the `MatchSetup` draft (seed, config, `playerTeam`) already exists from `menu`                                                                                                                                                                                                                                                                                                                                                             |
| `character-select` | `pre-launch` / `menu`        | the 60 s `SessionClock` countdown ended after LOCK IN: it always runs the full 60 s, and LOCK IN locks the pick, fills the bots and shows the locked view without ending it (DEC-60, DEC-61) / it ended before LOCK IN, with or without a class: no match starts, and the home screen shows the select-timeout popup (`reason: 'select-timeout'`, DEC-102)                                                                                                              | records the class pick and then the Legend pick, in two steps of one screen (DEC-49; `Recommendation:`, INBOX HC-F1); Back clears the class (`clear-class-selection`); `SessionController` holds the selection and `canConfirmSelection` (`bridge/selectionRules.ts`) decides LOCK IN; starts the countdown through the injected `SessionClock`; LOCK IN locks the pick, gives each bot a Legend of its class from the seed's roster stream and the enemy Rover a copy of the pick (`fillRosters`; DEC-61, DEC-102; the Legend copy is `Recommendation:`), publishes the rosters (`selection-locked`) and shows the locked view (DEC-60); the rosters' classes and `playerTeam` come from the setup built in `menu` (DEC-34, SD-2) |
| `pre-launch`       | `match-loading`              | 10 s `SessionClock` reveal elapsed                                                                                                                                                                                                                                                                                                                                                                                                                                      | shows the allied team on pedestals and the enemy roster top right; no cancel                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `match-loading`    | `match` / `results` / `menu` | `match` asset group and every Legend's sprite sheet group loaded and the match world prepared / the server ended an online Duel during the load (its `match-ended` message; the session publishes `duel-ended`) / either failed, or the Duel's connection was not back within the reconnect window (DEC-349)                                                                                                                                                            | prepares the match world (`prepareWorld`: the map from `setup.seed`) once the `match` group and every Legend's sprite sheet group (`matchAssetGroups`, DEC-378 (2); a sheet file that fails only warns, and that sheet's Legends are discs) have loaded; on failure logs and returns to `menu` with a banner. The `Match` is created in `match` (DEC-50)                                                                                                                                                                                                                                                                                                                                                                           |
| `match`            | `results` / `menu`           | the running match's end (the match observer's `ended`, called after the tick whose step emitted `match-ended`), the server ending an online Duel (its `match-ended` message; the session publishes `duel-ended`), `forfeit` / `leave-match`, a Duel connection not back within the reconnect window (`duel-unavailable`; a drop first shows "Reconnecting..." while `DuelSession` retries on its own, DEC-349), a crash (a tick, a frame or the screen throws; DEC-106) | when the match screen's viewport attaches, `createMatch(request, viewport)` builds and starts the match, and its detach destroys it (DEC-50); releases the selection asset groups (`Recommendation:`, the owner's Keep of 2026-10-28, INBOX HC-F9); pauses the match while an overlay is open (single player); after the match's end the world runs on for `RESULTS_DELAY_MS` (DEC-92) (an open overlay does not stop it, DEC-134 (2)), timed on the `SessionClock` so the match is never destroyed inside its own loop frame; `persistence.saveMatchResult(…)` in one unit of work ([14](14-persistence-and-resources.md) §6); `match.destroy()` on exit: 0 listeners, 0 frames                                                   |
| `results`          | `menu` / `loading`           | the `SessionClock` countdown (`RESULTS_COUNTDOWN_MS`, DEC-78; a Duel's `results` has none, DEC-347) ends, `continue` skips it, or `navigate` / `start-match` (rematch with the same setup; `canRepeatSetup` (`bridge/matchSetupRules.ts`) allows it after a local match only, `Recommendation:`)                                                                                                                                                                        | on entry releases the `match` asset group and every Legend's sprite sheet group (the match is already destroyed), loads the `selection` group (the screen reuses the selection art; if it fails to load, the screen shows without it) and starts the countdown; on exit stops both and releases `selection`                                                                                                                                                                                                                                                                                                                                                                                                                        |

**The screen-crash exit is not a table edge (DEC-149; DEC-141).** A screen that throws
(`report-screen-crash`) leaves every phase except `menu` and `match` through one method,
`SessionController.crashToMenu(reason)`, which runs the phase's exit hook and enters `menu` with
`reason: 'screen-crashed'`, the crash popup open over it. In `match`, `handleScreenCrash` calls
`crashMatch`, which leaves by the table's `match` → `menu` edge with `reason: 'match-crashed'`
(§10). `crashToMenu` sits outside the table and is private to the session, so no intent can
use it, and `pre-launch` has no `menu` edge: the reveal has no cancel (DEC-141), and only a
crash ends it early. A crash in `menu` itself shows `screen-crashed` again and goes back to
`home`; the table has no `menu` → `menu` move.

The three selection phases come from the owner's screen flow of 2026-10-03 ([reference 14](../reference/game-design/14-interface-and-screen-flow.md)); their countdowns, and the win/lose screen's (DEC-78), are session time through the `SessionClock` port, never simulation ticks. Any other pair throws (`IllegalSessionTransition`): a wrong transition is a bug, not a state. The
table is the test (`SessionController.transitions.test.ts` walks every pair with fake states, a
`MemoryStorageAdapter` and a fake asset loader).

**Owner decision DEC-50 (2026-10-17).** `SessionController` owns the `Match` lifetime: the match
world is prepared in `match-loading`, the `Match` is created when the match screen attaches its
viewport (`attachViewport`) and is destroyed on leaving `match`, so no map, simulation or game
loop exists during character select
([decisions log](../reference/game-design/13-owner-decisions-log.md)).

## 3. Screens and HUD

Screens are function components that read memoised selectors through the typed hooks and emit
`ui-intent`s; they hold no game data of their own (rule 10). Every gameplay name and number they
show comes from content through the store (`contentSlice`, `matchSlice`), never from a literal.

| Screen                                                                                                                                                                                                                      | Reads (selectors)                                                                                                                                                                                                                                                                                           | Emits (`ui-intent`)                                                                              | Status                                                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `BootScreen` (also the loading screen for `loading`)                                                                                                                                                                        | `selectLoadingProgress`, `selectPersistenceStatus`                                                                                                                                                                                                                                                          | `retry-boot`                                                                                     | **MVP** (requirements: "simple loading screen")                                   |
| `MainMenuScreen`                                                                                                                                                                                                            | `selectProfileSummary`, `selectMenuRoute`, `selectFactionBlurb`                                                                                                                                                                                                                                             | `start-match`, `navigate`                                                                        | **MVP**; attract mode **MVP-if-time**                                             |
| `LoadoutScreen`                                                                                                                                                                                                             | `selectLoadoutsByClass`, `selectContentIndex`, `selectLoadoutProblems`                                                                                                                                                                                                                                      | `edit-loadout` (validated in L3 by `validateLoadout`), `save-loadout`, `auto-build-loadout`      | **MVP**                                                                           |
| `ProfileScreen` (themed name pending; Chronicle proposed)                                                                                                                                                                   | `selectMatchHistory` (newest first), `selectAchievements`, `selectProfileStats`                                                                                                                                                                                                                             | `export-profile`, `import-profile`                                                               | **MVP**; achievements panel **MVP-if-time** behind the `AchievementHook` registry |
| `SettingsScreen`                                                                                                                                                                                                            | `selectBindings`, `selectBindingConflicts`, `selectAudioSettings`, `selectStorageStatus`                                                                                                                                                                                                                    | `set-bindings`, `apply-binding-preset`, `save-settings`, `request-persistence`                   | **MVP** (§6)                                                                      |
| `AboutScreen`                                                                                                                                                                                                               | `selectCredits` (generated from the manifest's `licence` and `source` fields)                                                                                                                                                                                                                               | none                                                                                             | **MVP**                                                                           |
| `CharacterSelectScreen` (the class step, then the Legend step, DEC-49, then the locked view after LOCK IN, DEC-60; the class step's layout by data, DEC-52; View Details over the class and Legend steps, DEC-103, DEC-109) | `contentSlice` (classes, Legends, layout), `matchSetupSlice` (team, allies, selection, lock, countdown), `selectAllyTiles`, `assetsSlice` (art URLs)                                                                                                                                                        | `select-class`, `clear-class-selection`, `confirm-selection`                                     | **MVP** (DEC-49)                                                                  |
| `MatchScreen`                                                                                                                                                                                                               | the open overlay; `selectIsDuel` (the unload guard); the bindings, the aimed slot (`selectAimingSlot`) and `selectIsDuel` again at each key press (`usePauseMenuKey`); renders the `viewport` prop (the only screen that does, so no `Match` exists outside `match`, DEC-50), the HUD and the pause overlay | `open-overlay`, `close-overlay`, `cancel-aim`; `leave-match` (from the pause overlay), `forfeit` | **MVP**                                                                           |
| `ResultsScreen`                                                                                                                                                                                                             | `selectResultsView` (verdict, status line, rematch, countdown, and Duel score; a Duel the other player left is a victory; a Duel: no countdown, DEC-347), `selectMatchDurationText` (DEC-129), `selectCountdownSeconds('results')` (`matchSetupSlice`)                                                      | `continue` (DEC-78), `navigate`, `start-match` (rematch, after a local match)                    | **MVP**                                                                           |

| HUD element                                           | Source in the store                                                                                                                                                                                    | Behaviour                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Status                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `HealthBar`, `AetherBar`                              | `matchSlice.player` (from `hud-state`)                                                                                                                                                                 | base bar plus one patterned segment per shield bar (never colour alone); `aether / maxAether`; level and XP in `LevelBadge`                                                                                                                                                                                                                                                                                                                                                                                     | **MVP**                                     |
| `AbilityBar`                                          | `selectAbilitySlots` ([05](05-abilities-weapons-and-loadouts.md) §15)                                                                                                                                  | one slot per `AbilitySlotSnapshot`: icon, cooldown sweep (the owner's vertical fill, register CD-28), ultimate charge, `blockedBy` hint, `<KeyGlyph action={slot.slot} />`; the gadget slots use the same slot ([05](05-abilities-weapons-and-loadouts.md) §11)                                                                                                                                                                                                                                                 | **MVP**                                     |
| `GrantedPrompt`                                       | `hudSlice.player.grantedAbilityId`, the catalogue's `abilities`                                                                                                                                        | the key bound to `granted` (`<KeyGlyph action="granted" />`) and the ability's display name, above `AbilityBar`, while a status grants an ability (Fury's dash); nothing otherwise                                                                                                                                                                                                                                                                                                                              | **MVP**                                     |
| `LevelBadge`                                          | `matchSlice.player` (`level`, `xp`, `xpToNext`), the HUD kit (`selectHudKit`)                                                                                                                          | the class emblem by asset id (an empty shield where the class has none), an XP ring (`xp / xpToNext`) and the level number, alike on every class (DEC-62)                                                                                                                                                                                                                                                                                                                                                       | **MVP**                                     |
| `WeaponPanel`                                         | the HUD kit                                                                                                                                                                                            | the weapon art by asset id, or an empty container (DEC-57, DEC-62), and a weapon-level bar: weapons level up during each match, probably post-MVP (DEC-62; OQ-63)                                                                                                                                                                                                                                                                                                                                               | **MVP**; level bar likely post-MVP (DEC-62) |
| `UltimateChargeBar`, `ChargePips`                     | `matchSlice.player` (the ultimate slot)                                                                                                                                                                | the ultimate, an additional ability on its own key (DEC-62): its charge bar and pips, "no data" until OQ-64 rules them                                                                                                                                                                                                                                                                                                                                                                                          | **MVP**; OQ-64                              |
| `StructureStrip`, `ObjectiveTracker`, `CrystalStatus` | `matchSlice` structures and capture points (`structure-state`, `capture-state`); `ObjectiveTracker` draws nothing in a Duel (`selectIsDuel`, SCRUM-446); `CrystalStatus` draws in a Duel too (DEC-348) | one tile per structure kind and capture point of each team, generated from the map, so a `numLanes` change needs no code (NFR-008); owner shown by an allegiance flag as well as colour (§7); a tile without data shows "no data"                                                                                                                                                                                                                                                                               | **MVP**                                     |
| `MinimapPanel`                                        | `settingsSlice.hud.minimapVisible`                                                                                                                                                                     | the frame around the `'minimap'` renderer layer that `GameCanvas.tsx` positions under it ([08](08-game-engine.md) §4); a click emits `minimap-click { u, v }` (normalised), which `Match` projects with `MinimapProjection`                                                                                                                                                                                                                                                                                     | **MVP**                                     |
| `MatchClock`, `Scoreboard`                            | `matchSlice.clock` (5 Hz), `matchSlice.scoreboard` (1 Hz)                                                                                                                                              | `mm:ss` match time, counted from the countdown's end (DEC-278), and the phase label; team scores, structures alive, per-Legend rows                                                                                                                                                                                                                                                                                                                                                                             | **MVP**                                     |
| `OpponentPresenceBanner`                              | `matchSlice` (`opponentGraceMs`, from `duel-opponent-presence`)                                                                                                                                        | a Duel only: a non-blocking notice that the opponent lost connection (`role="status"`), with a `role="timer"` count of the seconds left of the server's reconnect window (DEC-297 (1)); hidden when they return                                                                                                                                                                                                                                                                                                 |
| `DuelLeaveDialog`                                     | `sessionSlice.overlay` (`leave-duel`)                                                                                                                                                                  | a Duel only: "Leave the Duel?" with Stay (focused) and Leave; Leave emits `forfeit`; the match does not pause (the server runs it); keyboard-operable (`useModalKeyFilter`)                                                                                                                                                                                                                                                                                                                                     |
| `MatchCountdown`                                      | `matchSlice.clock` (its `countdown`, from `match-clock`)                                                                                                                                               | the pre-match countdown over the whole screen: a tinted veil with the seconds left in the middle, drawn by the shared `ui/components/Countdown` at the overlay's size, with UE-01's urgency (DEC-282 (3)); its numeral is the select numeral enlarged by `scale` in HUD units, so the glow scales with it (DEC-299 (2), DEC-312; not without typed arithmetic, DEC-312 (2)); START for a Duel's first second after it; nothing once the match runs; no pointer events, so the player may turn (DEC-278, DEC-88) | **MVP**                                     |
| `Announcer`                                           | `matchSlice.announcements` (from `announce`, [12](12-game-story-and-match-director.md) §8)                                                                                                             | a queue with per-item TTL and `priority`; also the surface for live achievements and, post-MVP, tutorial dialogue                                                                                                                                                                                                                                                                                                                                                                                               | **MVP**                                     |
| `DeveloperMenu`                                       | `diagnosticsSlice`, `matchSlice`, `settingsSlice.developer`                                                                                                                                            | §4                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | **MVP**                                     |
| `PerfOverlay`                                         | `diagnosticsSlice.perf`, `diagnosticsSlice.violations`, `diagnosticsSlice.logTail`                                                                                                                     | tick and frame histograms, last long animation frame, memory sample, log tail, violations with "copy repro" ([15](15-diagnostics-and-runtime-testing.md) §5)                                                                                                                                                                                                                                                                                                                                                    | **MVP**                                     |

Announcer lines, verdict lines and faction blurbs are content in core
(`content/narrative/`); the HUD renders `displayName`s from the snapshot and the
content index. One `ErrorBoundary`, the one class component (DEC-115), wraps the current screen
in `App`, keyed by the session phase and the menu route so that it resets when the screen
changes; the HUD renders inside `MatchScreen`, so it is covered. A throw from a tick or a frame
never reaches it: the game loop catches that one (`LoopTarget.crashed`, [08](08-game-engine.md)
§2). A crash ends the match, if one runs, and returns to the menu with the crash popup, which asks
for a note and saves the error report (`match-crashed`, or `screen-crashed` outside a match);
never a blank page (DEC-106, DEC-124; ADR 0025 §5).

## 4. The developer menu

`DeveloperMenu` (`ui/hud/`; Architect's Table is the proposed name) is enabled by the persisted
`settings.developer.menuEnabled` flag or the `?dev=1` query flag, opened with the rebindable
`toggle-developer-menu` action, and off in release builds unless the flag is set. The rule from
[mechanics-ideas §9](../reference/suggestions/mechanics-ideas.md#9-developer-menu-the-feature-list-all-replayable-commands):
anything that changes simulation state is a `Command` (`ui-intent { kind: 'dev-command' }` →
`Match` → `Simulation.enqueueCommand`), validated by `applyCommand` and therefore in the replay;
anything that only changes how the client shows or paces the simulation is a client toggle
(`ui-intent { kind: 'dev-toggle' }`) and deliberately not in the log.

| Control                                          | Message                                                                                                                                               | Cap or rule                                                                                        | Status                        |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------- |
| Add / remove a Legend                            | `dev-spawn-legend { team, definitionId }` (a Rover bot at the team's Stronghold), `dev-remove-legend { entityId }` (DEC-293)                          | `maxLegendsPerTeam` (10, `TUNE`) → `command-rejected` shown inline; the human only in sim mode     | **MVP**                       |
| Spawn mobs from an origin                        | `dev-spawn-mobs { team, definitionId, count, origin }` (structure id, `{ lane, t }` or cursor), spawned as one horde ([18](18-minion-system.md) §3.5) | `maxUnitsPerTeam` (144, `TUNE`): clipped, `spawn-suppressed` counted in `TeamState`, never a crash | **MVP**                       |
| Sim mode: remove or add the human                | `dev-set-controller { entityId, controllerId }` (DISC-56)                                                                                             | at most one `player` controller (`SinglePlayerBrainInvariant`)                                     | **MVP**                       |
| Invariant level; timeline jump                   | `dev-set-assert-level { level, heavyEvery? }`; `dev-set-phase { phase }` (forward only)                                                               | —                                                                                                  | **MVP**; jump **MVP-if-time** |
| Pre-match config overrides                       | edits `GameConfig` on the menu's developer panel before `Simulation` exists                                                                           | `validateGameConfig` problems shown inline                                                         | **MVP**                       |
| Overlays, time scale, pause, step                | `dev-toggle { toggle: 'perf-overlay' \| 'diagnostics-overlay' \| 'time-scale' … }` → `GameLoop.setTimeScale`                                          | client-only; the simulation never knows                                                            | **MVP**                       |
| Hash now, dump replay, save as fixture, spectate | `dev-toggle` → `Simulation.hash()`, `exportReplay()`, `spectatedLegendId`                                                                             | read-only / client-only                                                                            | **MVP**                       |

The menu has no reference to `GameState`; its test spies on `Simulation.enqueueCommand` and
expects exactly one `Command` per gameplay button (plan Phase 5, sprint 5.5).

## 5. The bridge

```text
Simulation.on / snapshot → MatchBridge (throttle, project) → eventBus.emit → connectBusToStore → store slices
    → useAppSelector → screens and HUD → bus.emit('ui-intent') → SessionController / Match → Simulation.enqueueCommand
```

- **Game → UI.** `MatchBridge` subscribes to `Simulation.on` (one listener table, one line per
  event, [12](12-game-story-and-match-director.md) §8) and reads the current `Snapshot` in
  `Match.tick()`; every `publishEveryTicks` (6 = 5 Hz, [08](08-game-engine.md) §7) it emits
  `match-clock` and `hud-state`, every 30 ticks `scoreboard` and `capture-state`, and on the
  event `announce`, `match-ended` and `diagnostic`. `connectBusToStore(bus, store)` in
  `bridge/store.ts` dispatches each event to its slice; components subscribe to memoised
  selectors (`createSelector`, ES-09), so React renders at UI rates, not 30 or 60 Hz.
- **UI → game.** A component emits one `ui-intent`; `SessionController` handles session and
  persistence intents, `SettingsController` the settings intents in every phase (§6.3), `Match`
  handles match intents and turns gameplay ones into `Command`s.
  `ui/` never writes the store directly, so every state change has one path.
- **Single place of change.** `bridge/events.ts` lists every message; `store.ts` lists every
  slice in `combineSlices(...)`; `hooks.ts` exports `useAppSelector`/`useAppDispatch` via
  `.withTypes<RootState, AppDispatch>()` (`apps/client/AGENTS.md`).

```ts
// Sketch: apps/client/src/bridge/events.ts — the ONLY list of game ↔ UI messages (02 §9)
export type BridgeEventMap = {
  'match-clock': {
    readonly tick: number;
    readonly phase: MatchPhase;
    readonly elapsedSeconds: number; // from the countdown's end: the countdown is not match time (DEC-278)
    readonly countdown: number | null; // the countdown's seconds left; 0 = a Duel's START; null once the match runs (DEC-278)
  };
  'hud-state': {
    readonly player: PlayerHudSnapshot | null; // Snapshot.player joined with the Legend's EntitySnapshot (05 §15, DEC-232)
    readonly spectatedLegendId: EntityId | null;
  };
  scoreboard: {
    readonly legends: readonly LegendStats[];
    readonly teams: Readonly<Record<PlayableTeam, TeamStats>>;
  };
  'capture-state': { readonly points: readonly CapturePointSnapshot[] };
  'structure-state': { readonly structures: readonly StructureSnapshot[] }; // the structure strip; every 30 ticks
  'asset-urls': { readonly group: AssetGroup; readonly urls: Readonly<Record<AssetId, string>> }; // images the DOM shows (14 §11, DEC-51)
  credits: { readonly entries: readonly CreditEntry[] }; // AboutScreen, from the manifest's licence and source (DEC-51)
  announce: {
    readonly id: AnnouncementId;
    readonly params: Readonly<Record<string, string>>;
    readonly tick: number;
  };
  'match-ended': {
    readonly result: MatchResult;
    readonly durationSeconds: number; // DEC-129; the countdown not counted (DEC-278)
  };
  // An online Duel the server ended (ADR 0016); the session publishes it in place of `match-ended`.
  // `MatchEnding` (`@eternalus/protocol`) is the winner and the reason, the wire message's own type.
  'duel-ended': MatchEnding;
  // The Duel opponent's dropped connection: the reconnect window's length in ms, or null once they are back.
  'duel-opponent-presence': { readonly graceMs: number | null };
  diagnostic: { readonly record: LogRecord }; // violations and warnings for the overlay
  'perf-sample': PerfSample; // histograms, last long frame, memory (a bridge-defined type)
  'session-phase': { readonly phase: SessionPhase };
  countdown: { readonly kind: 'select' | 'reveal' | 'results'; readonly remainingMs: number }; // session time (SessionClock, §2)
  'loading-progress': {
    readonly group: AssetGroup; // 'boot', the selection groups, 'match' (14 §11)
    readonly loadedBytes: number;
    readonly totalBytes: number;
  };
  'persistence-status': {
    readonly status: 'opening' | 'ready' | 'degraded';
    readonly detail: string | null;
  };
  'ui-intent': UiIntent;
};

export type UiIntent =
  | { readonly kind: 'navigate'; readonly route: MenuRoute }
  | { readonly kind: 'start-match'; readonly setup: MatchSetupRequest }
  | { readonly kind: 'leave-match' }
  // The online Duel only: give up the match (the opponent wins) and return to `menu`; the session sends the wire `forfeit` first.
  | { readonly kind: 'forfeit' }
  | { readonly kind: 'save-loadout'; readonly loadout: Loadout }
  | { readonly kind: 'set-bindings'; readonly bindings: readonly Binding[] }
  | {
      readonly kind: 'save-settings';
      readonly group: SettingsGroup;
      readonly value: SettingsGroupValue;
    }
  | { readonly kind: 'dev-command'; readonly command: Command } // replayable
  | { readonly kind: 'dev-toggle'; readonly toggle: DevToggle } // client-only
  | { readonly kind: 'minimap-click'; readonly u: number; readonly v: number }
  | { readonly kind: 'export-profile' }
  | { readonly kind: 'import-profile'; readonly json: string }
  | { readonly kind: 'clear-class-selection' } // Back from the Legend step (DEC-49)
  | { readonly kind: 'retry-boot' }; // ... one member per screen intent named in §3
```

Slices (`bridge/slices/`): `sessionSlice` (phase, `menuRoute`, banners), `matchSlice` (clock,
player, scoreboard, capture points, announcements, result), `settingsSlice` (bindings, audio,
accessibility, developer, hud), `loadingSlice`, `persistenceSlice`, and the `Recommendation:`s
`contentSlice` (display-ready content index), `profileSlice` (summary, loadouts, history,
achievements), `diagnosticsSlice` (perf samples, violations, log tail) and `assetsSlice`
(the URLs of the loaded images and the credits, [14](14-persistence-and-resources.md) §11). Slice state is plain
data typed with core `import type`s (`MatchResult`, `Loadout`) or with bridge types such as the
HUD's joined player record (`PlayerHudSnapshot`, 05 §15); the `data/`
vocabulary (persistence status, asset groups) is re-stated as string unions in `events.ts`
because `bridge/` may not import `data/`.

## 6. Keybindings

### 6.1 Data

```ts
// Sketch: apps/client/src/bridge/Binding.types.ts — the type contracts; the DEFAULTS live in game/input/keybindings.ts
export const INPUT_ACTIONS = [
  'move-up',
  'move-down',
  'move-left',
  'move-right',
  'attack',
  'melee-attack',
  'ability-1',
  'ability-2',
  'ability-3',
  'ability-4',
  'gadget-1',
  'gadget-2',
  'sprint',
  'interact',
  'turret-toggle-control',
  'turret-switch-ammo',
  'camera-zoom-in',
  'camera-zoom-out',
  'toggle-minimap',
  'pause-menu',
  'view-details',
  'toggle-developer-menu',
  'toggle-perf-overlay',
  'toggle-developer-camera',
] as const;
export type InputAction = (typeof INPUT_ACTIONS)[number];
export type ChordModifier = 'Alt' | 'Control' | 'Meta' | 'Shift'; // as `getModifierState` names them
export type InputChord =
  | {
      readonly device: 'keyboard';
      readonly code: string;
      readonly label: string;
      readonly modifiers?: readonly ChordModifier[];
    } // code + the key label seen at bind time
  | { readonly device: 'mouse'; readonly button: 0 | 1 | 2 | 3 | 4 }
  | { readonly device: 'gamepad'; readonly button: number } // post-MVP; 'gamepad-axis' as in 09 §3
  | {
      readonly device: 'gamepad-axis';
      readonly axis: number;
      readonly sign: -1 | 1;
      readonly deadzone: number;
    };
export type Binding = { readonly action: InputAction; readonly chords: readonly InputChord[] };

// Sketch: apps/client/src/game/input/keybindings.ts — the ONLY place a default key is written
export const DEFAULT_CHORDS: Readonly<Record<InputAction, readonly InputChord[]>> = {
  'move-up': [{ device: 'keyboard', code: 'KeyW', label: 'W' }],
  'ability-4': [{ device: 'keyboard', code: 'Digit4', label: '4' }], // 4 = the ultimate (game doc)
  attack: [{ device: 'mouse', button: 0 }],
  // ... one entry per action; a missing entry is a compile error
};
export const PRESETS: Readonly<Record<'wasd' | 'arrows', readonly Binding[]>>;
```

The shapes are the ones in [09](09-hardware-abstraction.md) §3 plus the keyboard `label`
([research B1](../research/persistence-input-diagnostics-research.md#b1-platform-facts): bind on
`KeyboardEvent.code`, display `KeyboardEvent.key`, fall back to `key` when `code` is `''`). The
type contracts sit in `bridge/` rather than `game/input/` ([02](02-code-structure.md) §3
and [09](09-hardware-abstraction.md) §3 agree) because `ui/` may not import `game/` and
`<KeyGlyph action="…"/>` needs the `InputAction` type. For the same reason `chordKey(chord)`, the
one definition of "the same physical input", is `bridge/chordKey.ts`: `game/input/`,
`settingsSlice` and the settings screen all identify chords through it.
Adding an action is one id in `INPUT_ACTIONS` and one `DEFAULT_CHORDS` entry (the record type
demands it); no screen, prompt or system names a key.

| `InputAction`                                        | Default (`TUNE`, [09-controls](../reference/game-design/09-controls.md))                                                                    | Effect                                                                                                                                                                                                                             | Status                                    |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| `move-up/down/left/right`                            | W S A D (`wasd`); arrows (`arrows`)                                                                                                         | `intent.move` axis, normalised                                                                                                                                                                                                     | **MVP**                                   |
| `melee-attack`                                       | F                                                                                                                                           | `intent.isMeleeAttacking` held with the aim → `attack-aim { mode: 'melee' }`; the Magus staff's melee, rebindable (DEC-308)                                                                                                        | **MVP**                                   |
| `attack`; `ability-1..3`, `ability-4`                | mouse 0; 1 2 3, 4 (ultimate)                                                                                                                | `intent.attack` edge with the aim; `intent.cast` slot (ids equal the `AbilitySlot` literals, 05 §15)                                                                                                                               | **MVP**                                   |
| `gadget-1`, `gadget-2`                               | Z, C                                                                                                                                        | `intent.cast` gadget slots → `cast-ability { slot: 'gadget-1' \| 'gadget-2' }` (DISC-61)                                                                                                                                           | **MVP** (artifacts **MVP-if-time**)       |
| `sprint`, `interact`                                 | `Recommendation:` Shift, E                                                                                                                  | `intent.isSprinting`; pick-up/drop, enter a turret                                                                                                                                                                                 | **MVP** (pick-up **MVP-if-time**)         |
| `turret-toggle-control`, `turret-switch-ammo`        | P, T                                                                                                                                        | `intent.turretToggle`, `intent.turretAmmo`                                                                                                                                                                                         | **MVP-if-time** (manual turrets, 11 §4.5) |
| `camera-zoom-in/out`, `toggle-minimap`, `pause-menu` | `Recommendation:` `Equal`/`Minus`, M, Escape                                                                                                | client-only (camera, `settingsSlice.hud`, pause)                                                                                                                                                                                   | **MVP**                                   |
| `view-details`                                       | V (DEC-103)                                                                                                                                 | client-only: opens View Details on the character-select steps; read in `ui/` by the step's prompt (§6.2, §6.4)                                                                                                                     | **MVP**                                   |
| `toggle-developer-menu`, `toggle-perf-overlay`       | `Recommendation:` Backquote, F9                                                                                                             | client-only, active only when the developer flag is on                                                                                                                                                                             | **MVP**                                   |
| `toggle-developer-camera`                            | Cmd+Shift+F3 and Ctrl+Shift+F3, both bound on every platform, the player's own platform's first (chords with `modifiers`, DEC-105, DEC-118) | client-only, a one-shot press (§6.2, DEC-117): shows or hides the free camera, the overview, the explorer toolbar and the map legend; `MatchHost` runs it on the key press through `InputMapper.isActionKey`; works in every build | **MVP**                                   |
| gamepad chords, first-person view switch             | —                                                                                                                                           | `GamepadDevice` + glyph tables; `Camera` mode                                                                                                                                                                                      | **post-MVP** (D12)                        |

### 6.2 `InputMapper`

```ts
// Sketch: apps/client/src/game/input/InputMapper.ts
export type ActionState = {
  readonly held: ReadonlySet<InputAction>;
  readonly pressed: ReadonlySet<InputAction>;
  readonly released: ReadonlySet<InputAction>;
}; // pressed/released = edges this frame
export class InputMapper {
  public constructor(
    bindings: readonly Binding[],
    private readonly resolver: BindingResolver,
  ) {}
  public setBindings(bindings: readonly Binding[]): void; // rebuilds the chord index; called on every settings save
  public resolve(snapshot: InputSnapshot): ActionState; // an action is active if ANY chord of ANY device matches
  public toIntent(actions: ActionState, projection: Projection): InputIntent; // pointer → world through Camera.screenToWorld
  public clientActions(actions: ActionState): readonly InputAction[]; // the client-only edges (§6.1), handled by Match, except `pause-menu` (read in `ui/`) and the one-shot actions (run by `MatchHost`, below)
}
```

`Match.tick()` polls the devices, calls `resolve` and `toIntent`, and enqueues one
`{ type: 'intent', actorId: humanLegendId, intent }` command when the intent changed;
`PlayerController.decide` turns it into `move`, `attack-aim` (DEC-184), `cast-ability` (gadget slots
included), `pick-up`, `throw` ([11](11-game-ai.md) §4.1). `InputIntent` is a core type (public API,
[02](02-code-structure.md) §6) with no key names in it, so the replay log is device-agnostic and
bots and the human share one `Command` vocabulary. `BindingResolver` keys chords with
`chordKey(chord)` (`'keyboard:KeyW'`, `'mouse:3'`; with modifiers, sorted, `'keyboard:Control+Shift+F3'`) in a `Map<string, readonly InputAction[]>`;
the same function detects conflicts in the settings screen.

Three inputs are not read by `Match`: the screens' prompts, because outside a match no `Match`
exists, the pause key, because it also resumes a paused match, whose stopped loop cannot read
it, and the client-only one-shot actions, below. The first two read their chords in `ui/`
(`ui/components/actionShortcut.ts`): one listener per prompt matches presses against the current
bindings by `chordKey`, so a rebinding still applies. This path serves screen prompts and the
pause overlay only, never gameplay (DEC-50; `Recommendation:`, the owner's Keep of 2026-10-28,
INBOX HC-F7).

A chord with modifiers (`toggle-developer-camera`, Ctrl+Shift+F3) is a one-shot press: it
matches on the key press with exactly the chord's modifiers and is never held input, because the
snapshot `Match` polls carries key codes only, with no modifiers. `MatchHost` runs a one-shot
action from its own key listener, through a table of action to handler (today one entry,
`toggle-developer-camera`, which shows or hides the map explorer of the pointer controls, state
that `Match` does not own); a new one-shot action is one entry in that table. `clientActions`
stays the path for the client edges of state `Match` owns, such as the camera zoom (DEC-117).

### 6.3 Press-to-bind

`SettingsScreen` lists the actions with their current `<KeyGlyph/>`. Selecting a row (Enter or
click) enters listen mode in the `useBindingCapture` hook: the next React `keydown` (ignoring
`repeat`; `Escape` cancels; `Tab`, `F5`, `F12` and Ctrl/Meta chords excluded) or `pointerdown`
(buttons 0–4, so a mouse side button is `{ device: 'mouse', button: 3 }` with no special case;
`contextmenu` and `auxclick` suppressed) becomes an `InputChord`; Enter saves. A conflict
(`chordKey` already bound) is reported before saving and offers swap or refuse (`Recommendation:`
swap after a confirm); each row has reset-to-default, the screen a global reset and the presets.
**Invariant:** every edit (a rebind, however its conflict is resolved, or a reset of one action
or all) leaves no input bound to two actions; `BindingResolver.conflicts()` is the check, and the
defaults and presets are tested against it.

Settings are not a session phase: the menu's settings route and the in-match pause overlay change
them alike. So `SettingsController` (`game/settings/`), not `SessionController`, is their one
writer. At start it loads the saved settings through `PersistenceController`
([14](14-persistence-and-resources.md) §7), fills in defaults (from `keybindings.ts`) and
publishes the whole settings on the `settings` bus event; each settings intent from the UI
becomes new settings, published the same way and saved. The store follows through
`connectBusToStore`, and `Match` re-reads bindings on the same event
(`InputMapper.setBindings`). A load that fails starts from defaults with a warning; a save that
fails is logged. Bindings are per profile.

### 6.4 Dynamic prompts

`<KeyGlyph action="ability-1" />` reads `selectBindingLabel('ability-1')` and renders a `<kbd>`
with the first chord's label (keyboard `label`, a mouse glyph or, post-MVP, a gamepad glyph from
a table by controller family; Kenney's CC0 Input Prompts are the licensed source, research B2).
Prompt strings are templates with `{action:…}` placeholders (`Press
{action:turret-toggle-control} to assume control`) rendered by `<Prompt template="…" />`, which
inserts a `KeyGlyph` per placeholder. No component contains a key name, so a rebinding re-renders
every prompt with no code change: the requirements doc's acceptance test (§8). On the
character-select screens the Back prompts (the Legend step's and View Details') reuse a match
binding, `<KeyGlyph action="pause-menu" />`, so no input is bound to two actions (§6.3;
`Recommendation:`, the owner's Keep of 2026-10-28, INBOX HC-F7). View Details has its own action,
`view-details` (V by default, DEC-103), on both class layouts and on the Legend step (DEC-109);
while it is open, only a `pause-menu` key or mouse button works, and it closes the view (DEC-65;
that button's release does not step the browser's history, DEC-112).

## 7. Styling, accessibility and React rules

- **Styling.** CSS Modules with camelCase class names, one `.module.css` per component (ADR 0002).
  Design tokens are CSS custom properties in `styles/global.css` (`--color-bg`, `--color-text`,
  `--font-body` today; `TeamPalette` tokens `--team-light-*`, `--team-dark-*`, `--team-neutral-*`
  and spacing and z-index scales are `Recommendation:`s). No colour literal outside `global.css`;
  no inline `style` except runtime-computed values (bar widths, cooldown sweeps). HUD elements
  sit `position: absolute` over the canvas host with `pointer-events: none` unless interactive.
  The selection screens are one 1920 × 1080 artboard scaled as a whole; the HUD is sized by its
  own unit `--hud-u` (1 px at 1920 × 1080); no text renders below `--text-min`, whose value
  `styles/global.css` sets (`Recommendation:`, the owner's Keep of 2026-10-28, INBOX HC-Q14).
  Browser support is a baseline, plus newer CSS behind `@supports` with a fallback, as DEC-312
  does (DEC-316).
- **Accessibility minimums** (ES-11 and plan sprint 5.5, `Recommendation:` beyond the sources'
  remappable controls): every screen operable by keyboard alone with a visible focus ring; every
  interactive element has an accessible name; `prefers-reduced-motion` and the in-game Reduce motion
  setting (`data-reduce-motion` on `<html>`, UE-03) disable shake and flashes;
  HUD text contrast ≥ 4.5:1 and bars ≥ 3:1 from the tokens; team identity never signalled by
  colour alone (shape or outline too, on HUD and minimap glyphs); nothing flashes faster than
  3 Hz; the match pauses from `pause-menu` (single player; in an online Duel the key opens and closes the `leave-duel` confirmation instead and nothing pauses, because the server runs the match). Rebinding itself is "one of the best value
  accessibility features" ([research B2](../research/persistence-input-diagnostics-research.md#b2-rebinding-ux-and-data-representation)).
- **Screen-reader lines** (DEC-282 (7), DEC-286 (4)). The app has one polite live region,
  `ui/components/LiveRegion.tsx`, which `App` mounts outside the screen switch, so it is in the
  page before any line arrives. Every line for a screen reader (a countdown's alert, the
  `Announcer`, live achievements) goes into it through `useLiveRegion`. No component makes a live
  region of its own: a region added in the same task as its line is not announced.
- **React rules** (`apps/client/AGENTS.md`): function components only, except the one
  `ErrorBoundary` class (§3, ADR 0025); logic in co-located `useXxx.ts` hooks; one store, slices
  via `createSlice` registered in `combineSlices(...)`, never a second `configureStore`; typed
  hooks instead of the plain `react-redux` ones; one component per file plus its `.module.css`
  and `.test.tsx`; no `dangerouslySetInnerHTML` (ES-08); labels in one strings file; game names
  from content; `ui/` never imports `game/`, `data/` or core (rule 5; the planned lint block is
  in [02](02-code-structure.md) §11).
- **Display switches** (owner decisions DEC-53, DEC-54 and DEC-55,
  [decisions log](../reference/game-design/13-owner-decisions-log.md)). On the screens built from
  the owner's Figma, the Figma look is the default and each alternative is chosen by one content
  value: `effectsRenderer` (`'figma-raster'` or `'css'`) for the selection screens' glass, halos
  and button chrome, and `contrastMode` (`'figma'` or `'minimums'`, also chosen by the OS setting
  `prefers-contrast: more`) for the HUD colours that fall below the minimums above, which stay
  listed exceptions in the `'figma'` set. A later improvement on a frame ships the same way, with
  the frame's original kept as a live, selectable variant: the UI enhancements of [the UI
  enhancements plan](../plan/ui-enhancements-plan.md) are one content list, `uiEnhancements`, which
  `SessionController` writes to `data-ui-enhancements` on `<html>`; each enhancement's CSS is
  scoped under its id (DEC-100, DEC-282 (5)).

## 8. Tests

- **Server-render tests in Node** (`react-dom/server`, no DOM): each screen and HUD element
  renders against a store seeded with fixture slices, at the states that matter (`BootScreen` at
  0 %, 50 %, error, "storage not persisted"); a walk over every interactive element asserts an
  accessible name. A test that needs a page (real key events, the focus) opts in with
  `// @vitest-environment happy-dom` on its first line, one file at a time; every other file stays
  in Node (DEC-111).
- **Slices and selectors**: reducers are pure functions of bus payloads; `connectBusToStore` is
  tested with a fake bus (30 ticks of `match-clock` → 5 dispatches; `selectMatchClock` → `mm:ss`).
- **`InputMapper`**: any chord of any device activates an action; edges fire once; `toIntent`
  normalises diagonals; `chordKey` collisions surface as conflicts; every action has a default
  and no two defaults collide within a preset.
- **The requirements doc's scenario** (W → Up Arrow), the plan's acceptance test:

```ts
// Sketch: apps/client/src/ui/screens/SettingsScreen.rebind.test.tsx
it('rebinds move-up from W to Up Arrow and every prompt follows', () => {
  const store = makeTestStore({ settings: { bindings: PRESETS.wasd } });
  const mapper = new InputMapper(PRESETS.wasd, new BindingResolver());
  expect(render(<Prompt template="Move with {action:move-up}" />, store)).toContain('W');

  const next = rebind(PRESETS.wasd, 'move-up', { device: 'keyboard', code: 'ArrowUp', label: '↑' }); // what Enter, ArrowUp, Enter produces
  store.dispatch(settingsSlice.actions.bindingsChanged(next));
  mapper.setBindings(next);

  expect(render(<Prompt template="Move with {action:move-up}" />, store)).toContain('↑');
  expect(mapper.toIntent(mapper.resolve(snapshotWith({ keys: ['ArrowUp'] })), projection).move).toEqual({ x: 0, y: -1 });
  expect(mapper.resolve(snapshotWith({ keys: ['KeyW'] })).held.size).toBe(0);
});
```

- The Z → mouse side button scenario is the same test with `{ device: 'mouse', button: 3 }` on
  `gadget-1`; a template walk over `ui/strings.ts` asserts no `{action:…}` is left unrendered and
  that a grep for key names in `ui/` hits nothing.

## 9. Recipe: a screen, a HUD element, an action

| I am adding…                                | Files                                                                                                                    | Plus                                                                                                                                                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A screen                                    | `ui/screens/<Name>Screen.tsx` + `.module.css` + `.test.tsx`; a `MenuRoute` literal or a `SessionPhase`                   | one line in `App.tsx`; selectors it needs; a `SessionState` class if it is a phase                                                                                                                  |
| A view over a selection step (View Details) | `ui/screens/<Name>Screen.tsx` + `.module.css` + `.test.tsx`; its open state in a hook beside the step (`useViewDetails`) | the step keeps it mounted and `inert` while closed; `useModalKeyFilter` stops every key and bound mouse button while it is open, and only `pause-menu` closes it; no `SessionPhase`, no `MenuRoute` |
| A HUD element                               | `ui/hud/<Name>.tsx` + `.module.css` + `.test.tsx`                                                                        | a selector; a slice field if new data; a `BridgeEventMap` entry and a `MatchBridge` publish if new game data                                                                                        |
| Data React needs from the game              | `bridge/events.ts` entry, `slices/<name>Slice.ts` field, `selectors/select<Fact>.ts`                                     | publish (throttled) from `MatchBridge`                                                                                                                                                              |
| A UI action toward the game                 | a `UiIntent` member                                                                                                      | a handler in `SessionController` or `Match`; a `Command` member if it changes state                                                                                                                 |
| A player action                             | one id in `INPUT_ACTIONS`, one `DEFAULT_CHORDS` entry                                                                    | an `InputIntent` field and its `PlayerController` case, or a `clientActions` case, or one entry in `MatchHost`'s one-shot table (DEC-117); a `<KeyGlyph/>` use                                      |
| A developer-menu button                     | a `dev-*` `Command` member and `applyCommand` case, or a `DevToggle` member                                              | one button in `DeveloperMenu` and one line in the spy test                                                                                                                                          |

Nothing else changes: the OCP litmus test holds because the registries (`App.tsx`, `events.ts`,
`combineSlices`, `INPUT_ACTIONS`) are the only lists.

A layout variant of a screen (the class step's alternate frame 62:70, DEC-52) or an improvement
on one of the owner's frames (DEC-53) is chosen by one content value, never by a player setting
unless the owner asks for one; the frame's original stays a live, selectable variant, and the
difference is registered in
[reference 15](../reference/game-design/15-figma-frames-and-creative-decisions.md).

## 10. Implementation status

Sim mode (2026-11-13, FR-099): the developer menu's Sim mode section sends `dev-set-controller` (Remove
human: the human Legend to the bot picked in the Bot select, a lane bot or the Rover, or with "Game
picks" to the bot role its team lacks, DEC-356; Take control: a typed Legend id to
`player`, swapping the seat if a human exists, DEC-294). With no human, Follow (client-only, no
`Command`: a `dev-follow` intent to `DeveloperMenuController`, not §4's `dev-toggle` spectate
row) makes the camera follow the Legend picked in a select fed from the live snapshot; "None"
ends it. The menu reads the three controller ids from the `developer-menu` state. `Match` reads the
human Legend from each snapshot, so with none the HUD player block and the attack clicks stand
idle, the camera too unless Follow names a Legend, and the match runs on. Not built: `SinglePlayerBrainInvariant` (cited by the sim-mode row of the
table in section 4); a Legend with no human is not checked for it.

Built (Sprint 1, sessions D and F): the bridge (`bridge/`), the session shell and menu screens,
and the keybinding and settings stack of §6: `keybindings.ts`, `BindingResolver`, `InputMapper`,
`KeyboardDevice` and `MouseDevice`, `SettingsController`, `settingsSlice`, `KeyGlyph`, `Prompt`,
`SettingsScreen` and `PauseOverlay`. Interim gaps:

- The live message list is `bridge/events.ts`; the §5 sketch predates the Sprint 1 contract
  (`docs/agents/prompts/2026-10-03-ultracode-sessions.md` §2.3). Settings travel as
  `update-binding { action, chord, onConflict: 'swap' | 'replace' }`, `reset-bindings { action }`
  and `update-settings { patch }`; the conflict dialog offers swap or replace, and Cancel refuses.
- `InputChord` is the contract's flat `{ device, code, label }` (a mouse chord's `code` is the
  button number) rather than §6.1's per-device union; modifiers and gamepad axes come with
  `GamepadDevice` (post-MVP).
- No presets on the settings screen yet (`PRESETS` exists in `keybindings.ts`) and no
  `clientActions`: `Match` reads client-only edges from `ActionState.pressed`.
- The developer-menu default is F1 (Sprint 1 brief), not Backquote.
- Boot does not wait for the settings: the store has no bindings until the first `settings`
  event; with the memory adapter that is immediate, with IndexedDB (S2) it needs a boot-time wait
  or the `degraded` path of [14](14-persistence-and-resources.md) §10.

Developer menu (2026-11-13, slice 2): the menu also adds a bot Legend of a selectable class to a
team (`dev-spawn-legend { team, definitionId }`, at the Stronghold, Rover controller, refused at
`maxLegendsPerTeam`), and removes one with `dev-remove-legend { entityId }`, refused for the
human's Legend outside sim mode (DEC-293, 2026-11-20, which also drops the `controllerId` and `at?`
of the earlier spawn shape). FR-097 is met in part: a refusal reaches only the log, not the UI,
and the removal cause is `dev-removed`, not FR-097's `developer-menu` (`INBOX.md` items (c), (f)).

Developer menu (2026-11-13, slice 1): `DeveloperMenu` is enabled by `?dev=1` only (the
persisted `settings.developer.menuEnabled` needs settings persistence, which does not exist) and
opened by `toggle-developer-menu` (F1). Built controls: spawn mobs (`dev-spawn-mobs`) and remove an
entity by id (`dev-remove-entity`), each sent as a `dev-command` intent that `Match` enqueues. The
mob picker lists the lane minions of core's display content (`DisplayContent.laneMinions`). Core
refuses `dev-remove-entity` for a Legend in a human seat (`human-legend`): the human is removed
only in sim mode (the "Add / remove a Legend" row above). Not built: `dev-toggle`, invariant
level, timeline jump, config overrides,
and showing core's refusals in the UI. `bridge/events.ts` has no `dev-toggle` yet.

HUD (2026-10-18): the `AbilityBar` cooldown sweep of §3 is the owner's Figma look, a vertical fill
rather than a conic sweep. A slot on cooldown shows the frame's red vertical gradient, cut from the
bottom to the share of the cooldown still to run (`cooldownRemainingTicks / cooldownTicks`); a
ready slot shows the gold glow. The meanings are the owner's (OD-9); the look and its open
question, the fill's direction, are register row CD-28 in
[reference 15](../reference/game-design/15-figma-frames-and-creative-decisions.md#3-register).

HUD and character select (`feat/hud-and-character-select`, 2026-10-24; the owner's Figma frames,
[reference 15](../reference/game-design/15-figma-frames-and-creative-decisions.md); DEC-48 to
DEC-55). The owner approved the text above on 2026-10-28 (`INBOX.md` HC-T1), except:

- **§2's `character-select` row** says the phase ends when the player confirms a class and builds
  the rosters there. The branch builds the rosters in `menu`, each bot by class from the bot
  roster content, and runs the owner's flow (2026-10-30, `feat/hud-plan-b2`): the countdown always
  runs its full 60 s, LOCK IN locks the pick and shows a locked view (DEC-60) and fills each bot's
  Legend, the enemy's tenth bot copying the player's pick (DEC-61, DEC-102), and a countdown that
  ends before LOCK IN starts no match (DEC-102). The row and the `menu` → `loading` row are
  redrafted to that flow and wait for his approval (HC-T1 T-10, T-12, T-13). **§3's
  `CharacterSelectScreen` row, §6.1 and §6.4** do not name the locked view, View Details or its
  `view-details` action yet (HC-T1 T-181 to T-184). **§3's `LevelBadge`, `WeaponPanel`, ultimate
  and structure rows** are not in the table yet: their draft, redrafted to his HUD rules (DEC-62),
  waits for his approval (HC-T1). **Appended 2026-11-02:** the owner approved these rows (HC-T1
  T-10, T-12, T-13, T-23 and T-181 to T-184; DEC-142), so the text above now says all of this.
- **Screens.** `CharacterSelectScreen` runs the class step (62:125, or 62:70 when the content value
  `classSelectLayout` is `'alternate'`, through the registry `CLASS_STEP_LAYOUTS`; DEC-52) and then
  the Legend step (58:271; DEC-49) inside the one `character-select` phase, then, from LOCK IN
  until the countdown ends, the locked view (`LockedSelectStep`, DEC-60); each step is one entry of
  its registry `SELECTION_STEPS`. Key V opens View Details over the class and Legend steps
  (`ViewDetailsScreen`; the class case, `ClassDetailsScreen`, is shared by both class layouts;
  DEC-103, DEC-109): a component inside the screen, neither a `MenuRoute` nor a `SessionPhase`.
  After a select timeout the menu shows the popup `SelectTimeoutNotice` (DEC-102). `MatchScreen`
  holds the HUD and the pause overlay. `ui/App.tsx` registers both in `PHASE_SCREENS`, and only
  `MatchScreen` renders the viewport, so no canvas exists outside `match`.
- **`Match` lifetime (DEC-50).** `match-loading` loads the `match` group and the sprite sheet
  group of every Legend in the filled rosters (`game/session/matchAssetGroups.ts`, DEC-378 (2)),
  then calls `prepareWorld`
  (`game/prepareMatchWorld.ts`: the map from `setup.seed`). In `match`, `MatchState.attachViewport`
  creates the match through the injected factory `createMatch(request, viewport)`
  (`game/createBrowserMatch.ts`, bound only by `main.tsx`), which builds the adapters, `Simulation`,
  `Match` and `MatchHost`; `attachViewport` returns its detach. Each attach builds a fresh
  `Simulation` from the setup's seed, so a re-attach (a StrictMode remount, a replaced viewport)
  restarts the match from tick 0 on the same prepared world. `MatchHost` owns the window, document
  and canvas listeners and the devices, tears them down in order, applies the bindings from the
  `settings` event, and releases held input on pause and on focus loss. Leaving `match` destroys the
  match and drops the world. A live check of the built app (2026-10-24, development and production
  builds) found no canvas and no animation-frame callback before `match`, the world prepared once
  and only in `match-loading`, the `Match` created only in `match`, its loop running there and
  stopped after Leave match, and the keyboard-only flow working. Long animation frames during
  character select are judged on the production build, where none occurred in seven runs (build
  ruling OD-30, listed in [reference
  15](../reference/game-design/15-figma-frames-and-creative-decisions.md#appendix-the-build-rulings)).
  The title fit (`useFitFontSize`) now measures after layout, through a one-shot `ResizeObserver`,
  instead of forcing it. Residual risk: the change from the class step to the Legend step is not
  measurably cheaper for it, so a slower machine may still stutter there. The evidence is the
  probe's records in the coordinating session's working folder
  (`eternalus-agent-work/hud-charselect/wf7/probe-r2/` and `results/f2.json`), outside the
  repository.
- **Session.** `menu` builds the setup draft (seed, `playerTeam`, and the allied and enemy
  rosters by class from the bot roster content, `buildMatchSetup`; no config or loadout yet).
  `SessionController` holds the class and Legend pick; `canConfirmSelection`
  (`bridge/selectionRules.ts`) is the one rule for LOCK IN, in the session and in the UI. LOCK IN
  fills the rosters (`fillRosters`: each bot a Legend of its class from the seed's roster stream,
  the enemy Rover a copy of the pick) and publishes them (`selection-locked`); every later intent
  is ignored. The countdown's end after LOCK IN goes on to `pre-launch`; before it, with or
  without a class, to `menu` with `select-timeout`, which the menu shows as a popup, not a banner.
  `cancel-match` returns to `menu`, but no screen sends it. The other failures carry a
  `SessionReason` banner (`cancelled`, `match-failed`, `load-failed`); `match-crashed` and
  `screen-crashed` open the crash popup instead (§3). A `boot` load that rejects (a loader bug; a
  missing asset is only warned) opens the menu with `load-failed` until `BootScreen` offers a
  retry (plan Phase 5, sprint 5.2). A match's end leads to `results` (game-loop plan GL-5):
  `MatchBridge` publishes `match-ended` once, after the tick that ended the match; `Match` then
  calls the match observer's `ended`, and `MatchState` moves on after `RESULTS_DELAY_MS`. `results`
  goes to `menu` when its countdown ends or on `continue`; the post-game screen (plan task GL-10,
  stretch) is not built; until it is, the win/lose screen keeps Play again and Main menu beside
  Continue (DEC-129 (2)). `RESULTS_DELAY_MS` and `RESULTS_COUNTDOWN_MS` sit in
  `game/session/sessionTiming.constants.ts` until plan task GL-11 moves them to core content. An
  online Duel (ADR 0016) reaches `results` another way: its `Match` never calls `ended`; the
  server's `match-ended` message makes the session publish `duel-ended` and enter `results` at
  once, from `match` or `match-loading` (§2 has the Duel's setup and the rematch rule). Interim,
  scheduled with the Duel's own win rules (DEC-36; DEC-250): a finished Duel has no run-on after
  its end (DEC-92), because the server closes the connection. The scheduled version keeps the
  server stepping and sending the world for the delay, refuses commands, then closes; the client
  uses the local match's delay path, and the delay value has one home that both read. A Duel the
  other player left still goes to `results` at once. A Duel's `results` has no countdown: it stays
  until the player leaves it (`hasResultsCountdown` in `bridge/matchSetupRules.ts`, read by
  `ResultsState` and `selectResultsView`), and it names both players with the final kill score:
  before `duel-ended` the session publishes the names again (`duel-versus`; the Duel's setup cleared
  them) and the score from the server's last snapshot (`duel-state`), not the HUD's throttled one
  (DEC-347, SCRUM-449). In the browser nothing ends a local match yet: the sovereign (plan task GL-3) is not
  built. A throw from a tick or a frame during a match stops `GameLoop`, which calls
  `LoopTarget.crashed` once;
  `Match` passes the error and the tick to the request's observer (`crashed`), and the running
  `MatchState` ends the match through `SessionContext.endCrashedMatch`: `SessionCrashes` logs FATAL
  `client.session` (error, stack, seed, tick) and reports the crash at once through the page's
  `ErrorReporter` (`CrashReportFlow`; the report holds the match's replay and recent context and
  no note yet, ADR 0025 §3), then returns to `menu` with `match-crashed`, where the crash popup
  asks for the note (DEC-106, DEC-124). A screen that throws reaches the same flow through
  `ErrorBoundary` (`report-screen-crash`): in a match it ends the match the same way; elsewhere the
  crash is reported with `screen-crashed`, then `crashToMenu` returns to `menu` (§2, DEC-149; ADR
  0025 §5). `SessionController` takes no `persistence` yet (`main.tsx` opens it
  beside the session, and nothing saves a match result), so its transitions test has no
  `MemoryStorageAdapter` (§2).
- **Bridge.** New events beyond §5's sketch: `structure-state`, `asset-urls` (each image's URL and,
  where the manifest declares one, its draw box), `credits` and `selection-locked` (the rosters LOCK
  IN filled); the session countdowns are one record by kind in `matchSetupSlice`, with one
  action (`countdownChanged`) and one selector (`selectCountdownSeconds(kind)`; DEC-213); §5's
  `capture-state` is now
  published; `loading-progress` names the seven shared asset groups and the sprite sheet group
  family (`sprite-atlas:<asset id>`, one group per sheet; [14](14-persistence-and-resources.md) §14); `hud-state` is `{ player }` with no
  `spectatedLegendId` (sim mode's Follow moves only the camera; see the sim mode note above). The display types live in
  `bridge/catalogue.types.ts` and `bridge/hud.types.ts`; `bridge/` also gains `selectionRules.ts`,
  `matchSetupRules.ts`, `minimapRing.ts`, `legendNames.ts` and `opponentOf.ts`, and `assetsSlice`. The HUD data is in
  `hudSlice` (the Sprint 1 contract), `matchSlice.clock` is nullable, and `match-setup` resets the
  setup, HUD and match slices so a rematch shows no stale HUD.
- **HUD data.** `MatchBridge` publishes `match-clock` and `hud-state` every 6 ticks and
  `structure-state` and `capture-state` every 30, from `Match`'s tick. It joins the HUD player
  from the player's `EntitySnapshot` groups (health, maximum health, aether, level and XP live;
  05 §15, DEC-232); core's `Snapshot` has no `player` yet, so the slot list is empty and every
  other value `null` (DEC-17). It projects the structure and capture rosters from the
  `MapDefinition`. Level and XP come from the Legend's `EntitySnapshot.progression`; `xpToNext` is
  `null` at the level cap, where the XP ring is full (DEC-224). Aether comes from the Legend's
  `EntitySnapshot.aether` (DEC-230). Each structure tile takes the live health of the
  structure core built from its feature, bound once by `EntitySnapshot.mapFeatureId` in the
  snapshot before the first tick, and `current` 0 once that structure is gone from the snapshot
  (DEC-212, DEC-69). Wall segments and turrets have no structure entity yet
  ([07](07-structures-obstacles-and-destructibles.md) §13), so their health stays `null`. The one
  Wall tile, which also stands for the wall segments, sums the health of its members whose health
  is known, today its gates, and shows no data only while none is (DEC-214 (B)); a destroyed gate
  still marks it destroyed (DEC-108). Breakability on the strip is plan task GL-7. Each capture point
  takes its owner and progress from the zone that names its feature (`EntitySnapshot.mapFeatureId`,
  core's `MapFeatureLink`; PR #64, DEC-231), never from where the zone stands. One feature may
  back several entities (the Cathedral's zone and its gem structure), so the bridge indexes
  the snapshot by feature id through the group each roster reads: health for a tile, capture for
  a point (DEC-233); at most one entity of a feature carries each group, which core checks
  (`map-feature-groups-unique`, [15](15-diagnostics-and-runtime-testing.md) §3), and the bridge
  names the group by core's `FeatureKeyedGroup` (the snapshot's feature-keyed groups), so it reads
  by feature only a group that check covers (DEC-255, DEC-256). For either roster, the bridge re-sends each unchanged tile or point, and the
  last array while nothing in it changes, so the roster selectors return the same value
  (DEC-221 (3)); one `PublishedRoster` (`game/PublishedRoster.ts`) per roster holds the last array
  and that rule (DEC-222). Each other field becomes live when core publishes it: abilities
  (Phase 4, sprints 4.5 and 4.7, through `Snapshot.player`,
  [05](05-abilities-weapons-and-loadouts.md) §15).
- **HUD elements beyond §3's table.** `LevelBadge` (class emblem, XP ring, level), `WeaponPanel`
  (the weapon art at its manifest draw box, and the weapon-level bar, OQ-63), `GadgetBar` (the
  gadget slots, each with `<KeyGlyph>`), `UltimateChargeBar` and `ChargePips` (OQ-64),
  `StructureStrip`, `ObjectiveTracker` (with an allegiance flag, register CD-03) and
  `CrystalStatus`. `HealthBar` and `AetherBar` are one-line leaves over `ResourceBar`; no shield
  segment is drawn, because the snapshot carries no shield data; Phase 4, sprint 4.7 builds
  `HealthBar` on live Legend data as §3 designs it, shield segments included, though its task does
  not name them. `AbilityBar` places its slots at the frame's fixed positions (the ultimate, then
  abilities 1 to 3; the gadgets in `GadgetBar`), and the `default-action` prompt of
  [05](05-abilities-weapons-and-loadouts.md) §15 is not built: it belongs to Phase 4, sprint 4.7,
  whose `AbilityBar` reads 05 §15's slot list (`default-action` is its last slot, prompted on
  `<KeyGlyph action="interact" />`), though the sprint's task does not name it.
  `MatchClock` shows no phase label until `match-clock` carries the phase (Phase 3, sprint 3.5).
  `MinimapPanel` is a frame only: there is no `minimap-click` intent (the canvas handles a click)
  and no `minimapVisible` setting, and the canvas draws the minimap inside the HUD's ring
  ([06](06-map-and-minimap.md) §10). The `toggle-minimap` binding (M) hides and shows the minimap
  for the current match (see the note appended 2026-11-12 below); the persisted setting is a
  Phase 5, sprint 5.4 task (DEC-147; `INBOX.md` HC-Q19). Not built,
  because the frames do not draw them, each with the plan entry that schedules it: `Scoreboard`
  (named for Phase 3, sprint 3.5 in [the Phase 2 architecture
  plan](../plan/phase-2-architecture.md), with no task line yet), `Announcer` (Phase 2, sprint 2.8,
  and Phase 3, sprint 3.5), `DeveloperMenu` (v0 in Phase 1, sprint 1.5; complete in Phase 5,
  sprint 5.5) and `PerfOverlay` (v1 in Phase 1, sprint 1.5; v2 in Phase 5, sprint 5.5).
- **Styling and accessibility.** The selection screens are one 1920 × 1080 artboard scaled as a
  whole; the HUD is sized by its own unit `--hud-u`; both keep text at or above `--text-min`.
  The display switches (DEC-54, DEC-55) are built (`effectsRenderer` with the developer override
  `?dev=1&fx=css` or `fx=raster`; `contrastMode` written to `data-contrast` on `<html>` by
  `SessionController`). The in-game reduce-motion setting is saved but not yet applied to the
  page; only `prefers-reduced-motion` reaches CSS, except in View Details, which reads the setting
  itself (`data-reduce-motion` on its own root) until UE-03 applies it everywhere (INBOX HC-S3;
  specified as UE-03 in [the UI enhancements plan](../plan/ui-enhancements-plan.md)).
  **Appended 2026-11-20 (DEC-282 (5), `feat/match-start-countdown`):** UE-03, the `uiEnhancements`
  switch and UE-01 are built. `SettingsController` writes `data-reduce-motion` on `<html>`, and
  every reduced-motion rule has its `:root[data-reduce-motion]` twin (`ui/motionTokens.test.ts`
  checks); View Details' own reading is gone. `SessionController` writes `data-ui-enhancements`
  (`?dev=1&ui=` overrides it). UE-01 runs on the character select's and the match-start
  countdowns; the win/lose screen's countdown stays static. Their screen-reader line goes into the
  app's one polite live region, `ui/components/LiveRegion.tsx`, which `App` mounts outside the
  screen switch, so it is in the page before any countdown (DEC-282 (7)).
- **Character select, known gaps (2026-10-30).** Content has no description of a class's default
  ability, proficiency or specialty, or of a Legend's abilities, so View Details' rows show a
  label and a name only, and several Legends have no lore paragraph yet (register CD-41). View
  Details' icons are the panels' renditions, smaller than frame 145:2's, until new renditions exist
  (CD-40). While View Details is open its filter (`ui/components/modalKeyFilter.ts`) stops every
  key press and every press of a mouse button bound to an action; a `pause-menu` key or button
  closes the view, and a click still reaches the view's own buttons. The tests render in Node with
  no DOM (§8), so View Details' open path (the V press or the prompt click that opens it, the focus
  it keeps and gives back) runs in no test; a DOM test environment (jsdom or happy-dom) is a new
  development dependency, which needs the owner's approval (`INBOX.md` HC-Q23). The open and
  closed renders are tested (`ViewDetailsScreen`, and the class case in `ClassDetailsScreen`), and
  the focus helper is tested with the pause overlay. **Appended 2026-10-30:** the owner approved a
  page for such tests (DEC-111); `ClassSelectStep.viewDetails.test.tsx` runs in happy-dom and
  covers the V press, the prompt click, the focus on Esc Back and its return on close. A side
  button that closes the view no longer steps the browser's history (DEC-112).
- **Developer chrome and pause.** The developer flag is the `?dev=1` query only, because
  `settings.developer.menuEnabled` does not exist yet. The free camera, the overview, the explorer
  toolbar and the map legend start shown with it, or are shown by the hotkey of DEC-105
  (Cmd or Ctrl+Shift+F3) in any build (DEC-32; INBOX HC-F8). The same holds for the click that
  cuts a building's roof away with its "Restore roofs & overview" button (DEC-143). Normal play draws
  nothing over the canvas: a building's roof opens while the player's Legend stands inside it,
  and the minimap is player HUD, drawn whatever the developer flag; only the player's own
  minimap setting may hide it (DEC-143, DEC-147; [06](06-map-and-minimap.md) §10). The interim
  "Leave cathedral" control (register CD-22) is gone with the separate interior, so no
  `leave-interior` intent is planned (corrected 2026-11-02; the owner dropped the task, DEC-148).
  The pause key is read by the UI hook
  `usePauseMenuKey`, because a paused loop cannot read it, and `MatchState` pauses the match
  while an overlay is open (single player only; INBOX HC-Q8).
- **Developer hotkey, one-shot actions and the crash banner (2026-10-30).** The developer camera
  hotkey is built: `toggle-developer-camera` (Cmd+Shift+F3 and Ctrl+Shift+F3, both bound on every
  platform, the player's own first, as `SettingsController` publishes them; DEC-105, DEC-118)
  shows or hides the free camera, the overview, the explorer toolbar and the map legend in any
  build, so the "Developer chrome and pause" bullet above is out of date on the developer flag. It
  is a one-shot press: `MatchHost` matches it on the key press with exactly the chord's modifiers
  and runs it from a table of action to handler, today one entry (DEC-117). `clientActions` is
  still not built. A loop crash is interim: the session ends the match and the
  menu shows a banner for `match-crashed` (DEC-106); ADR 0025's report popup and `ErrorBoundary`
  replace it in build-plan step 12 (DEC-115, DEC-116). The design wording for these is pending in
  `INBOX.md` HC-T1 (T-196, T-202, T-209 to T-212). **Appended 2026-11-02:** step 12 replaced the
  banner with the crash popup and added the `ErrorBoundary` (the "Session" bullet above, §3), and
  the owner approved those rows (HC-T1, DEC-142), so §3, §6.1, §6.2, §9 and this note say it.
- **Abilities (`feat/ability-framework`, 2026-11-13; DEC-199, DEC-200, DEC-209; ADR 0026).**
  - **HUD slots are live.** `MatchBridge` fills `PlayerHudSnapshot.slots` from core's
    `Snapshot.player` ([05](05-abilities-weapons-and-loadouts.md) §15) and leaves out
    `default-action`. A slot also carries `aetherCost` (after status modifiers), which the bar
    does not show yet (`INBOX.md` HC-S12). `HudBlockReason` is core's `AbilityRejectReason`, no
    longer a copy, so it gains `unavailable` (an ability in the kit that is not built yet;
    HC-B5). The ultimate shows `not-charged` until its meter is full (the meter is built since
    `feat/vanguard-kit`, [05](05-abilities-weapons-and-loadouts.md) §18).
  - **"Not enough space" (`feat/sentinel-kit`, 2026-11-26; DEC-382, `INBOX.md` HC-Q113).** A
    slot whose reason is `no-room` (Berserk's grown body has no room) shows the reason's text as
    a small prompt above the slot while it holds. No other part of the HUD shows that reason; the
    cooldown fill, the aether bar and the meter show the others. `AbilitySlot`'s
    `PROMPTED_REASONS` lists the prompted reasons, and the text is in `ui/strings.ts`
    (`hud.blockedBy`). The slot's accessible name already carries the reason, so the prompt is
    hidden from screen readers.
  - **Fury's dash (`feat/vanguard-kit`, 2026-11-16; DEC-270).** The `InputAction` `granted`
    (Q, label "Fury dash"; Space always jumps, DEC-420 (7)) casts the status-granted slot.
    `game/AbilityCasts.ts` casts it at once in both cast modes and never selects it for aiming
    (core ignores the aim and aims it from the Legend's heading). It knows this from the ability
    in the slot, not the slot:
    `AbilityDisplay.usesAim` is `false` (DEC-283 (8)), and such a cast needs no pointer point (the
    Legend's own position goes out when the pointer has had none, as a plain `{ x, y }`). One path
    is bound to the slot: `granted` has no HUD slot to select, so an ability there that does use
    the aim casts at the pointer even in aim-then-click. `MatchBridge` leaves the slot
    out of `PlayerHudSnapshot.slots`, as it does `default-action` (`HudSlotId` excludes both),
    so the HUD draws no slot for it; it publishes the granted ability's id as
    `PlayerHudSnapshot.grantedAbilityId`, and `GrantedPrompt` (above the `AbilityBar`) shows
    the bound key and the ability's name while it is set (DEC-283 (7)). The aim overlay draws
    nothing for the `hit` shape.
  - **Two cast modes.** `settings.gameplay.castMode` (`'quick' | 'aim-then-click'`, quick by
    default) is on a new Gameplay tab of `SettingsScreen` (`selectGameplay`); a save without it
    loads with the default. `game/AbilityCasts.ts` turns the slot keys into `cast-ability`:
    quick casts at the pointer at once; aim-then-click selects the slot, and the next main-button
    press casts at the click and is no basic attack (DEC-200, DEC-209 (3)). `MatchHost` passes
    the setting to `Match.setCastMode`.
  - **Bridge messages beyond §5's sketch.** `aiming-slot { slot }` goes out the moment the
    selection changes, not with the throttled `hud-state`, because the Esc key reads it at
    keydown; it lands in `hudSlice.aimingSlot` (`selectAimingSlot`; the bar highlights that
    slot). While a slot is selected and no overlay is open, `usePauseMenuKey` sends the intent
    `cancel-aim` instead of opening the pause menu (or, in an online Duel, the leave
    confirmation) (DEC-200); `MatchHost` calls
    `Match.cancelAim`, and a pause also drops the selection.
  - **Range overlay.** `game/views/AimOverlayView.ts` draws the selected ability's area from
    each effect step's area in the display data (`AbilityDisplay.steps`), one painter per shape
    kind (`aimShapePainters.ts`). A caster-centred ability shows its circle on the caster; a
    dash shows its path toward the pointer, cut where the dash would stop, and its end circle.
    `game/AimTargeting.ts` builds what the view draws each frame: the selected ability, aimed from
    where the player's Legend is drawn (its interpolated position), with each dash's reach from
    the `MatchDeps.dashReach` port (`Simulation.dashReach` locally; absent in a Duel), so the view
    never calls the simulation. `DisplayCatalogue`, `MatchRequest` and `MatchDeps` gained
    `abilities` for it.
  - **Kit rows.** The Legend step and View Details show the Legend's ultimate, then abilities 1
    to 3, with name, description, cost and cooldown from content (`game/content/kitRows.ts`, the
    kit from core's `kitOf`; `ui/components/InfoPanelKit.tsx`; DEC-199). This closes the "Character select, known gaps"
    bullet's missing descriptions for a Legend's abilities. Spec `detailNames` ability rows are
    no longer read by the client (`INBOX.md` HC-Q52). No check in a browser yet: the panels'
    ability bands changed size, so a long description may wrap tight.
- **More one-shot actions (2026-11-12).** The table in `MatchHost` now also holds
  `camera-zoom-in` and `camera-zoom-out` (one `KEY_ZOOM_STEP` through the wheel's `zoomBy` and its
  limits) and `toggle-minimap` (`MatchViewControls.toggleMiniMap`: the canvas minimap and the HUD
  ring hide, no click reaches a hidden minimap; the state reaches the UI by the
  `minimap-visibility` event into `viewSlice`; not persisted, an owner question in `INBOX.md`).
  Still bound but unhandled: `toggle-perf-overlay` (no overlay exists), `sprint`, `interact`,
  `turret-toggle-control`, `turret-switch-ammo` (`INBOX.md`). `toggle-developer-menu` is handled
  since the developer menu (#107): F1 opens it once `?dev=1` enabled it.
- **The `hud` settings group (2026-11-27, DEC-410).** `settingsSlice.hud` exists with one field,
  `shouldShowEveryHit` (W5c: show the damage number of every hit, not only the player's). It is
  persisted (14 §13 and §14: an optional group, no version bump). The settings screen has no HUD tab, so
  the toggle sits on the Video tab. `minimapVisible` is not in the group yet (the bullet above).
  `Match` reads the group through `SettingsController.current`, which the match factories pass in.
  The factories also pass `isReducedMotion`: the Reduce motion setting or the system's
  `prefers-reduced-motion` (§7), so the badges stop moving under either.

- **Jump (2026-11-27, DEC-390).** `InputAction` (`bridge/Binding.types.ts`) also has `jump`
  (Space, held), which the §6.1 table predates. `InputMapper` reports it as `InputIntent.isJumping`, and `PlayerCommands` sends
  the `jump` command only when the held state changes. `KeyboardDevice` ignores a key pressed
  inside an open modal dialog ([09](09-hardware-abstraction.md) §11). The label is `Jump` in
  `ui/strings.ts`.

## Related

- [08-game-engine.md](08-game-engine.md) and [09-hardware-abstraction.md](09-hardware-abstraction.md): `Match`, `GameCanvas`, devices, `InputSnapshot`, the mapping pipeline.
- [11-game-ai.md](11-game-ai.md) and [12-game-story-and-match-director.md](12-game-story-and-match-director.md): `PlayerController`, the `intent` command, sim mode, `MatchBridge`, announcements.
- [14-persistence-and-resources.md](14-persistence-and-resources.md) and [15-diagnostics-and-runtime-testing.md](15-diagnostics-and-runtime-testing.md): settings DTOs, loading progress, what the overlays expose.
- [../reference/game-design/09-controls.md](../reference/game-design/09-controls.md), [11-mvp-scope.md](../reference/game-design/11-mvp-scope.md) and [../reference/suggestions/mechanics-ideas.md](../reference/suggestions/mechanics-ideas.md): the source rules, the boot-menu structure, the developer menu list.
- [../plan/phase-5-meta-ui-and-persistence.md](../plan/phase-5-meta-ui-and-persistence.md): the sprints that build this.
- Research: [persistence B1, B2, C2](../research/persistence-input-diagnostics-research.md#b1-platform-facts).
