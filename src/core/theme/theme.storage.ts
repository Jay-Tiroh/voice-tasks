import { mmkv } from "@/core/storage/mmkv";

import {
  DEFAULT_COLOR_THEME,
  DEFAULT_THEME_PREFERENCE,
  isColorTheme,
  isThemePreference,
  type ColorThemeId,
  type ThemePreference,
} from "./theme.types";

const STORAGE_KEY = "theme-preference";
const COLOR_THEME_STORAGE_KEY = "color-theme";

export const getStoredThemePreference = (): ThemePreference => {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_PREFERENCE;
  }

  const value = mmkv.getString(STORAGE_KEY);

  return isThemePreference(value) ? value : DEFAULT_THEME_PREFERENCE;
};

export const setStoredThemePreference = (preference: ThemePreference) => {
  if (typeof window === "undefined") {
    return;
  }

  mmkv.set(STORAGE_KEY, preference);
};

export const getStoredColorTheme = (): ColorThemeId => {
  if (typeof window === "undefined") {
    return DEFAULT_COLOR_THEME;
  }

  const value = mmkv.getString(COLOR_THEME_STORAGE_KEY);

  return isColorTheme(value) ? value : DEFAULT_COLOR_THEME;
};

export const setStoredColorTheme = (colorTheme: ColorThemeId) => {
  if (typeof window === "undefined") {
    return;
  }

  mmkv.set(COLOR_THEME_STORAGE_KEY, colorTheme);
};
