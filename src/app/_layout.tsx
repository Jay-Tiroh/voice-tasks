import "react-native-gesture-handler";
import "../global.css";

import { Stack } from "expo-router";
import { useEffect } from "react";
import { Platform } from "react-native";

import { AppProviders } from "@/core/providers/AppProviders";
import { restoreThemePreference } from "@/core/theme";
import { useOnboardingStore } from "@/features/onboarding";
import { useDailyReminderSync } from "@/features/reminders";
import { reconcileTaskRemindersOnStartupAsync } from "@/features/tasks";
import {
  initializeNotifications,
  useNotificationNavigation,
} from "@/lib/notifications";

initializeNotifications();

// Apply the saved light/dark and colour theme before the first render on
// native so the default palette never flashes.
if (Platform.OS !== "web") {
  restoreThemePreference();
}

export default function RootLayout() {
  const hasOnboarded = useOnboardingStore((state) => state.hasOnboarded);

  useNotificationNavigation();
  useDailyReminderSync();

  useEffect(() => {
    if (Platform.OS === "web") {
      restoreThemePreference();
    }
    void reconcileTaskRemindersOnStartupAsync();
  }, []);

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={hasOnboarded} redirectTo="onboarding">
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="task/[id]" />
          <Stack.Screen name="note/new" />
          <Stack.Screen name="note/[id]" />
          <Stack.Screen name="habits" />
        </Stack.Protected>
        <Stack.Protected guard={!hasOnboarded} redirectTo="(tabs)">
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
    </AppProviders>
  );
}
