import { Monitor, Moon, Sun, type Icon } from "phosphor-react-native";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useThemePreference, type ThemePreference } from "@/core/theme";

type ThemeOption = {
  value: ThemePreference;
  label: string;
  Icon: Icon;
};

const THEME_OPTIONS: readonly ThemeOption[] = [
  { value: "system", label: "Use system theme", Icon: Monitor },
  { value: "light", label: "Use light theme", Icon: Sun },
  { value: "dark", label: "Use dark theme", Icon: Moon },
];

const OPTION_SIZE = 40;
const OPTION_GAP = 8;
const ICON_SIZE = 18;

const themeSwitcherStyles = tv({
  slots: {
    segmented:
      "h-11 flex-row items-center rounded-full bg-surface p-0.5 shadow-md",
    options: "relative h-10 flex-row items-center gap-2",
    indicator:
      "absolute left-0.5 top-0.5 h-9 w-9 rounded-full bg-surface-muted",
    option: "h-10 w-10 items-center justify-center",
    compact:
      "h-11 w-11 items-center justify-center rounded-full bg-transparent",
  },
  variants: {
    variant: {
      segmented: {},
      compact: {},
    },
  },
  defaultVariants: {
    variant: "segmented",
  },
});

export type ThemeSwitcherProps = {
  className?: string;
  variant?: "segmented" | "compact";
};

export function ThemeSwitcher({
  className,
  variant = "segmented",
}: ThemeSwitcherProps) {
  const { preference, setPreference } = useThemePreference();
  const [foreground, foregroundMuted] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
  ]) as [string, string];
  const [reducedMotion, setReducedMotion] = useState(false);
  const styles = themeSwitcherStyles({ variant });

  useEffect(() => {
    let active = true;
    const handleChange = (enabled: boolean) => {
      setReducedMotion(enabled);
    };

    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) {
          setReducedMotion(enabled);
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      handleChange,
    );

    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const selectedIndex = Math.max(
    0,
    THEME_OPTIONS.findIndex((option) => option.value === preference),
  );
  const selectedColor = typeof foreground === "string" ? foreground : undefined;
  const mutedColor =
    typeof foregroundMuted === "string" ? foregroundMuted : undefined;

  if (variant === "compact") {
    const currentOption = THEME_OPTIONS[selectedIndex] ?? THEME_OPTIONS[0];
    const IconComponent = currentOption.Icon;
    const handleCycle = () => {
      const nextOption =
        THEME_OPTIONS[(selectedIndex + 1) % THEME_OPTIONS.length] ??
        THEME_OPTIONS[0];

      setPreference(nextOption.value);
    };

    return (
      <Pressable
        onPress={handleCycle}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Theme: ${currentOption.label}. Tap to change.`}
        className={styles.compact({ className })}
      >
        <IconComponent
          weight="regular"
          size={ICON_SIZE}
          color={selectedColor}
        />
      </Pressable>
    );
  }

  return (
    <View className={styles.segmented({ className })}>
      <View className={styles.options()}>
        <EaseView
          className={styles.indicator()}
          animate={{ translateX: selectedIndex * (OPTION_SIZE + OPTION_GAP) }}
          transition={
            reducedMotion
              ? { type: "none" }
              : { type: "spring", damping: 20, stiffness: 260, mass: 0.8 }
          }
        />
        {THEME_OPTIONS.map((option) => {
          const selected = option.value === preference;
          const IconComponent = option.Icon;

          return (
            <Pressable
              key={option.value}
              onPress={() => setPreference(option.value)}
              hitSlop={4}
              accessible
              accessibilityRole="button"
              accessibilityLabel={option.label}
              accessibilityState={{ selected }}
              className={styles.option()}
            >
              <IconComponent
                weight="regular"
                size={ICON_SIZE}
                color={selected ? selectedColor : mutedColor}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
