import { ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { type ReactNode, useEffect } from "react";
import { View } from "react-native";

import { restoreThemePreference, useNavigationTheme } from "@/core/theme";

// Apply the persisted preference before the first screen renders.
restoreThemePreference();

type AppProvidersProps = {
  children: ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  const navigationTheme = useNavigationTheme();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(navigationTheme.colors.background);
  }, [navigationTheme.colors.background]);

  return (
    <ThemeProvider value={navigationTheme}>
      <View className="flex-1 bg-background">
        <StatusBar style={navigationTheme.dark ? "light" : "dark"} />
        {children}
      </View>
    </ThemeProvider>
  );
}
