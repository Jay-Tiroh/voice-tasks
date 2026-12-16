import { mmkv } from "@/core/storage/mmkv";

import {
  DEFAULT_THEME_PREFERENCE,
  isThemePreference,
  type ThemePreference,
} from "./theme.types";

const STORAGE_KEY = "theme-preference";

export const getStoredThemePreference = (): ThemePreference => {
  const value = mmkv.getString(STORAGE_KEY);

  return isThemePreference(value) ? value : DEFAULT_THEME_PREFERENCE;
};

export const setStoredThemePreference = (preference: ThemePreference) => {
  mmkv.set(STORAGE_KEY, preference);
};
