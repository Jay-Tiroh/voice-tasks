import "react-native-gesture-handler";
import "../global.css";

import { Stack } from "expo-router";

import { AppProviders } from "@/core/providers/AppProviders";
import { useOnboardingStore } from "@/features/onboarding";
import {
  initializeNotifications,
  useNotificationNavigation,
} from "@/lib/notifications";

initializeNotifications();

export default function RootLayout() {
  const hasOnboarded = useOnboardingStore((state) => state.hasOnboarded);

  useNotificationNavigation();

  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={hasOnboarded} redirectTo="onboarding">
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="task/[id]" options={{ headerShown: false }} />
          <Stack.Screen name="gallery" />
        </Stack.Protected>
        <Stack.Protected guard={!hasOnboarded} redirectTo="(tabs)">
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
    </AppProviders>
  );
}
