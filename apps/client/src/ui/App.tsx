import type { ComponentType, ReactElement, ReactNode } from 'react';

import type { MenuRoute, SessionPhase } from '../bridge/events';
import { useAppSelector } from '../bridge/hooks';
import { sessionSlice } from '../bridge/slices/sessionSlice';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LiveRegion } from './components/LiveRegion';
import { PlaceholderScreen } from './components/PlaceholderScreen';
import { AboutScreen } from './screens/AboutScreen';
import { CharacterSelectScreen } from './screens/CharacterSelectScreen';
import { DuelNameScreen } from './screens/DuelNameScreen';
import { DuelQueueScreen } from './screens/DuelQueueScreen';
import { DuelVersusScreen } from './screens/DuelVersusScreen';
import { CrashReportNotice } from './screens/CrashReportNotice';
import { LoadoutScreen } from './screens/LoadoutScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { MatchScreen } from './screens/MatchScreen';
import { PersistenceNotice } from './screens/PersistenceNotice';
import { ProfileScreen } from './screens/ProfileScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import type { ScreenProps } from './screens/screen.types';
import { SelectTimeoutNotice } from './screens/SelectTimeoutNotice';
import { SettingsScreen } from './screens/SettingsScreen';

/** Session phase → screen: the one place a screen is registered (architecture 02 §9). */
const PHASE_SCREENS: Readonly<Record<Exclude<SessionPhase, 'menu'>, ComponentType<ScreenProps>>> = {
  boot: PlaceholderScreen,
  loading: PlaceholderScreen,
  'character-select': CharacterSelectScreen,
  'pre-launch': PlaceholderScreen,
  'match-loading': PlaceholderScreen,
  match: MatchScreen,
  results: ResultsScreen,
};

/** Menu route → screen, for the `menu` phase. */
const MENU_SCREENS: Readonly<Record<MenuRoute, ComponentType<ScreenProps>>> = {
  home: MainMenuScreen,
  loadouts: LoadoutScreen,
  profile: ProfileScreen,
  settings: SettingsScreen,
  about: AboutScreen,
  'duel-name': DuelNameScreen,
  'duel-queue': DuelQueueScreen,
  'duel-versus': DuelVersusScreen,
};

/**
 * Shows the screen for the current session phase and menu route, inside the one `ErrorBoundary`
 * (keyed by phase and route, ADR 0025 §5). Outside the boundary it mounts the crash popup (every
 * phase) and, through the `menu` phase, the select-timeout popup (DEC-102), above every menu route
 * so a dismissal holds across them. In every phase but `match` it mounts the persistence notice
 * (DEC-447), so the player sees "progress will not be saved" before and between matches, not
 * over the HUD. Everything sits inside the app's one polite `LiveRegion` (DEC-282 (7)), which is
 * mounted once, outside the screen switch, so it is in the page before any screen says a line
 * into it.
 */
export function App({ viewport }: { readonly viewport?: ReactNode }): ReactElement {
  const phase = useAppSelector(sessionSlice.selectors.selectSessionPhase);
  const route = useAppSelector(sessionSlice.selectors.selectMenuRoute);
  const Screen = phase === 'menu' ? MENU_SCREENS[route] : PHASE_SCREENS[phase];
  const screen = phase === 'menu' ? `menu.${route}` : phase;
  return (
    <LiveRegion>
      <ErrorBoundary key={screen} screen={screen}>
        <Screen viewport={viewport} />
      </ErrorBoundary>
      {phase === 'menu' && <SelectTimeoutNotice />}
      {phase !== 'match' && <PersistenceNotice />}
      <CrashReportNotice />
    </LiveRegion>
  );
}
