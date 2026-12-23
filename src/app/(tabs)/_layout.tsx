import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Tabs } from "expo-router/js-tabs";
import type { ColorValue } from "react-native";

import {
  CalendarMarkIcon,
  NotesIcon,
  SettingsIcon,
} from "@/shared/components/icons/SolarIcons";
import { TabBar } from "@/shared/components/ui";

type TabIconProps = {
  focused: boolean;
  color: ColorValue;
  size: number;
};

const getIconColor = (color: ColorValue) =>
  typeof color === "string" ? color : "#000000";

const getIconVariant = (focused: boolean) =>
  focused ? "bold-duotone" : "linear";

function TodayTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <CalendarMarkIcon
      variant={getIconVariant(focused)}
      color={getIconColor(color)}
      size={size}
    />
  );
}

function NotesTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <NotesIcon
      variant={getIconVariant(focused)}
      color={getIconColor(color)}
      size={size}
    />
  );
}

function SettingsTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <SettingsIcon
      variant={getIconVariant(focused)}
      color={getIconColor(color)}
      size={size}
    />
  );
}

const renderTabBar = (props: BottomTabBarProps) => <TabBar {...props} />;

export default function TabsLayout() {
  return (
    <Tabs tabBar={renderTabBar} screenOptions={{ headerShown: false }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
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
