export const THEME_PREFERENCES = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

export const isThemePreference = (
  value: string | undefined,
): value is ThemePreference => value === "system" || value === "light" || value === "dark";
