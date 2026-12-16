import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Tabs } from "expo-router/js-tabs";
import { Notebook, SlidersHorizontal, SunHorizon } from "phosphor-react-native";
import type { ColorValue } from "react-native";

import { TabBar } from "@/shared/components/ui";

type TabIconProps = {
  focused: boolean;
  color: ColorValue;
  size: number;
};

function TodayTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <SunHorizon
      weight={focused ? "duotone" : "regular"}
      color={typeof color === "string" ? color : undefined}
      size={size}
    />
  );
}

function NotesTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <Notebook
      weight={focused ? "duotone" : "regular"}
      color={typeof color === "string" ? color : undefined}
      size={size}
    />
  );
}

function SettingsTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <SlidersHorizontal
      weight={focused ? "duotone" : "regular"}
      color={typeof color === "string" ? color : undefined}
      size={size}
    />
  );
}

const renderTabBar = (props: BottomTabBarProps) => <TabBar {...props} />;

export default function TabsLayout() {
  return (
    <Tabs tabBar={renderTabBar}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          headerTitle: "Voice Tasks",
          tabBarIcon: TodayTabIcon,
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{ title: "Notes", tabBarIcon: NotesTabIcon }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: "Settings", tabBarIcon: SettingsTabIcon }}
      />
    </Tabs>
  );
}
