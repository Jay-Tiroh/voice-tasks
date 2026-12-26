import { Check } from "phosphor-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { tv } from "tailwind-variants";
import { useUniwind } from "uniwind";

import {
  COLOR_THEME_PALETTES,
  COLOR_THEMES,
  getColorThemeTokens,
  useColorTheme,
  type ColorThemeId,
} from "@/core/theme";

const colorThemePickerStyles = tv({
  slots: {
    root: "flex-row flex-wrap px-2 py-4",
    item: "w-1/4 items-center gap-2 px-1 py-2",
    frame:
      "h-[54px] w-[54px] items-center justify-center rounded-full border-2",
    swatch: "relative h-10 w-10 items-center justify-center rounded-full",
    accentDot:
      "absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full border-2 border-surface",
    label: "font-lexend-medium text-[12px] leading-snug text-foreground-muted",
  },
  variants: {
    selected: {
      true: {
        frame: "border-primary",
        label: "font-lexend-semibold text-foreground",
      },
      false: {
        frame: "border-transparent",
      },
    },
    pressed: {
      true: {
        frame: "opacity-80",
      },
    },
  },
  defaultVariants: {
    selected: false,
    pressed: false,
  },
});

type ColorThemeOptionProps = {
  colorTheme: ColorThemeId;
  selected: boolean;
  mode: "light" | "dark";
  onSelect: (colorTheme: ColorThemeId) => void;
};

function ColorThemeOption({
  colorTheme,
  selected,
  mode,
  onSelect,
}: ColorThemeOptionProps) {
  const [pressed, setPressed] = useState(false);
  const styles = colorThemePickerStyles({ selected, pressed });
  const tokens = getColorThemeTokens(colorTheme, mode);

  return (
    <Pressable
      onPress={() => onSelect(colorTheme)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${colorTheme} colour theme`}
      accessibilityState={{ selected }}
      className={styles.item()}
    >
      <View className={styles.frame()}>
        <View
          className={styles.swatch()}
          style={{ backgroundColor: tokens.primary }}
        >
          {selected ? (
            <Check size={18} color={tokens.primaryForeground} weight="bold" />
          ) : null}
          <View
            className={styles.accentDot()}
            style={{ backgroundColor: tokens.accent }}
          />
        </View>
      </View>
      <Text className={styles.label()}>
        {COLOR_THEME_PALETTES[colorTheme].label}
      </Text>
    </Pressable>
  );
}

export function ColorThemePicker() {
  const { colorTheme, setColorTheme } = useColorTheme();
  const { theme } = useUniwind();
  const styles = colorThemePickerStyles();
  const mode = theme === "dark" ? "dark" : "light";

  return (
    <View className={styles.root()} accessibilityRole="radiogroup">
      {COLOR_THEMES.map((option) => (
        <ColorThemeOption
          key={option}
          colorTheme={option}
          selected={option === colorTheme}
          mode={mode}
          onSelect={setColorTheme}
        />
      ))}
    </View>
  );
}
