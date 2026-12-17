import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";

import { type TaskDraft, useTasksStore } from "@/features/tasks";
import { Screen } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { OnboardingHeader } from "../components/OnboardingHeader";
import { ReadyStep } from "../components/ReadyStep";
import { TryItStep } from "../components/TryItStep";
import { WelcomeStep } from "../components/WelcomeStep";
import { useOnboardingStore } from "../store/onboarding.store";
import type { OnboardingStep } from "../types/onboarding.types";

export function OnboardingScreen() {
  const [step, setStep] = useState<OnboardingStep>("welcome");
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const completeOnboarding = useOnboardingStore(
    (state) => state.completeOnboarding,
  );
  const addTask = useTasksStore((state) => state.addTask);
  const reducedMotion = useReducedMotion();

  const finish = () => {
    completeOnboarding();
    router.replace("/");
  };

  const handleTaskReady = (task: TaskDraft) => {
    setTaskDraft(task);
    setStep("ready");
  };

  const handleGetStarted = () => {
    if (taskDraft) {
      addTask(taskDraft, { requestNotificationPermission: false });
    }

    finish();
  };

  return (
    <Screen edges={["top", "bottom", "left", "right"]}>
      <View className="flex-1">
        <OnboardingHeader
          step={step}
          showSkip={step !== "ready"}
          onSkip={finish}
        />

        <EaseView
          key={step}
          className="flex-1"
          initialAnimate={{ opacity: 0, translateY: 14 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={
            reducedMotion
              ? { type: "none" }
              : { type: "timing", duration: 280, easing: "easeOut" }
          }
        >
          {step === "welcome" ? (
            <WelcomeStep onContinue={() => setStep("try")} />
          ) : null}
          {step === "try" ? <TryItStep onContinue={handleTaskReady} /> : null}
          {step === "ready" && taskDraft ? (
            <ReadyStep task={taskDraft} onGetStarted={handleGetStarted} />
          ) : null}
        </EaseView>
      </View>
    </Screen>
  );
}
