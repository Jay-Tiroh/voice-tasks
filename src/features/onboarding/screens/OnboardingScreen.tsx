import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { BackHandler, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";

import { useProfileStore } from "@/core/profile";
import { type TaskDraft, useTasksStore } from "@/features/tasks";
import { Screen } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { NameStep } from "../components/NameStep";
import { OnboardingHeader } from "../components/OnboardingHeader";
import { ReadyStep } from "../components/ReadyStep";
import { TryItStep } from "../components/TryItStep";
import { WelcomeStep } from "../components/WelcomeStep";
import { useOnboardingStore } from "../store/onboarding.store";
import {
  ONBOARDING_STEPS,
  type OnboardingStep,
} from "../types/onboarding.types";

export function OnboardingScreen() {
  const [step, setStep] = useState<OnboardingStep>("welcome");
  const [taskDraft, setTaskDraft] = useState<TaskDraft | null>(null);
  const completeOnboarding = useOnboardingStore(
    (state) => state.completeOnboarding,
  );
  const profileName = useProfileStore((state) => state.name);
  const setProfileName = useProfileStore((state) => state.setName);
  const addTask = useTasksStore((state) => state.addTask);
  const reducedMotion = useReducedMotion();
  const stepIndex = ONBOARDING_STEPS.indexOf(step);

  const finish = useCallback(() => {
    completeOnboarding();
    router.replace("/");
  }, [completeOnboarding]);

  const goBack = useCallback(() => {
    if (stepIndex <= 0) {
      return false;
    }

    if (step === "ready") {
      setTaskDraft(null);
    }

    setStep(ONBOARDING_STEPS[stepIndex - 1]);
    return true;
  }, [step, stepIndex]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        if (stepIndex <= 0) {
          return false;
        }

        return goBack();
      },
    );

    return () => subscription.remove();
  }, [goBack, stepIndex]);

  const handleTaskReady = (task: TaskDraft) => {
    setTaskDraft(task);
    setStep("ready");
  };

  const handleNameContinue = (name: string) => {
    const saved = setProfileName(name);

    if (saved) {
      setStep("try");
    }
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
          onBack={stepIndex > 0 ? goBack : undefined}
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
            <WelcomeStep onContinue={() => setStep("name")} />
          ) : null}
          {step === "name" ? (
            <NameStep
              initialName={profileName}
              onContinue={handleNameContinue}
            />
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
