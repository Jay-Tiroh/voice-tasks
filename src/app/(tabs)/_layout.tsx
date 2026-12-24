import type { BottomTabBarProps } from "expo-router/js-tabs";
import type { MaterialTopTabBarProps } from "expo-router/js-top-tabs";
import { TopTabs } from "expo-router/js-top-tabs";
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
  size?: number;
};

const DEFAULT_ICON_SIZE = 20;

const getIconColor = (color: ColorValue) =>
  typeof color === "string" ? color : "#000000";

const getIconVariant = (focused: boolean) =>
  focused ? "bold-duotone" : "linear";

function TodayTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <CalendarMarkIcon
      variant={getIconVariant(focused)}
      color={getIconColor(color)}
      size={size ?? DEFAULT_ICON_SIZE}
    />
  );
}

function NotesTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <NotesIcon
      variant={getIconVariant(focused)}
      color={getIconColor(color)}
      size={size ?? DEFAULT_ICON_SIZE}
    />
  );
}

function SettingsTabIcon({ focused, color, size }: TabIconProps) {
  return (
    <SettingsIcon
      variant={getIconVariant(focused)}
      color={getIconColor(color)}
      size={size ?? DEFAULT_ICON_SIZE}
    />
  );
}

const renderTabBar = (props: MaterialTopTabBarProps) => (
  <TabBar {...(props as unknown as BottomTabBarProps)} />
);

export default function TabsLayout() {
  return (
    <TopTabs
      tabBar={renderTabBar}
      tabBarPosition="bottom"
      screenOptions={{ swipeEnabled: true, animationEnabled: true }}
    >
      <TopTabs.Screen
        name="index"
        options={{
          title: "Today",
          tabBarIcon: TodayTabIcon,
        }}
      />
      <TopTabs.Screen
        name="notes"
        options={{ title: "Notes", tabBarIcon: NotesTabIcon }}
      />
      <TopTabs.Screen
        name="settings"
        options={{ title: "Settings", tabBarIcon: SettingsTabIcon }}
      />
    </TopTabs>
  );
}
