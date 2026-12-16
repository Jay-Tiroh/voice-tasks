import "../global.css";

import { Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { View } from "react-native";

import { restoreThemePreference, useNavigationTheme } from "@/lib/theme";

// Apply the persisted preference before the first screen renders.
restoreThemePreference();

export default function RootLayout() {
  const navigationTheme = useNavigationTheme();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(navigationTheme.colors.background);
  }, [navigationTheme.colors.background]);

  return (
    <ThemeProvider value={navigationTheme}>
      <View className="flex-1 bg-background">
        <StatusBar style={navigationTheme.dark ? "light" : "dark"} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: navigationTheme.colors.card },
            headerTintColor: navigationTheme.colors.text,
            headerTitleStyle: { color: navigationTheme.colors.text },
            contentStyle: {
              backgroundColor: navigationTheme.colors.background,
            },
          }}
        />
      </View>
    </ThemeProvider>
  );
}
