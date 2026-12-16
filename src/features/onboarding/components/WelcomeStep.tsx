import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText, Button } from "@/shared/components/ui";

import { OnboardingStepLayout } from "../components/OnboardingStepLayout";
import { VoiceToTaskAnimation } from "../components/VoiceToTaskAnimation";

export type WelcomeStepProps = {
  onContinue: () => void;
};

export function WelcomeStep({ onContinue }: WelcomeStepProps) {
  const [primaryForeground] = useCSSVariable([
    "--color-primary-foreground",
  ]) as [string];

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
          onPress={onContinue}
        >
          Try it
        </Button>
      }
    >
      <VoiceToTaskAnimation />

      <View className="items-center gap-3">
        <AppText variant="display" className="text-center">
          {"Say it. It's a task."}
        </AppText>
        <AppText tone="muted" className="max-w-[300px] text-center">
          Speak naturally. We turn your words into a task with the right date
          and time.
        </AppText>
      </View>
    </OnboardingStepLayout>
  );
}
