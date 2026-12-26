export const THEME_PREFERENCES = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const DEFAULT_THEME_PREFERENCE: ThemePreference = "system";

export const isThemePreference = (
  value: string | undefined,
): value is ThemePreference =>
  value === "system" || value === "light" || value === "dark";

export const COLOR_THEMES = [
  "teal",
  "ocean",
  "violet",
  "rose",
  "amber",
  "forest",
  "coral",
  "slate",
] as const;

export type ColorThemeId = (typeof COLOR_THEMES)[number];

export const DEFAULT_COLOR_THEME: ColorThemeId = "teal";

export const isColorTheme = (
  value: string | undefined,
): value is ColorThemeId =>
  value !== undefined && (COLOR_THEMES as readonly string[]).includes(value);
