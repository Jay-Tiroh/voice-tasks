import { Uniwind, useUniwind } from "uniwind";
import { create } from "zustand";

import {
  getColorThemeTokens,
  toColorThemeCSSVariables,
  type ColorThemeMode,
} from "./theme.palettes";
import {
  getStoredColorTheme,
  getStoredThemePreference,
  setStoredColorTheme,
  setStoredThemePreference,
} from "./theme.storage";
import {
  DEFAULT_COLOR_THEME,
  DEFAULT_THEME_PREFERENCE,
  type ColorThemeId,
  type ThemePreference,
} from "./theme.types";

const applyThemePreference = (preference: ThemePreference) => {
  Uniwind.setTheme(preference);
};

const applyColorThemeToMode = (
  colorTheme: ColorThemeId,
  mode: ColorThemeMode,
) => {
  const tokens = getColorThemeTokens(colorTheme, mode);

  Uniwind.updateCSSVariables(mode, toColorThemeCSSVariables(tokens));
};

const applyColorTheme = (colorTheme: ColorThemeId) => {
  applyColorThemeToMode(colorTheme, "light");
  applyColorThemeToMode(colorTheme, "dark");
};

type ThemePreferenceState = {
  preference: ThemePreference;
  colorTheme: ColorThemeId;
  setPreference: (preference: ThemePreference) => void;
  setColorTheme: (colorTheme: ColorThemeId) => void;
  resetColorTheme: () => void;
};

export const useThemePreferenceStore = create<ThemePreferenceState>((set) => ({
  preference: DEFAULT_THEME_PREFERENCE,
  colorTheme: DEFAULT_COLOR_THEME,
  setPreference: (preference) => {
    applyThemePreference(preference);
    setStoredThemePreference(preference);
    set({ preference });
  },
  setColorTheme: (colorTheme) => {
    applyColorTheme(colorTheme);
    setStoredColorTheme(colorTheme);
    set({ colorTheme });
  },
  resetColorTheme: () => {
    applyColorTheme(DEFAULT_COLOR_THEME);
    setStoredColorTheme(DEFAULT_COLOR_THEME);
    set({ colorTheme: DEFAULT_COLOR_THEME });
  },
}));

/**
 * Synchronously restores and applies the persisted light/dark preference and
 * colour theme. Call this before the first render on native so the saved theme
 * is in place without a flash of the default palette.
 */
export const restoreThemePreference = (): ThemePreference => {
  const preference = getStoredThemePreference();
  const colorTheme = getStoredColorTheme();

  applyColorTheme(colorTheme);
  applyThemePreference(preference);
  useThemePreferenceStore.setState({ preference, colorTheme });

  return preference;
};

export const useThemePreference = () => {
  const preference = useThemePreferenceStore((state) => state.preference);
  const setPreference = useThemePreferenceStore((state) => state.setPreference);

  return { preference, setPreference };
};

export const useColorTheme = () => {
  const colorTheme = useThemePreferenceStore((state) => state.colorTheme);
  const setColorTheme = useThemePreferenceStore((state) => state.setColorTheme);

  return { colorTheme, setColorTheme };
};

export const useResolvedThemeMode = (): ColorThemeMode => {
  const { theme } = useUniwind();

  return theme === "dark" ? "dark" : "light";
};
