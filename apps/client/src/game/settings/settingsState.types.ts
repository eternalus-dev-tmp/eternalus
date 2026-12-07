import type { UiIntent } from '../../bridge/events';
import type { SettingsSliceState } from '../../bridge/slices/settingsSlice';
import type { SavedBinding } from '../input/keybindings';

/** The UI intents that change settings. */
export type SettingsIntent = Extract<
  UiIntent,
  { readonly kind: 'update-binding' | 'reset-bindings' | 'update-settings' }
>;

/**
 * Settings as storage returns them: bindings still carry plain-string actions, and a save from
 * before the `gameplay` or the `hud` group has none (DEC-125).
 */
export type SavedSettings = Omit<SettingsSliceState, 'bindings' | 'gameplay' | 'hud'> & {
  readonly bindings: readonly SavedBinding[];
  /** Absent in a save written before the cast mode existed (DEC-125). */
  readonly gameplay?: SettingsSliceState['gameplay'];
  readonly hud?: SettingsSliceState['hud'];
};
