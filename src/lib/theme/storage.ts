import { createMMKV } from "react-native-mmkv";

import {
    DEFAULT_THEME_PREFERENCE,
    isThemePreference,
    type ThemePreference,
} from "./types";

const storage = createMMKV({ id: "voice-tasks.theme-preference" });
const STORAGE_KEY = "preference";

export const getStoredThemePreference = (): ThemePreference => {
  const value = storage.getString(STORAGE_KEY);

  return isThemePreference(value) ? value : DEFAULT_THEME_PREFERENCE;
};

export const setStoredThemePreference = (preference: ThemePreference) => {
  storage.set(STORAGE_KEY, preference);
};
