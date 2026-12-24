import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { useFonts } from "expo-font";
import { ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { type ReactNode, useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { useNavigationTheme } from "@/core/theme";
import { AppToast, SheetBlurTarget } from "@/shared/components/ui";

type AppProvidersProps = {
  children: ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  const [fontsLoaded, fontError] = useFonts({
    "Lexend-Regular": require("../../assets/fonts/Lexend-Regular.ttf"),
    "Lexend-Medium": require("../../assets/fonts/Lexend-Medium.ttf"),
    "Lexend-SemiBold": require("../../assets/fonts/Lexend-SemiBold.ttf"),
    "Lexend-Bold": require("../../assets/fonts/Lexend-Bold.ttf"),
  });
  const navigationTheme = useNavigationTheme();

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(navigationTheme.colors.background);
  }, [navigationTheme.colors.background]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme}>
        <BottomSheetModalProvider>
          <SheetBlurTarget>
            <View className="flex-1 bg-background">
              <StatusBar style={navigationTheme.dark ? "light" : "dark"} />
              {children}
            </View>
          </SheetBlurTarget>
        </BottomSheetModalProvider>
      </ThemeProvider>
      <AppToast />
    </GestureHandlerRootView>
  );
}
