import type { ColorThemeId } from "./theme.types";

export type ColorThemeMode = "light" | "dark";

export type ColorThemeTokens = {
  primary: string;
  primaryForeground: string;
  primarySoft: string;
  primaryPressed: string;
  accent: string;
  accentForeground: string;
  accentSoft: string;
  accentPressed: string;
  headerTint: string;
  headerGlow: string;
};

export type ColorThemePalette = {
  label: string;
  light: ColorThemeTokens;
  dark: ColorThemeTokens;
};

/**
 * Primary and accent bases are tuned per mode so text and icons keep at least
 * ~4.5:1 contrast against the light (#ffffff) and dark (#1a1f1d) surfaces.
 * Teal keeps the existing app values exactly. Soft/pressed/foreground and
 * header tint/glow shades are derived from each base. Base backgrounds and
 * text tokens stay in src/global.css and do not vary by colour theme.
 */
export const COLOR_THEME_PALETTES: Record<ColorThemeId, ColorThemePalette> = {
  teal: {
    label: "Teal",
    light: {
      primary: "#0f766e",
      primaryForeground: "#ffffff",
      primarySoft: "#e3f2ef",
      primaryPressed: "#0d6861",
      accent: "#b45309",
      accentForeground: "#ffffff",
      accentSoft: "#f8eee6",
      accentPressed: "#9e4908",
      headerTint: "#cdebdd",
      headerGlow: "#ffd9b8",
    },
    dark: {
      primary: "#12857c",
      primaryForeground: "#ffffff",
      primarySoft: "#17352f",
      primaryPressed: "#10756d",
      accent: "#f0b86f",
      accentForeground: "#101312",
      accentSoft: "#413b2c",
      accentPressed: "#f2c180",
      headerTint: "#1c3a31",
      headerGlow: "#4a2f1e",
    },
  },
  ocean: {
    label: "Ocean",
    light: {
      primary: "#2563EB",
      primaryForeground: "#ffffff",
      primarySoft: "#e9effd",
      primaryPressed: "#2157cf",
      accent: "#a46a07",
      accentForeground: "#ffffff",
      accentSoft: "#f6f0e6",
      accentPressed: "#905d06",
      headerTint: "#d3e0fb",
      headerGlow: "#e9dbc3",
    },
    dark: {
      primary: "#4e81ef",
      primaryForeground: "#101312",
      primarySoft: "#233143",
      primaryPressed: "#6390f1",
      accent: "#F59E0B",
      accentForeground: "#101312",
      accentSoft: "#41361a",
      accentPressed: "#f6aa28",
      headerTint: "#1e2b43",
      headerGlow: "#423210",
    },
  },
  violet: {
    label: "Violet",
    light: {
      primary: "#7C3AED",
      primaryForeground: "#ffffff",
      primarySoft: "#f2ebfd",
      primaryPressed: "#6d33d1",
      accent: "#cd3f85",
      accentForeground: "#ffffff",
      accentSoft: "#faecf3",
      accentPressed: "#b43775",
      headerTint: "#e5d8fb",
      headerGlow: "#f3d1e2",
    },
    dark: {
      primary: "#9c69f1",
      primaryForeground: "#101312",
      primarySoft: "#312c43",
      primaryPressed: "#a87bf3",
      accent: "#EC4899",
      accentForeground: "#101312",
      accentSoft: "#402633",
      accentPressed: "#ee5ea5",
      headerTint: "#2f2643",
      headerGlow: "#401f30",
    },
  },
  rose: {
    label: "Rose",
    light: {
      primary: "#ce436a",
      primaryForeground: "#ffffff",
      primarySoft: "#faecf0",
      primaryPressed: "#b53b5d",
      accent: "#8658ed",
      accentForeground: "#ffffff",
      accentSoft: "#f3eefd",
      accentPressed: "#764dd1",
      headerTint: "#f5d9e1",
      headerGlow: "#e2d7fb",
    },
    dark: {
      primary: "#dc577c",
      primaryForeground: "#101312",
      primarySoft: "#3d292e",
      primaryPressed: "#e06b8c",
      accent: "#956bf7",
      accentForeground: "#101312",
      accentSoft: "#302d44",
      accentPressed: "#a27df8",
      headerTint: "#3d2229",
      headerGlow: "#2d2644",
    },
  },
  amber: {
    label: "Amber",
    light: {
      primary: "#B45309",
      primaryForeground: "#ffffff",
      primarySoft: "#f8eee6",
      primaryPressed: "#9e4908",
      accent: "#0c847a",
      accentForeground: "#ffffff",
      accentSoft: "#e7f3f2",
      accentPressed: "#0b746b",
      headerTint: "#f0ddce",
      headerGlow: "#c5e1df",
    },
    dark: {
      primary: "#c17235",
      primaryForeground: "#101312",
      primarySoft: "#382e21",
      primaryPressed: "#c8834d",
      accent: "#10958a",
      accentForeground: "#101312",
      accentSoft: "#183431",
      accentPressed: "#2da298",
      headerTint: "#37281a",
      headerGlow: "#10302c",
    },
  },
  forest: {
    label: "Forest",
    light: {
      primary: "#3F7D3A",
      primaryForeground: "#ffffff",
      primarySoft: "#ecf2eb",
      primaryPressed: "#376e33",
      accent: "#9f6c03",
      accentForeground: "#ffffff",
      accentSoft: "#f5f0e6",
      accentPressed: "#8c5f03",
      headerTint: "#d9e5d8",
      headerGlow: "#e8dcc3",
    },
    dark: {
      primary: "#5d9259",
      primaryForeground: "#101312",
      primarySoft: "#263428",
      primaryPressed: "#709f6d",
      accent: "#CA8A04",
      accentForeground: "#101312",
      accentSoft: "#3a3219",
      accentPressed: "#d09822",
      headerTint: "#212f22",
      headerGlow: "#392d0f",
    },
  },
  coral: {
    label: "Coral",
    light: {
      primary: "#C8502F",
      primaryForeground: "#ffffff",
      primarySoft: "#faeeea",
      primaryPressed: "#b04629",
      accent: "#07819e",
      accentForeground: "#ffffff",
      accentSoft: "#e6f2f5",
      accentPressed: "#06728b",
      headerTint: "#f4dcd5",
      headerGlow: "#c3e1e8",
    },
    dark: {
      primary: "#cf674a",
      primaryForeground: "#101312",
      primarySoft: "#3b2c25",
      primaryPressed: "#d57960",
      accent: "#0891B2",
      accentForeground: "#101312",
      accentSoft: "#173438",
      accentPressed: "#269ebb",
      headerTint: "#3a251e",
      headerGlow: "#0e2f35",
    },
  },
  slate: {
    label: "Slate",
    light: {
      primary: "#526075",
      primaryForeground: "#ffffff",
      primarySoft: "#eeeff1",
      primaryPressed: "#485467",
      accent: "#257ea6",
      accentForeground: "#ffffff",
      accentSoft: "#e9f2f6",
      accentPressed: "#216f92",
      headerTint: "#dcdfe3",
      headerGlow: "#cbe0ea",
    },
    dark: {
      primary: "#7b8696",
      primaryForeground: "#101312",
      primarySoft: "#2b3233",
      primaryPressed: "#8b95a3",
      accent: "#38BDF8",
      accentForeground: "#101312",
      accentSoft: "#1f3b44",
      accentPressed: "#50c5f9",
      headerTint: "#282c2f",
      headerGlow: "#193845",
    },
  },
};

export const getColorThemeTokens = (
  colorTheme: ColorThemeId,
  mode: ColorThemeMode,
): ColorThemeTokens => COLOR_THEME_PALETTES[colorTheme][mode];

export const toColorThemeCSSVariables = (
  tokens: ColorThemeTokens,
): Record<string, string> => ({
  "--color-primary": tokens.primary,
  "--color-primary-foreground": tokens.primaryForeground,
  "--color-primary-soft": tokens.primarySoft,
  "--color-primary-pressed": tokens.primaryPressed,
  "--color-accent": tokens.accent,
  "--color-accent-foreground": tokens.accentForeground,
  "--color-accent-soft": tokens.accentSoft,
  "--color-accent-pressed": tokens.accentPressed,
  "--color-header-tint": tokens.headerTint,
  "--color-header-glow": tokens.headerGlow,
});
