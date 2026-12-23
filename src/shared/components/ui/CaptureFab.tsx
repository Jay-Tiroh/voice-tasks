import { useFocusEffect } from "expo-router";
import { Keyboard, Microphone, Plus } from "phosphor-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { AppText } from "./AppText";
import { Fab } from "./Fab";

const captureFabStyles = tv({
  slots: {
    root: "absolute right-5 items-end",
    backdrop: "absolute inset-0",
    menu: "mb-3 items-end gap-2",
    option:
      "h-11 flex-row items-center gap-2 rounded-full bg-surface px-4 shadow-md",
    fabIcon: "h-6 w-6 items-center justify-center",
  },
});

function CaptureFabIcon({
  open,
  color,
  reducedMotion,
}: {
  open: boolean;
  color: string;
  reducedMotion: boolean;
}) {
  const styles = captureFabStyles();
  const transition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 200, easing: "easeOut" } as const);

  return (
    <EaseView
      className={styles.fabIcon()}
      animate={{ rotate: open ? 45 : 0 }}
      transition={transition}
    >
      <Plus size={24} color={color} weight="bold" />
    </EaseView>
  );
}

export type CaptureFabProps = {
  onRecord: () => void;
  onType: () => void;
  recordLabel?: string;
  typeLabel?: string;
  recordAccessibilityLabel?: string;
  typeAccessibilityLabel?: string;
  fabAccessibilityLabel?: string;
  closeAccessibilityLabel?: string;
};

export function CaptureFab({
  onRecord,
  onType,
  recordLabel = "Record",
  typeLabel = "Type",
  recordAccessibilityLabel = "Record a task",
  typeAccessibilityLabel = "Type a task",
  fabAccessibilityLabel = "Add a task or record",
  closeAccessibilityLabel = "Close capture options",
}: CaptureFabProps) {
  const [open, setOpen] = useState(false);
  const suppressPressRef = useRef(false);
  const suppressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const styles = captureFabStyles();
  const [primary, primaryForeground] = useCSSVariable([
    "--color-primary",
    "--color-primary-foreground",
  ]) as [string, string];

  useFocusEffect(
    useCallback(() => {
      return () => setOpen(false);
    }, []),
  );

  useEffect(() => {
    if (!open) {
      return;
    }

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        setOpen(false);
        return true;
      },
    );

    return () => subscription.remove();
  }, [open]);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current) {
        clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  const handleFabPress = () => {
    if (suppressPressRef.current) {
      suppressPressRef.current = false;
      return;
    }

    setOpen((value) => !value);
  };

  const handleFabLongPress = () => {
    suppressPressRef.current = true;

    if (suppressTimerRef.current) {
      clearTimeout(suppressTimerRef.current);
    }

    suppressTimerRef.current = setTimeout(() => {
      suppressPressRef.current = false;
    }, 400);

    setOpen(false);
    onRecord();
  };

  const handleRecordPress = () => {
    setOpen(false);
    onRecord();
  };

  const handleTypePress = () => {
    setOpen(false);
    onType();
  };

  const menuTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 180, easing: "easeOut" } as const);

  return (
    <>
      {open ? (
        <Pressable
          onPress={() => setOpen(false)}
          accessible={false}
          className={styles.backdrop()}
        />
      ) : null}

      <View
        pointerEvents="box-none"
        className={styles.root()}
        style={{ bottom: insets.bottom + 90 }}
      >
        <EaseView
          className={styles.menu()}
          pointerEvents={open ? "auto" : "none"}
          animate={{
            opacity: open ? 1 : 0,
            translateY: open ? 0 : 12,
            scale: open ? 1 : 0.94,
          }}
          transition={menuTransition}
          accessibilityElementsHidden={!open}
          importantForAccessibility={open ? "auto" : "no-hide-descendants"}
        >
          <Pressable
            onPress={handleRecordPress}
            accessible
            accessibilityRole="button"
            accessibilityLabel={recordAccessibilityLabel}
            className={styles.option()}
          >
            <Microphone size={18} color={primary} weight="fill" />
            <AppText variant="label">{recordLabel}</AppText>
          </Pressable>
          <Pressable
            onPress={handleTypePress}
            accessible
            accessibilityRole="button"
            accessibilityLabel={typeAccessibilityLabel}
            className={styles.option()}
          >
            <Keyboard size={18} color={primary} weight="bold" />
            <AppText variant="label">{typeLabel}</AppText>
          </Pressable>
        </EaseView>

        <Fab
          size="lg"
          tone="primary"
          accessibilityLabel={
            open ? closeAccessibilityLabel : fabAccessibilityLabel
          }
          accessibilityState={{ expanded: open }}
          onPress={handleFabPress}
          onLongPress={handleFabLongPress}
          delayLongPress={250}
          icon={
            <CaptureFabIcon
              open={open}
              color={primaryForeground}
              reducedMotion={reducedMotion}
            />
          }
        />
      </View>
    </>
  );
}
