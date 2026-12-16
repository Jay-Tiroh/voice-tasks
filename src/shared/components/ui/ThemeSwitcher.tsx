import { Ionicons } from "@expo/vector-icons";
import { useRef, useState, type ComponentProps } from "react";
import {
  Modal,
  Pressable,
  View,
  useWindowDimensions,
  type ViewInstance,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useCSSVariable } from "uniwind";

import { useThemePreference, type ThemePreference } from "@/core/theme";

import { IconButton } from "./IconButton";

type IoniconsName = ComponentProps<typeof Ionicons>["name"];

const THEME_OPTIONS: readonly {
  value: ThemePreference;
  label: string;
  icon: IoniconsName;
}[] = [
  { value: "light", label: "Use light theme", icon: "sunny-outline" },
  { value: "dark", label: "Use dark theme", icon: "moon-outline" },
  { value: "system", label: "Use system theme", icon: "contrast-outline" },
];

const MENU_WIDTH = 44;
const MENU_HEIGHT = 140;
const MENU_GAP = 8;
const SCREEN_EDGE = 8;

export type ThemeSwitcherProps = {
  className?: string;
};

export function ThemeSwitcher({ className }: ThemeSwitcherProps) {
  const { preference, setPreference } = useThemePreference();
  const [foreground, foregroundMuted] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
  ]) as [string, string];
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const triggerRef = useRef<ViewInstance>(null);
  const [open, setOpen] = useState(false);
  const [placement, setPlacement] = useState<"up" | "down">("up");
  const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0 });

  const currentOption =
    THEME_OPTIONS.find((option) => option.value === preference) ??
    THEME_OPTIONS[2];

  const closeMenu = () => setOpen(false);

  const openMenu = () => {
    triggerRef.current?.measureInWindow((x, y, width, height) => {
      const spaceAbove = y;
      const shouldOpenUp = spaceAbove >= MENU_HEIGHT + MENU_GAP;
      const rawTop = shouldOpenUp
        ? y - MENU_HEIGHT - MENU_GAP
        : y + height + MENU_GAP;
      const rawLeft = x + width - MENU_WIDTH;
      const maxLeft = Math.max(
        SCREEN_EDGE,
        windowWidth - MENU_WIDTH - SCREEN_EDGE,
      );
      const maxTop = Math.max(
        SCREEN_EDGE,
        windowHeight - MENU_HEIGHT - SCREEN_EDGE,
      );

      setPlacement(shouldOpenUp ? "up" : "down");
      setMenuPosition({
        left: Math.min(Math.max(rawLeft, SCREEN_EDGE), maxLeft),
        top: Math.min(Math.max(rawTop, SCREEN_EDGE), maxTop),
      });
      setOpen(true);
    });
  };

  const handleTriggerPress = () => {
    if (open) {
      closeMenu();
      return;
    }

    openMenu();
  };

  const handleSelect = (value: ThemePreference) => {
    setPreference(value);
    closeMenu();
  };

  return (
    <View ref={triggerRef} className={className}>
      <IconButton
        variant="ghost"
        active={open}
        accessibilityLabel={`Theme: ${preference}. Open theme menu`}
        accessibilityState={{ expanded: open }}
        onPress={handleTriggerPress}
        icon={
          <Ionicons
            name={currentOption.icon}
            size={18}
            color={typeof foreground === "string" ? foreground : undefined}
          />
        }
      />
      {open ? (
        <Modal
          transparent
          visible
          animationType="none"
          statusBarTranslucent
          onRequestClose={closeMenu}
        >
          <View className="flex-1">
            <Pressable
              className="absolute inset-0"
              onPress={closeMenu}
              accessible={false}
            />
            <EaseView
              className="absolute w-11 gap-3 rounded-2xl bg-surface p-1 shadow-md"
              style={menuPosition}
              initialAnimate={{
                opacity: 0,
                translateY: placement === "up" ? 12 : -12,
                scale: 0.96,
              }}
              animate={{ opacity: 1, translateY: 0, scale: 1 }}
              transition={{ type: "timing", duration: 160, easing: "easeOut" }}
              accessibilityViewIsModal
            >
              {THEME_OPTIONS.map((option) => {
                const selected = option.value === preference;

                return (
                  <IconButton
                    key={option.value}
                    variant="ghost"
                    active={selected}
                    accessibilityLabel={option.label}
                    accessibilityState={{ selected }}
                    onPress={() => handleSelect(option.value)}
                    icon={
                      <Ionicons
                        name={option.icon}
                        size={18}
                        color={
                          selected
                            ? typeof foreground === "string"
                              ? foreground
                              : undefined
                            : typeof foregroundMuted === "string"
                              ? foregroundMuted
                              : undefined
                        }
                      />
                    }
                  />
                );
              })}
            </EaseView>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
