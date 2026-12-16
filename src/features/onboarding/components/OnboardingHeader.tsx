import { View } from "react-native";
import { tv } from "tailwind-variants";

import { Button } from "@/shared/components/ui";

import {
  ONBOARDING_STEPS,
  type OnboardingStep,
} from "../types/onboarding.types";

const headerStyles = tv({
  slots: {
    root: "flex-row items-center justify-between gap-3 px-6 pb-2 pt-2",
    dots: "flex-row items-center gap-1.5",
    skipSlot: "h-8 min-w-12 items-end justify-center",
  },
});

const stepDotStyles = tv({
  base: "h-1.5 rounded-full",
  variants: {
    active: {
      true: "w-5 bg-primary",
      false: "w-1.5 bg-surface-muted",
    },
  },
  defaultVariants: {
    active: false,
  },
});

export type OnboardingHeaderProps = {
  step: OnboardingStep;
  showSkip: boolean;
  onSkip: () => void;
};

export function OnboardingHeader({
  step,
  showSkip,
  onSkip,
}: OnboardingHeaderProps) {
  const styles = headerStyles();
  const activeIndex = ONBOARDING_STEPS.indexOf(step);

  return (
    <View className={styles.root()}>
      <View
        className={styles.dots()}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {ONBOARDING_STEPS.map((item, index) => (
          <View
            key={item}
            className={stepDotStyles({ active: index === activeIndex })}
          />
        ))}
      </View>

      {showSkip ? (
        <Button
          variant="ghost"
          size="sm"
          onPress={onSkip}
          accessibilityLabel="Skip onboarding"
        >
          Skip
        </Button>
      ) : (
        <View className={styles.skipSlot()} />
      )}
    </View>
  );
}
