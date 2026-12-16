import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useCSSVariable } from "uniwind";

import type { TaskDraft } from "@/features/tasks";
import { AppText, Button } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { OnboardingStepLayout } from "../components/OnboardingStepLayout";
import { TaskPreviewCard } from "../components/TaskPreviewCard";

export type ReadyStepProps = {
  task: TaskDraft;
  onGetStarted: () => void;
};

export function ReadyStep({ task, onGetStarted }: ReadyStepProps) {
  const reducedMotion = useReducedMotion();
  const [primary, primaryForeground] = useCSSVariable([
    "--color-primary",
    "--color-primary-foreground",
  ]) as [string, string];

  return (
    <OnboardingStepLayout
      footer={
        <Button
          fullWidth
          rightIcon={
            <Ionicons
              name="arrow-forward"
              size={18}
              color={primaryForeground}
            />
          }
          onPress={onGetStarted}
        >
          Get started
        </Button>
      }
    >
      <EaseView
        className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft shadow-sm"
        initialAnimate={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={
          reducedMotion
            ? { type: "none" }
            : { type: "spring", damping: 14, stiffness: 240, mass: 0.8 }
        }
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Ionicons name="checkmark" size={30} color={primary} />
      </EaseView>

      <View className="items-center gap-2">
        <AppText variant="title" className="text-center">
          {"You're all set."}
        </AppText>
        <AppText tone="muted" className="max-w-[300px] text-center">
          Your first task is waiting on the Today list.
        </AppText>
      </View>

      <TaskPreviewCard task={task} />
    </OnboardingStepLayout>
  );
}
