import { usePathname, useRouter } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Tabs } from "expo-router/js-tabs";
import { useMemo } from "react";
import { View, type ColorValue } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import {
  CalendarMarkIcon,
  NotesIcon,
  SettingsIcon,
} from "@/shared/components/icons/SolarIcons";
import { TabBar } from "@/shared/components/ui";

const TAB_HREFS = ["/", "/notes", "/settings"] as const;

const SWIPE_ACTIVATION_DISTANCE = 28;
const SWIPE_VERTICAL_SLOP = 18;
const SWIPE_MIN_DISTANCE = 72;
const SWIPE_MIN_VELOCITY = 450;
const HORIZONTAL_RATIO = 1.6;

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

function getTabIndex(pathname: string): number {
  const normalized =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  return TAB_HREFS.findIndex((href) => href === normalized);
}

export default function TabsLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const currentIndex = getTabIndex(pathname);

  const swipeGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .enabled(currentIndex !== -1)
        .maxPointers(1)
        .activeOffsetX([-SWIPE_ACTIVATION_DISTANCE, SWIPE_ACTIVATION_DISTANCE])
        .failOffsetY([-SWIPE_VERTICAL_SLOP, SWIPE_VERTICAL_SLOP])
        .onEnd((event) => {
          const dx = event.translationX;
          const dy = event.translationY;
          const vx = event.velocityX;

          if (Math.abs(dx) <= Math.abs(dy) * HORIZONTAL_RATIO) {
            return;
          }

          const passedDistance = Math.abs(dx) >= SWIPE_MIN_DISTANCE;
          const passedVelocity =
            Math.abs(vx) >= SWIPE_MIN_VELOCITY &&
            Math.abs(dx) >= SWIPE_ACTIVATION_DISTANCE;

          if (!passedDistance && !passedVelocity) {
            return;
          }

          const nextIndex = dx < 0 ? currentIndex + 1 : currentIndex - 1;
          const target = TAB_HREFS[nextIndex];

          if (target) {
            router.navigate(target);
          }
        }),
    [currentIndex, router],
  );

  return (
    <GestureDetector gesture={swipeGesture}>
      <View style={{ flex: 1 }}>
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
      </View>
    </GestureDetector>
  );
}
