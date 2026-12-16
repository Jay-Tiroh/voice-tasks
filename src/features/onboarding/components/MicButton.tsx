import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

export type MicButtonState = "idle" | "listening" | "processing";

const micButtonStyles = tv({
  slots: {
    root: "relative h-28 w-28 items-center justify-center",
    halo: "absolute h-24 w-24 rounded-full bg-primary-soft",
    ring: "absolute h-20 w-20 rounded-full bg-primary/20",
    button:
      "relative h-20 w-20 items-center justify-center overflow-hidden rounded-full",
    overlay: "absolute inset-0 rounded-full",
  },
  variants: {
    state: {
      idle: { button: "bg-primary shadow-float" },
      listening: { button: "bg-primary shadow-float" },
      processing: { button: "bg-surface shadow-sm" },
    },
    disabled: {
      true: { button: "bg-surface shadow-sm" },
    },
  },
  defaultVariants: {
    state: "idle",
    disabled: false,
  },
});

export type MicButtonProps = {
  state: MicButtonState;
  onPress?: () => void;
  accessibilityLabel: string;
  className?: string;
};

export function MicButton({
  state,
  onPress,
  accessibilityLabel,
  className,
}: MicButtonProps) {
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  const [primaryForeground] = useCSSVariable([
    "--color-primary-foreground",
  ]) as [string];
  const isDisabled = state === "processing";
  const styles = micButtonStyles({ state, disabled: isDisabled });
  const showRings = state === "listening" && !reducedMotion;

  return (
    <View className={styles.root({ className })}>
      {!showRings ? (
        <EaseView
          className={styles.halo()}
          initialAnimate={{ opacity: 0.6, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1.04 }}
          transition={
            reducedMotion
              ? { type: "none" }
              : {
                  type: "timing",
                  duration: 1800,
                  easing: "easeInOut",
                  loop: "reverse",
                }
          }
        />
      ) : null}

      {showRings ? (
        <>
          <EaseView
            className={styles.ring()}
            initialAnimate={{ opacity: 0.35, scale: 0.85 }}
            animate={{ opacity: 0, scale: 1.5 }}
            transition={{
              type: "timing",
              duration: 1500,
              easing: "easeOut",
              loop: "repeat",
            }}
          />
          <EaseView
            className={styles.ring()}
            initialAnimate={{ opacity: 0.35, scale: 0.85 }}
            animate={{ opacity: 0, scale: 1.5 }}
            transition={{
              type: "timing",
              duration: 1500,
              easing: "easeOut",
              loop: "repeat",
              delay: 750,
            }}
          />
        </>
      ) : null}

      <EaseView
        className={styles.button()}
        animate={{ scale: pressed && !isDisabled ? 0.95 : 1 }}
        transition={{ type: "timing", duration: 120, easing: "easeOut" }}
      >
        {state === "processing" ? (
          <ActivityIndicator colorClassName="accent-primary" size="large" />
        ) : (
          <View
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Ionicons name="mic" size={32} color={primaryForeground} />
          </View>
        )}

        <Pressable
          disabled={isDisabled}
          onPress={onPress}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          hitSlop={8}
          accessible
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityState={{
            disabled: isDisabled,
            busy: state === "processing",
          }}
          className={styles.overlay()}
        />
      </EaseView>
    </View>
  );
}
