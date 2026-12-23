import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import type { TaskDraft } from "@/features/tasks";
import {
  formatVoiceLocale,
  MicButton,
  useVoiceCapture,
  VoiceIssuePanel,
} from "@/features/voice";
import { AppText, Button, Card, TextField } from "@/shared/components/ui";

import { OnboardingStepLayout } from "../components/OnboardingStepLayout";
import { TaskPreviewCard } from "../components/TaskPreviewCard";
import { SUGGESTED_PHRASE } from "../constants/onboarding.constants";

export type TryItStepProps = {
  onContinue: (task: TaskDraft) => void;
};

export function TryItStep({ onContinue }: TryItStepProps) {
  const capture = useVoiceCapture();
  const [typedMode, setTypedMode] = useState(false);
  const [typedPhrase, setTypedPhrase] = useState("");
  const [primaryForeground, muted] = useCSSVariable([
    "--color-primary-foreground",
    "--color-foreground-muted",
  ]) as [string, string];

  const handleReset = () => {
    setTypedPhrase("");
    setTypedMode(false);
    capture.cancel();
  };

  const handleTypeInstead = () => {
    capture.cancel();
    setTypedPhrase("");
    setTypedMode(true);
  };

  const handleUseVoiceInstead = () => {
    capture.cancel();
    setTypedPhrase("");
    setTypedMode(false);
  };

  const handleTypedSubmit = () => {
    if (!typedPhrase.trim()) {
      return;
    }

    capture.submitTyped(typedPhrase);
    setTypedPhrase("");
    setTypedMode(false);
  };

  const draft = capture.draft;

  if (capture.status === "draft" && draft) {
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
              onPress={() => onContinue(draft)}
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
          {capture.aiNoticeText ? (
            <AppText variant="caption" tone="muted" className="text-center">
              {capture.aiNoticeText}
            </AppText>
          ) : null}
          {capture.notice ? (
            <AppText variant="caption" tone="muted" className="text-center">
              {capture.notice}
            </AppText>
          ) : null}
          <TaskPreviewCard task={draft} />
        </View>
      </OnboardingStepLayout>
    );
  }

  const isListening = capture.status === "listening";
  const isBusy =
    capture.status === "preparing" || capture.status === "processing";
  const micState = isListening ? "listening" : isBusy ? "processing" : "idle";
  const hasIssue = capture.issue !== null && capture.status === "idle";

  return (
    <OnboardingStepLayout keyboardAvoiding>
      <View className="items-center gap-2">
        <AppText variant="title" className="text-center">
          Try it
        </AppText>
        <AppText tone="muted" className="max-w-[300px] text-center">
          Tap the mic and say what you need to do.
        </AppText>
        {capture.aiNoticeText ? (
          <AppText variant="caption" tone="muted" className="text-center">
            {capture.aiNoticeText}
          </AppText>
        ) : null}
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

      {typedMode ? (
        <View className="w-full gap-3">
          <TextField
            label="Task phrase"
            value={typedPhrase}
            onChangeText={setTypedPhrase}
            placeholder={SUGGESTED_PHRASE}
            helper="Date and time words are removed from the title."
            leftIcon={
              <Ionicons name="create-outline" size={18} color={muted} />
            }
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleTypedSubmit}
            disabled={isBusy}
          />
          <Button
            fullWidth
            loading={isBusy}
            disabled={typedPhrase.trim().length === 0 || isBusy}
            onPress={handleTypedSubmit}
          >
            Make task
          </Button>
          <Button variant="ghost" size="sm" onPress={handleUseVoiceInstead}>
            Use voice instead
          </Button>
        </View>
      ) : hasIssue && capture.issue ? (
        <VoiceIssuePanel
          issue={capture.issue}
          onRetry={() => void capture.startListening()}
          onType={handleTypeInstead}
        />
      ) : (
        <View className="w-full items-center gap-3 py-2">
          <MicButton
            state={micState}
            onPress={
              isListening
                ? capture.restartPaused
                  ? capture.resumeListening
                  : capture.stopListening
                : capture.status === "idle"
                  ? () => void capture.startListening()
                  : undefined
            }
            accessibilityLabel={
              isListening
                ? capture.restartPaused
                  ? "Resume listening"
                  : "Stop listening"
                : isBusy
                  ? "Making your task"
                  : "Start recording a task"
            }
          />

          <View className="items-center gap-0.5">
            <AppText
              variant="label"
              tone={capture.status === "idle" ? "default" : "primary"}
            >
              {capture.status === "idle"
                ? "Tap to speak"
                : isListening
                  ? "Listening…"
                  : capture.status === "processing"
                    ? "Finishing…"
                    : "Getting ready…"}
            </AppText>
            <AppText variant="caption" tone="muted" className="text-center">
              {capture.status === "idle"
                ? "Speech stays on this device."
                : isListening
                  ? formatVoiceLocale(capture.locale, capture.localeFallback)
                  : capture.status === "processing"
                    ? "Transcribing on this device."
                    : "Checking on-device speech."}
            </AppText>
          </View>

          {capture.transcript ? (
            <Card variant="muted" padding="md" className="w-full">
              <AppText variant="body" className="text-center">
                {capture.transcript}
              </AppText>
            </Card>
          ) : null}

          <Button variant="ghost" size="sm" onPress={handleTypeInstead}>
            Type instead
          </Button>
        </View>
      )}
    </OnboardingStepLayout>
  );
}
