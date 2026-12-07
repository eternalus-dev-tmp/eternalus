import type { InputAction } from '../bridge/Binding.types';
import type { DetailSlot, RoleRatingAxis } from '../bridge/catalogue.types';
import type { MatchVerdict } from '../bridge/domain.types';
import type {
  MenuRoute,
  PersistenceFailureKind,
  SessionPhase,
  SessionReason,
} from '../bridge/events';
import type { HudAllegiance, HudBlockReason } from '../bridge/hud.types';
import type { DuelScoreSide, ResultsStatus } from '../bridge/selectors/selectResultsView';

/**
 * Banner text per `session.reason`: every `SessionReason` but the popup ones has one (a missing
 * reason is a compile error); `select-timeout` shows `selectTimeoutPopup` instead (DEC-102), and
 * `match-crashed` and `screen-crashed` show `crashReportPopup` (DEC-106, DEC-124). The store holds
 * the reason as a string, so an unknown one shows no banner.
 */
const REASON_BANNERS: Readonly<Record<string, string>> = {
  cancelled: 'Match cancelled.',
  'match-failed': 'Match could not start.',
  'load-failed': 'Loading failed.',
  'duel-unavailable': 'Connection to the Duel server was lost.',
} satisfies Record<
  Exclude<SessionReason, 'select-timeout' | 'match-crashed' | 'screen-crashed'>,
  string
>;

/**
 * The save notice line per storage failure kind, the `detail` of `persistence-status`
 * (architecture 14 §10). Any other kind (`unavailable`, an unknown failure) shows
 * `persistence.degraded`. The keys are `PersistenceFailureKind`s, so a wrong key is a compile
 * error (DEC-485).
 */
const PERSISTENCE_CAUSE_LINES: Readonly<Partial<Record<PersistenceFailureKind, string>>> = {
  // DEC-471 (owner, HC-Q164 answer B): 14 §10's texts, with a capital first letter as in DEC-447.
  version: 'Newer data found; update the game',
  blocked: 'Close other tabs and reload',
};

/** A value not known yet, e.g. before the first publish (CD-13, DEC-17). */
const NO_DATA_YET = 'No data yet';

/**
 * UI labels (architecture 13 §1). Game names (classes, the profile screen's "Chronicle") come
 * from content through the store, never from here.
 */
export const STRINGS = {
  gameTitle: 'Eternalus',
  back: 'Back',
  menu: {
    navLabel: 'Main menu',
    startMatch: 'Start match',
    duelOnline: 'Duel online',
    loadouts: 'Loadouts',
    settings: 'Settings',
    about: 'About / credits',
  },
  reasonBanners: REASON_BANNERS,
  /** The popup over the home screen when the select countdown ended before LOCK IN (DEC-102). */
  selectTimeoutPopup: {
    // DEC-102: the owner's title and text, word for word.
    title: 'Failed to Choose Legend',
    text: 'The countdown ended before you locked in a Legend. You have been returned to the lobby.',
    // Recommendation: the review page's preview of the one close control, not the owner's words
    // (DEC-102).
    close: 'Continue',
  },
  /**
   * The crash popup over the menu after a crash (DEC-106, ADR 0025 §5): it replaces the old
   * `match-crashed` banner and opens for `match-crashed` and `screen-crashed`.
   */
  crashReportPopup: {
    // DEC-106: the build plan's message, kept by the owner.
    matchMessage: 'The match stopped because of an error.',
    // DEC-124 (b): the owner's text for a screen crash outside a match.
    screenMessage: 'The screen stopped because of an error.',
    // DEC-106: the review page's note prompt and buttons, unchanged by the owner.
    notePrompt: 'What were you doing when it happened? (optional)',
    saveNote: 'Save note and return to menu',
    returnToMenu: 'Return to menu',
    // DEC-124 (c): the owner's text and the button for a report that could not be saved.
    copyMessage: 'The report could not be saved. Copy it and send it to the team.',
    copyReport: 'Copy report',
    // DEC-140 (owner, 2026-11-02; INBOX HC-Q30 item 3): the owner's text for a saved report whose
    // note write failed.
    noteNotSavedMessage:
      'The report was saved, but the note was not. Copy the note and send it to the team via the shared Discord channel.',
    // DEC-140 (owner, 2026-11-02; INBOX HC-Q30 item 1): the owner's text while the note is written.
    saving: 'Saving the note and report...',
    // DEC-140 (owner, 2026-11-02; INBOX HC-Q30 item 2): approved as built.
    saved: (file: string): string => `The report was saved as ${file}.`,
    reportLabel: 'Report text',
  },
  /** The notice for storage that fell back to memory (DEC-447, architecture 14 §10). */
  persistence: {
    // DEC-447 (owner, HC-Q145 answer B): the owner's text.
    degraded: 'Your progress will not be saved this session',
    byCause: PERSISTENCE_CAUSE_LINES,
  },
  comingSoon: 'Coming in sprint 2.',
  about: {
    title: 'About / credits',
    credits: 'Eternalus is a COMP 7003 team project.',
    /** Heading of the art and font credits generated from the asset manifest. */
    assetCreditsTitle: 'Art and fonts',
    /** Summary of each credit's licence text and file list. */
    creditDetails: 'Licence text and files',
    licencesTitle: 'Software licences',
    licences: ['React (MIT)', 'Redux Toolkit (MIT)', 'React Redux (MIT)', 'Vite (MIT)'],
  },
  loadouts: {
    title: 'Loadouts',
    classGroup: 'Class',
    /** The Legend (sub-class, DEC-49) a loadout is saved for (DEC-354 (1)). */
    legendGroup: 'Legend',
    weaponGroup: 'Primary weapon',
    /** Shown when content has not published the weapons the picked Legend may take. */
    weaponsUnavailable: 'The weapons of this Legend are not available yet.',
    /** Auto-build replaced a saved weapon that broke the loadout rules (08 "Saved to the profile"). */
    repaired: 'The saved weapon is no longer available, so auto-build replaced it.',
    /** Fills every slot with the Legend's defaults (08 "Pre-game configuration and auto-build"). */
    autoBuild: 'Auto-build',
    save: 'Save loadout',
    pendingTitle: 'Coming with their content',
    pendingNote: 'Not available yet',
    /** The slots of 08 "Loadout slots" that wait for their content (abilities, artifacts), in slot order. */
    pendingSlots: [
      'Secondary weapon',
      'Passive',
      'Artifact 1',
      'Artifact 2',
      'Ability 1',
      'Ability 2',
      'Ability 3',
      'Ultimate',
    ],
  },
  profile: { history: 'Match history and achievements appear here.' },
  duelName: {
    title: 'Duel online',
    nameLabel: 'Your name',
    find: 'Find opponent',
    back: 'Back',
    /** The name the field starts with. */
    defaultName: 'Player',
  },
  duelVersus: {
    title: 'Duel online',
    versus: 'VS',
    matchFound: (own: string, opponent: string): string =>
      `Match found: ${own} VS ${opponent}. The match starts in a moment.`,
  },
  duelQueue: {
    title: 'Duel online',
    searching: 'Searching for an opponent…',
    explanation:
      'You are in the Duel queue. We are looking for an opponent; this usually takes a moment.',
    waitedLabel: 'Time in queue',
    cancel: 'Cancel',
  },
  /**
   * The win/lose screen, wording kept as built (DEC-134 (1)); its verdict line is core content
   * (`selectVerdictLine`, DEC-83).
   */
  results: {
    /**
     * The banner without a verdict: a Duel the other player left, or no result (results follow
     * `match-ended` or `duel-ended`, so only a bug shows that).
     */
    title: 'Match results',
    /** The banner per verdict: the owner's "VICTORY or DEFEAT" (2026-10-27); a draw (DEC-77). */
    verdicts: { victory: 'VICTORY', defeat: 'DEFEAT', draw: 'DRAW' } satisfies Record<
      MatchVerdict,
      string
    >,
    /**
     * The status line when there is no verdict line from content: an online Duel the other player
     * left (ADR 0016), or no result (results follow `match-ended` or `duel-ended`, so only a bug
     * shows that).
     */
    statuses: {
      'opponent-left': 'Opponent left.',
      'no-result': 'No result recorded.',
    } satisfies Record<Exclude<ResultsStatus['kind'], 'verdict-line'>, string>,
    /** The ended match's length, `mm:ss` (`selectMatchDurationText`). */
    duration: (time: string): string => `Match length ${time}`,
    countdownLabel: 'Time left before the main menu',
    /** An ended Duel's final kill score, the player's own side first (SCRUM-449). */
    duelScore: (own: DuelScoreSide, opponent: DuelScoreSide): string =>
      `${own.name} ${String(own.kills)} – ${opponent.name} ${String(opponent.kills)}`,
    // DEC-78: "A Continue control skips the wait."
    continue: 'Continue',
    playAgain: 'Play again',
    mainMenu: 'Main menu',
  },
  placeholder: {
    body: 'This screen is being built.',
    phases: {
      boot: 'Starting',
      menu: 'Menu',
      loading: 'Loading',
      'character-select': 'Character select',
      'pre-launch': 'Pre-launch',
      'match-loading': 'Loading match',
      match: 'Match',
      results: 'Results',
    } satisfies Record<SessionPhase, string>,
    routes: {
      home: 'Home',
      loadouts: 'Loadouts',
      profile: 'Profile',
      settings: 'Settings',
      about: 'About',
      'duel-name': 'Duel name',
      'duel-queue': 'Duel queue',
      'duel-versus': 'Duel versus',
    } satisfies Record<MenuRoute, string>,
  },
  /**
   * UE-01: the polite line both countdowns say at 10 and 5 s (the character select's and the
   * pre-match overlay's), while the `countdown-urgency` enhancement is on.
   */
  countdownAlert: (seconds: number): string => `${String(seconds)} seconds left`,
  /** Shown where an action has no binding (`KeyGlyph`, the settings list). */
  unbound: '—',
  /** A value not known yet: a HUD slot's or structure's state (CD-13, DEC-17). */
  noDataYet: NO_DATA_YET,
  /** The name of the image that stands in for a meter without a value: "<label>: No data yet" (CD-13). */
  noDataFor: (label: string): string => `${label}: ${NO_DATA_YET}`,
  settings: {
    title: 'Settings',
    tablist: 'Settings sections',
    tabs: { controls: 'Controls', audio: 'Audio', video: 'Video', accessibility: 'Accessibility' },
    listening: 'Press a key or mouse button…',
    confirm: 'Enter to save, Esc to cancel',
    conflict: (chord: string, owner: string) => `${chord} is already bound to ${owner}.`,
    save: 'Save',
    swap: 'Swap',
    replace: 'Replace',
    cancel: 'Cancel',
    reset: 'Reset',
    resetLabel: (action: string) => `Reset ${action} to default`,
    resetAll: 'Reset all to defaults',
    volume: { master: 'Master volume', music: 'Music volume', effects: 'Effects volume' },
    fullscreen: 'Fullscreen',
    renderScale: 'Render scale',
    reduceMotion: 'Reduce motion',
    colourBlindMode: 'Colour-blind mode',
    showEveryHit: 'Damage numbers for every hit',
  },
  /**
   * The confirmation before leaving an online Duel: leaving forfeits (DEC-250 (4)), the opponent
   * wins (DEC-251), the server keeps running the match.
   */
  duelLeave: {
    title: 'Leave the Duel?',
    text: 'If you leave, you forfeit the match and your opponent wins. The match does not pause.',
    stay: 'Stay',
    leave: 'Leave',
  },
  /** The developer menu (13 §4; `?dev=1` only). */
  developerMenu: {
    title: 'Developer menu',
    spawnMobs: 'Spawn mobs',
    team: 'Team',
    mob: 'Mob',
    count: 'Count',
    origin: 'Origin',
    spawn: 'Spawn',
    legends: 'Legends',
    legendClass: 'Class',
    add: 'Add',
    legendToRemove: 'Legend to remove',
    removeLegend: 'Remove Legend',
    removeEntity: 'Remove entity',
    entityId: 'Entity id',
    remove: 'Remove',
    simMode: 'Sim mode',
    legendId: 'Legend id',
    removeHuman: 'Remove human',
    bot: 'Bot',
    botGamePicks: 'Game picks',
    botLaner: 'Lane bot',
    botRover: 'Rover',
    takeControl: 'Take control',
    follow: 'Follow',
    followNone: 'None',
    followAway: 'not in the match now',
  },
  pause: { title: 'Paused', resume: 'Resume', settings: 'Settings', leave: 'Leave match' },
  /** The match viewport; the explorer labels show only with the developer flag (13 §4, DEC-32). */
  viewport: {
    canvas: 'Battlefield',
    explorer: {
      canvas: 'Drag to explore, scroll to zoom, click a building to toggle its roof',
      hint: 'Drag to explore · Scroll to zoom · Click a building to toggle its roof',
      overview: 'World overview',
      restoreRoofs: 'Restore roofs & overview',
      /** Team names are content (`DisplayCatalogue.teamNames`, passed by `main.tsx`). */
      legend: {
        stronghold: (teamName: string): string => `${teamName} stronghold`,
        camps: 'Neutral camps',
      },
    },
  },
  /** Both selection steps (62:125, 62:70, 58:271). Class, Legend and ability names are content. */
  characterSelect: {
    bannerTitle: 'Legend Selection',
    /** The locked view's line naming the weapon the player spawns with (SCRUM-31, 08). */
    weaponLine: (weaponName: string): string => `Weapon: ${weaponName}`,
    chooseClass: 'Choose Your Class',
    selectClass: 'Select Class',
    selectClassHint: 'Choose a class first.',
    classDetailsHeader: 'Default ability / Weapon Proficiency / Specialty',
    classAlternateDetailsHeader: 'Signature / Proficiency / Specialty',
    /** DEC-65: the Ultimate on top, then abilities 1 to 3. */
    legendDetailsHeader: 'Ultimate / Abilities',
    legendsHeader: 'Legends',
    legendsPending: 'Legends to come',
    legendBreadcrumb: (classDisplayName: string): string =>
      `${classDisplayName} > Choose Your Legend`,
    viewDetails: 'View Details',
    /**
     * View Details' row labels (DEC-65, DEC-103): the class rows as the Figma's View Details
     * Example draws them (145:2: 148:179 …), the Legend's Ultimate as the owner names it (DEC-65).
     */
    detailLabels: {
      signature: 'Default ability',
      proficiency: 'Weapon Proficiency',
      specialty: 'Specialty',
      ultimate: 'Ultimate',
      // Recommendation: "Ability n". The owner names the rows "abilities 1, 2, and 3" (DEC-65) but
      // gives them no labels.
      'ability-1': 'Ability 1',
      'ability-2': 'Ability 2',
      'ability-3': 'Ability 3',
    } satisfies Record<DetailSlot, string>,
    previousClass: 'Previous class',
    nextClass: 'Next class',
    // Cinzel draws lower case as small capitals (58:276, 58:326).
    lockIn: 'lock in',
    lockInHint: 'Choose a Legend to lock in.',
    back: 'back',
    allyCount: (count: number): string => (count === 1 ? '1 Ally' : `${String(count)} Allies`),
    locked: 'Locked',
    /** A locked class card's only text, in place of its name (DEC-59, DEC-104). */
    comingSoon: 'Coming Soon...',
    missingName: '—',
    ratingAxes: {
      damage: 'Damage',
      support: 'Support',
      control: 'Control',
    } satisfies Record<RoleRatingAxis, string>,
    /** Two spaces and U+00B7 each side (57:35, 72:749). */
    detailLine: (left: string, right: string): string => `${left}  ·  ${right}`,
    countdownLabel: 'Time left to choose',
    rosterLabel: (team: string): string => `${team} team`,
    teamBadge: (team: string): string => `You are on the ${team} team`,
    you: 'You',
    /** A roster tile's name: who, then their class once known ("You, Magus"). */
    allyTile: (who: string, className: string | null): string =>
      className === null ? who : `${who}, ${className}`,
  },
  /** The opponent's dropped connection is held for the reconnect window (DEC-297 (1)). */
  duelOpponent: {
    lostConnection: 'Your opponent lost connection. Waiting for them to come back…',
    secondsLeft: 'Seconds left to reconnect',
    seconds: (seconds: number): string => `${String(seconds)} s`,
  },
  /** The match HUD (62:231); slot names reuse `ACTION_LABELS`, gameplay names are content. */
  hud: {
    label: 'Match HUD',
    duelScore: 'Duel score',
    /** "3 - 1" with the target beside it: "first to 10". */
    duelFirstTo: (target: number): string => `first to ${String(target)}`,
    /** While a dropped Duel connection is being restored (the owner's words, DEC-349). */
    duelReconnecting: 'Reconnecting...',
    matchCountdown: 'Match start',
    countdownStart: 'START',
    health: 'Health',
    aether: 'Aether',
    level: 'Level',
    ultimateCharge: 'Ultimate charge',
    ultimatePips: 'Ultimate charges',
    weaponLevel: 'Weapon level',
    matchClock: 'Match time',
    alliedStructures: 'Your structures',
    enemyStructures: 'Enemy structures',
    objectives: 'Capture points',
    captureProgress: 'Capture progress',
    noData: '—',
    emptySlot: 'empty',
    /** A structure tile's state once its structure is destroyed (DEC-69). */
    destroyed: 'destroyed',
    ready: 'ready',
    notReady: 'not ready',
    /** Objective shield letters in lane order (65:620, 65:613, 65:617); past the end, `index + 1`. */
    objectiveLetters: ['A', 'B', 'C', 'D', 'E'],
    meterValue: (current: number, max: number): string => `${String(current)} of ${String(max)}`,
    levelValue: (level: number, percent: number): string =>
      `Level ${String(level)}, ${String(percent)}% to the next`,
    slot: (action: string, name: string | null, state: string): string =>
      `${action}${name === null ? '' : `: ${name}`}, ${state}`,
    structure: (name: string, state: string): string => `${name}, ${state}`,
    objective: (label: string, kind: string, holder: string): string =>
      `${kind} ${label}, ${holder}`,
    allegiance: {
      ours: 'held by your team',
      theirs: 'held by the enemy',
      neutral: 'not captured',
    } satisfies Record<HudAllegiance, string>,
    blockedBy: {
      'empty-slot': 'Empty slot',
      dead: 'Defeated',
      'on-cooldown': 'Cooling down',
      'not-enough-aether': 'Not enough aether',
      'not-charged': 'Not charged',
      casting: 'Casting',
      'cannot-cast': 'Cannot cast',
      'no-target': 'No target',
      restricted: 'Restricted',
    } satisfies Record<HudBlockReason, string>,
  },
} as const;

/** What the settings screen calls each action. A missing action is a compile error. */
export const ACTION_LABELS: Readonly<Record<InputAction, string>> = {
  'move-up': 'Move up',
  'move-down': 'Move down',
  'move-left': 'Move left',
  'move-right': 'Move right',
  jump: 'Jump',
  attack: 'Attack',
  'ability-1': 'Ability 1',
  'ability-2': 'Ability 2',
  'ability-3': 'Ability 3',
  'ability-4': 'Ultimate',
  'gadget-1': 'Gadget 1',
  'gadget-2': 'Gadget 2',
  sprint: 'Sprint',
  interact: 'Interact',
  'turret-toggle-control': 'Turret: take or leave control',
  'turret-switch-ammo': 'Turret: switch ammo',
  'camera-zoom-in': 'Zoom in',
  'camera-zoom-out': 'Zoom out',
  'toggle-minimap': 'Toggle minimap',
  'pause-menu': 'Pause menu',
  'view-details': 'View Details',
  'toggle-developer-menu': 'Developer menu',
  'toggle-perf-overlay': 'Performance overlay',
  'toggle-developer-camera': 'Developer camera tools',
};

/** Names of `MouseEvent.button` 0–4 as a captured chord shows them. */
export const MOUSE_BUTTON_LABELS: readonly string[] = ['LMB', 'MMB', 'RMB', 'Mouse 4', 'Mouse 5'];

/** `KeyboardEvent.key` values whose label is not the key itself upper-cased. */
export const KEY_LABELS: Readonly<Record<string, string>> = {
  ' ': 'Space',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Escape: 'Esc',
};
