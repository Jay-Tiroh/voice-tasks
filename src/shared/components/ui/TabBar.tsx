import type { BottomTabBarProps } from "expo-router/js-tabs";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import Animated, {
  Easing,
  LinearTransition,
} from "react-native-reanimated";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useKeyboardVisible } from "@/shared/hooks/useKeyboardVisible";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { AppText } from "./AppText";

const ICON_SIZE = 20;

const TAB_LAYOUT_TRANSITION = LinearTransition.duration(220).easing(
  Easing.out(Easing.cubic),
);

const tabBarStyles = tv({
  slots: {
    root: "absolute inset-x-0 bottom-0 z-10 items-center",
    pill:
      "flex-row items-center gap-2 rounded-full bg-surface p-1.5 shadow-lg",
    tab: "relative h-12 flex-row items-center justify-center rounded-full",
    pillTint: "absolute inset-0 rounded-full",
    content: "flex-row items-center justify-center gap-2",
    iconSlot: "relative h-5 w-5 items-center justify-center",
    iconLayer: "absolute inset-0 items-center justify-center",
  },
  variants: {
    focused: {
      true: {
        tab: "px-4",
      },
      false: {
        tab: "w-12 px-0",
      },
    },
  },
  defaultVariants: {
    focused: false,
  },
});

type TabBarItemProps = {
  focused: boolean;
  label: string;
  accessibilityLabel: string;
  testID?: string;
  onPress: () => void;
  onLongPress: () => void;
  renderIcon: (focused: boolean, color: string) => ReactNode;
  primaryColor: string;
  mutedColor: string;
  primarySoftColor: string;
  reducedMotion: boolean;
};

function TabBarItem({
  focused,
  label,
  accessibilityLabel,
  testID,
  onPress,
  onLongPress,
  renderIcon,
  primaryColor,
  mutedColor,
  primarySoftColor,
  reducedMotion,
}: TabBarItemProps) {
  const [pressed, setPressed] = useState(false);
  const styles = tabBarStyles({ focused });
  const layout = reducedMotion ? undefined : TAB_LAYOUT_TRANSITION;
  const colorTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 220, easing: "easeOut" } as const);
  const iconTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 180, easing: "easeOut" } as const);
  const pressTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 120, easing: "easeOut" } as const);

  return (
    <Animated.View layout={layout}>
      <Pressable
        onPress={onPress}
        onLongPress={onLongPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        testID={testID}
        accessible
        accessibilityRole="tab"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: focused }}
        className={styles.tab()}
      >
        <EaseView
          className={styles.pillTint()}
          animate={{
            backgroundColor: focused ? primarySoftColor : "transparent",
          }}
          transition={colorTransition}
        />

        <EaseView
          className={styles.content()}
          animate={{ opacity: pressed ? 0.85 : 1 }}
          transition={pressTransition}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <View className={styles.iconSlot()}>
            <EaseView
              className={styles.iconLayer()}
              animate={{
                opacity: focused ? 1 : 0,
                translateY: focused ? 0 : 1,
              }}
              transition={iconTransition}
            >
              {renderIcon(true, primaryColor)}
            </EaseView>
            <EaseView
              className={styles.iconLayer()}
              animate={{
                opacity: focused ? 0 : 1,
                translateY: focused ? -1 : 0,
              }}
              transition={iconTransition}
            >
              {renderIcon(false, mutedColor)}
            </EaseView>
          </View>

          {focused ? (
            <EaseView
              initialAnimate={{ opacity: 0, translateX: -5 }}
              animate={{ opacity: 1, translateX: 0 }}
              transition={iconTransition}
            >
              <AppText variant="label" numberOfLines={1}>
                {label}
              </AppText>
            </EaseView>
          ) : null}
        </EaseView>
      </Pressable>
    </Animated.View>
  );
}

export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const keyboardVisible = useKeyboardVisible();
  const reducedMotion = useReducedMotion();
  const styles = tabBarStyles();
  const [primarySoftColor, primaryColor, mutedColor] = useCSSVariable([
    "--color-primary-soft",
    "--color-primary",
    "--color-foreground-muted",
  ]) as [string, string, string];

  if (keyboardVisible) {
    return null;
  }

  const layout = reducedMotion ? undefined : TAB_LAYOUT_TRANSITION;

  return (
    <View
      pointerEvents="box-none"
      className={styles.root()}
      style={{ paddingBottom: insets.bottom + 12 }}
    >
      <Animated.View layout={layout} className={styles.pill()}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : typeof options.title === "string"
                ? options.title
                : route.name;
          const accessibilityLabel =
            options.tabBarAccessibilityLabel ?? label;

          const handlePress = () => {
            const event = emitter.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const handleLongPress = () => {
            emitter.emit({
              type: "tabLongPress",
              target: route.key,
            });
          };

          return (
            <TabBarItem
              key={route.key}
              focused={focused}
              label={label}
              accessibilityLabel={accessibilityLabel}
              testID={options.tabBarButtonTestID}
              onPress={handlePress}
              onLongPress={handleLongPress}
              renderIcon={(iconFocused, color) =>
                options.tabBarIcon?.({
                  focused: iconFocused,
                  color,
                  size: ICON_SIZE,
                }) ?? null
              }
              primaryColor={primaryColor}
              mutedColor={mutedColor}
              primarySoftColor={primarySoftColor}
              reducedMotion={reducedMotion}
            />
          );
        })}
      </Animated.View>
    </View>
  );
}
