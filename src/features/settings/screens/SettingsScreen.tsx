import { View } from "react-native";

import { AppText } from "@/shared/components/ui";

export function SettingsScreen() {
  return (
    <View className="flex-1 bg-background px-6 pb-28 pt-6">
      <View className="flex-1 items-center justify-center">
        <AppText>Settings</AppText>
      </View>
      <AppText variant="caption" tone="muted" className="text-center">
        Solar icons by 480 Design (CC BY 4.0)
      </AppText>
    </View>
  );
}
