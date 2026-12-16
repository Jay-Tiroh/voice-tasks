import { DefaultTheme, type Theme } from "expo-router";
import { useMemo } from "react";
import { useCSSVariable, useUniwind } from "uniwind";

type NavigationColorTokens = [
  background: string,
  surface: string,
  foreground: string,
  border: string,
  primary: string,
  notification: string,
];

/**
 * Builds a React Navigation theme from Uniwind CSS tokens. Passing this to
 * ThemeProvider keeps stack headers, tab bars and screen backgrounds in sync
 * with the active Uniwind theme.
 */
export const useNavigationTheme = (): Theme => {
  const { theme } = useUniwind();
  const [background, surface, foreground, border, primary, notification] =
    useCSSVariable([
      "--color-background",
      "--color-surface",
      "--color-foreground",
      "--color-border",
      "--color-primary",
      "--color-priority-high",
    ]) as NavigationColorTokens;

  return useMemo<Theme>(
    () => ({
      ...DefaultTheme,
      dark: theme === "dark",
      colors: {
        ...DefaultTheme.colors,
        primary,
        background,
        card: surface,
        text: foreground,
        border,
        notification,
      },
    }),
    [theme, background, surface, foreground, border, primary, notification],
  );
};
