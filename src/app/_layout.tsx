import "react-native-gesture-handler";
import "../global.css";

import { Stack } from "expo-router";
import { useEffect } from "react";

import { AppProviders } from "@/core/providers/AppProviders";
import { restoreThemePreference } from "@/core/theme";
import { useOnboardingStore } from "@/features/onboarding";
import { reconcileTaskRemindersOnStartupAsync } from "@/features/tasks";
import {
  initializeNotifications,
  useNotificationNavigation,
} from "@/lib/notifications";

initializeNotifications();

export default function RootLayout() {
  const hasOnboarded = useOnboardingStore((state) => state.hasOnboarded);

  useNotificationNavigation();

  useEffect(() => {
    restoreThemePreference();
    void reconcileTaskRemindersOnStartupAsync();
  }, []);

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={hasOnboarded} redirectTo="onboarding">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="task/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="note/new" options={{ headerShown: false }} />
          <Stack.Screen name="note/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="habits" options={{ headerShown: false }} />
          <Stack.Screen name="gallery" />
        </Stack.Protected>
        <Stack.Protected guard={!hasOnboarded} redirectTo="(tabs)">
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
    </AppProviders>
  );
}
