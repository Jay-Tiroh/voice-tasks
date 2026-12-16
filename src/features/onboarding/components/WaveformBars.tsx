import { View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

const BAR_HEIGHTS = [10, 17, 12, 21, 14, 18, 9];
const BAR_DURATIONS = [520, 680, 600, 740, 560, 700, 620];

const waveformStyles = tv({
  slots: {
    root: "flex-row items-center gap-1",
    bar: "w-[3px] rounded-full bg-primary",
  },
});

export type WaveformBarsProps = {
  active?: boolean;
  barCount?: number;
  className?: string;
};

export function WaveformBars({
  active = false,
  barCount = 5,
  className,
}: WaveformBarsProps) {
  const styles = waveformStyles();
  const reducedMotion = useReducedMotion();
  const animated = active && !reducedMotion;
  const heights = BAR_HEIGHTS.slice(0, barCount);

  return (
    <View
      className={styles.root({ className })}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {heights.map((height, index) => (
        <EaseView
          key={index}
          className={styles.bar()}
          style={{ height }}
          transformOrigin={{ x: 0.5, y: 1 }}
          initialAnimate={{ scaleY: animated ? 0.35 : 0.55 }}
          animate={{ scaleY: animated ? 1 : 0.55 }}
          transition={
            animated
              ? {
                  type: "timing",
                  duration: BAR_DURATIONS[index % BAR_DURATIONS.length],
                  easing: "easeInOut",
                  loop: "reverse",
                  delay: index * 70,
                }
              : { type: "none" }
          }
        />
      ))}
    </View>
  );
}
