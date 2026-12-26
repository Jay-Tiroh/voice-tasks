import { ArrowLeft } from "phosphor-react-native";
import { View } from "react-native";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { Button, IconButton } from "@/shared/components/ui";

import {
  ONBOARDING_STEPS,
  type OnboardingStep,
} from "../types/onboarding.types";

const headerStyles = tv({
  slots: {
    root: "flex-row items-center justify-between gap-3 px-6 pb-2 pt-2",
    left: "flex-row items-center gap-1",
    dots: "flex-row items-center gap-1.5",
    backSlot: "h-9 w-9",
    skipSlot: "h-9 min-w-12 items-end justify-center",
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
  onBack?: () => void;
};

export function OnboardingHeader({
  step,
  showSkip,
  onSkip,
  onBack,
}: OnboardingHeaderProps) {
  const styles = headerStyles();
  const activeIndex = ONBOARDING_STEPS.indexOf(step);
  const [foreground] = useCSSVariable(["--color-foreground"]) as [string];

  return (
    <View className={styles.root()}>
      <View className={styles.left()}>
        {onBack ? (
          <IconButton
            variant="ghost"
            size="md"
            accessibilityLabel="Go back"
            onPress={onBack}
            icon={<ArrowLeft size={20} color={foreground} weight="bold" />}
          />
        ) : (
          <View className={styles.backSlot()} />
        )}

        <View
          className={styles.dots()}
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Onboarding progress"
          accessibilityValue={{
            min: 1,
            max: ONBOARDING_STEPS.length,
            now: activeIndex + 1,
          }}
        >
          {ONBOARDING_STEPS.map((item, index) => (
            <View
              key={item}
              className={stepDotStyles({ active: index === activeIndex })}
            />
          ))}
        </View>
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
