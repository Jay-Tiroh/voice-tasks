import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { AppText } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { SUGGESTED_PHRASE } from "../constants/onboarding.constants";
import { WaveformBars } from "./WaveformBars";

const CYCLE_MS = 1900;

const animationStyles = tv({
  slots: {
    root: "relative h-56 w-full items-center justify-center",
    glow: "absolute h-44 w-44 rounded-full bg-primary-soft",
    layer: "absolute w-[230px] items-center",
    voiceCard:
      "w-full flex-row items-center gap-3 rounded-2xl bg-surface px-4 py-3 shadow-sm",
    voiceText: "flex-1",
    taskCard: "w-full rounded-2xl bg-surface p-4 shadow-sm",
    taskRow: "flex-row items-center gap-3",
    check: "h-9 w-9 items-center justify-center rounded-full bg-primary-soft",
    taskText: "flex-1 gap-0.5",
    meta: "flex-row items-center gap-1.5",
  },
});

export function VoiceToTaskAnimation() {
  const styles = animationStyles();
  const reducedMotion = useReducedMotion();
  const [animateTask, setAnimateTask] = useState(false);
  const [primary, muted] = useCSSVariable([
    "--color-primary",
    "--color-foreground-muted",
  ]) as [string, string];

  useEffect(() => {
    if (reducedMotion) {
      return;
    }

    const timer = setInterval(() => {
      setAnimateTask((value) => !value);
    }, CYCLE_MS);

    return () => {
      clearInterval(timer);
    };
  }, [reducedMotion]);

  const showTask = reducedMotion || animateTask;

  const layerTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 420, easing: "easeInOut" } as const);
  const taskTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({
        type: "spring",
        damping: 17,
        stiffness: 190,
        mass: 0.8,
      } as const);

  return (
    <View
      className={styles.root()}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <EaseView
        className={styles.glow()}
        initialAnimate={{ opacity: 0.55, scale: 0.94 }}
        animate={{ opacity: 0.85, scale: 1.06 }}
        transition={
          reducedMotion
            ? { type: "none" }
            : {
                type: "timing",
                duration: 2400,
                easing: "easeInOut",
                loop: "reverse",
              }
        }
      />

      <EaseView
        className={styles.layer()}
        initialAnimate={{ opacity: 1, translateY: 0, scale: 1 }}
        animate={{
          opacity: showTask ? 0 : 1,
          translateY: showTask ? -18 : 0,
          scale: showTask ? 0.96 : 1,
        }}
        transition={layerTransition}
      >
        <View className={styles.voiceCard()}>
          <WaveformBars active barCount={4} />
          <AppText
            variant="label"
            className={styles.voiceText()}
            numberOfLines={2}
          >
            {SUGGESTED_PHRASE}
          </AppText>
        </View>
      </EaseView>

      <EaseView
        className={styles.layer()}
        initialAnimate={{ opacity: 0, translateY: 22, scale: 0.94 }}
        animate={{
          opacity: showTask ? 1 : 0,
          translateY: showTask ? 0 : 22,
          scale: showTask ? 1 : 0.94,
        }}
        transition={taskTransition}
      >
        <View className={styles.taskCard()}>
          <View className={styles.taskRow()}>
            <View className={styles.check()}>
              <Ionicons name="checkmark" size={18} color={primary} />
            </View>
            <View className={styles.taskText()}>
              <AppText variant="heading" numberOfLines={1}>
                Call Mum
              </AppText>
              <View className={styles.meta()}>
                <Ionicons name="calendar-outline" size={12} color={muted} />
                <AppText variant="caption" tone="muted">
                  Tomorrow · 5:00 PM
                </AppText>
              </View>
            </View>
          </View>
        </View>
      </EaseView>
    </View>
  );
}
