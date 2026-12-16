import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import type { TaskDraft } from "@/features/tasks";
import { AppText, Button, Card, TextField } from "@/shared/components/ui";

import { MicButton } from "../components/MicButton";
import { OnboardingStepLayout } from "../components/OnboardingStepLayout";
import { TaskPreviewCard } from "../components/TaskPreviewCard";
import { SUGGESTED_PHRASE } from "../constants/onboarding.constants";
import { useVoiceTaskTrial } from "../hooks/useVoiceTaskTrial";

export type TryItStepProps = {
  onContinue: (task: TaskDraft) => void;
};

export function TryItStep({ onContinue }: TryItStepProps) {
  const [typedPhrase, setTypedPhrase] = useState("");
  const {
    status,
    task,
    permissionDenied,
    startListening,
    stopListening,
    submitTyped,
    reset,
  } = useVoiceTaskTrial();
  const [primaryForeground, muted] = useCSSVariable([
    "--color-primary-foreground",
    "--color-foreground-muted",
  ]) as [string, string];

  const handleReset = () => {
    setTypedPhrase("");
    reset();
  };

  if (status === "result" && task) {
    return (
      <OnboardingStepLayout
        footer={
          <View className="gap-2">
            <Button
              fullWidth
              rightIcon={
                <Ionicons
                  name="arrow-forward"
                  size={18}
                  color={primaryForeground}
                />
              }
              onPress={() => onContinue(task)}
            >
              Continue
            </Button>
            <Button variant="ghost" size="sm" onPress={handleReset}>
              Try another
            </Button>
          </View>
        }
      >
        <View className="w-full items-center gap-5">
          <View className="items-center gap-1.5">
            <AppText variant="title" className="text-center">
              Task created
            </AppText>
            <AppText tone="muted" className="text-center">
              {"Here's how it will look on your list."}
            </AppText>
          </View>
          <TaskPreviewCard task={task} />
        </View>
      </OnboardingStepLayout>
    );
  }

  const micState =
    status === "processing"
      ? "processing"
      : status === "listening"
        ? "listening"
        : "idle";
  const isProcessing = status === "processing";

  return (
    <OnboardingStepLayout keyboardAvoiding>
      <View className="items-center gap-2">
        <AppText variant="title" className="text-center">
          Try it
        </AppText>
        <AppText tone="muted" className="max-w-[300px] text-center">
          Tap the mic and say what you need to do.
        </AppText>
      </View>

      <Card padding="md" className="w-full items-center gap-2">
        <View className="flex-row items-center gap-1.5">
          <Ionicons
            name="chatbubble-ellipses-outline"
            size={14}
            color={muted}
          />
          <AppText variant="caption" tone="muted">
            Try saying
          </AppText>
        </View>
        <AppText variant="heading" className="text-center">
          {`"${SUGGESTED_PHRASE}"`}
        </AppText>
      </Card>

      {permissionDenied ? (
        <View className="w-full gap-3">
          <TextField
            label="Task phrase"
            value={typedPhrase}
            onChangeText={setTypedPhrase}
            placeholder={SUGGESTED_PHRASE}
            helper="Mic access is off. Type the phrase instead."
            leftIcon={
              <Ionicons name="create-outline" size={18} color={muted} />
            }
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => submitTyped(typedPhrase)}
            disabled={isProcessing}
          />
          <Button
            fullWidth
            loading={isProcessing}
            disabled={typedPhrase.trim().length === 0 || isProcessing}
            onPress={() => submitTyped(typedPhrase)}
          >
            Make task
          </Button>
        </View>
      ) : (
        <View className="items-center gap-3 py-2">
          <MicButton
            state={micState}
            onPress={
              status === "listening"
                ? stopListening
                : status === "idle"
                  ? startListening
                  : undefined
            }
            accessibilityLabel={
              status === "listening"
                ? "Stop listening"
                : status === "processing"
                  ? "Making your task"
                  : "Start recording a task"
            }
          />

          <View className="items-center gap-0.5">
            <AppText
              variant="label"
              tone={status === "idle" ? "default" : "primary"}
            >
              {status === "idle"
                ? "Tap to speak"
                : status === "listening"
                  ? "Listening…"
                  : "Making your task…"}
            </AppText>
            <AppText variant="caption" tone="muted" className="text-center">
              {status === "idle"
                ? "We only ask for the mic when you tap."
                : status === "listening"
                  ? "Say the phrase above."
                  : "Transcribing and finding the time."}
            </AppText>
          </View>
        </View>
      )}
    </OnboardingStepLayout>
  );
}
