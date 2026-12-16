import { Uniwind } from "uniwind";
import { create } from "zustand";

import {
  getStoredThemePreference,
  setStoredThemePreference,
} from "./theme.storage";
import { DEFAULT_THEME_PREFERENCE, type ThemePreference } from "./theme.types";

const applyThemePreference = (preference: ThemePreference) => {
  Uniwind.setTheme(preference);
};

type ThemePreferenceState = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
};

export const useThemePreferenceStore = create<ThemePreferenceState>((set) => ({
  preference: DEFAULT_THEME_PREFERENCE,
  setPreference: (preference) => {
    applyThemePreference(preference);
    setStoredThemePreference(preference);
    set({ preference });
  },
}));

/**
 * Synchronously restores the persisted preference and applies it to Uniwind.
 * Call this at module scope in the root layout, before the first screen renders.
 */
export const restoreThemePreference = (): ThemePreference => {
  const preference = getStoredThemePreference();

  applyThemePreference(preference);
  useThemePreferenceStore.setState({ preference });

  return preference;
};

export const useThemePreference = () => {
  const preference = useThemePreferenceStore((state) => state.preference);
  const setPreference = useThemePreferenceStore((state) => state.setPreference);

  return { preference, setPreference };
};
