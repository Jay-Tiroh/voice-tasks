import { useEffect, useRef, useState } from "react";
import { View } from "react-native";

import {
  formatVoiceLocale,
  MicButton,
  useVoiceCapture,
  VoiceIssuePanel,
} from "@/features/voice";
import {
  AppBottomSheet,
  AppText,
  Button,
  Card,
  type AppBottomSheetRef,
} from "@/shared/components/ui";

export type RecordNoteSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (transcript: string) => void;
  onTypeInstead?: () => void;
};

export function RecordNoteSheet({
  visible,
  onClose,
  onSave,
  onTypeInstead,
}: RecordNoteSheetProps) {
  const [finalTranscript, setFinalTranscript] = useState<string | null>(null);
  const sheetRef = useRef<AppBottomSheetRef>(null);
  const capture = useVoiceCapture({
    transcribeOnly: true,
    onTranscript: (transcript) => {
      const text = transcript.trim();

      if (text) {
        setFinalTranscript(text);
      }
    },
  });
  const { cancel, resumeListening, startListening, stopListening } = capture;

  useEffect(() => {
    if (!visible) {
      cancel();
      return;
    }

    cancel();
    void startListening();
  }, [cancel, startListening, visible]);

  const handleDismiss = () => {
    cancel();
    setFinalTranscript(null);
    onClose();
  };

  const handleCancel = () => {
    cancel();
    setFinalTranscript(null);
    sheetRef.current?.dismiss();
  };

  const handleDone = () => {
    const text = (finalTranscript ?? "").trim();

    if (!text) {
      return;
    }

    onSave(text);
    sheetRef.current?.dismiss();
  };

  const handleTypeInstead = () => {
    cancel();
    setFinalTranscript(null);
    sheetRef.current?.dismiss();
    onTypeInstead?.();
  };

  const handleMicPress = () => {
    if (capture.status === "listening") {
      if (capture.restartPaused) {
        resumeListening();
        return;
      }

      stopListening();
      return;
    }
  };

  const isListening = capture.status === "listening";
  const isPreparing = capture.status === "preparing";
  const isProcessing = capture.status === "processing";
  const isBusy = isPreparing || isProcessing;
  const hasFinal = finalTranscript !== null;
  const showIssue =
    capture.status === "idle" && capture.issue !== null && !hasFinal;
  const transcript = finalTranscript ?? capture.transcript;
  const micState = isListening ? "listening" : isBusy ? "processing" : "idle";
  const statusLabel = hasFinal
    ? "Transcript ready"
    : isListening
      ? capture.restartPaused
        ? "Paused"
        : "Listening…"
      : isProcessing
        ? "Finishing…"
        : "Getting ready…";
  const statusHint = hasFinal
    ? "Tap Done to save this as a note, or Cancel to discard it."
    : isListening
      ? capture.restartPaused
        ? "Tap the mic to resume, or Stop to use what you've said."
        : `${formatVoiceLocale(capture.locale, capture.localeFallback)} · Tap Stop when you're done`
      : isProcessing
        ? "Finishing your transcript. This should only take a moment."
        : "Checking on-device speech and microphone access.";

  return (
    <AppBottomSheet ref={sheetRef} visible={visible} onClose={handleDismiss}>
      <View className="gap-4 px-5 pt-2">
        <AppText variant="heading">Record note</AppText>

        {showIssue && capture.issue ? (
          <VoiceIssuePanel
            issue={capture.issue}
            onRetry={() => void startListening()}
            onType={handleTypeInstead}
          />
        ) : (
          <>
            <Card
              variant="muted"
              padding="md"
              className="min-h-24 w-full justify-center"
            >
              <AppText
                variant={transcript ? "body" : "caption"}
                tone={transcript ? "default" : "muted"}
                className="text-center"
              >
                {transcript ||
                  "Say something like “Call Mum tomorrow at 5, and buy milk”."}
              </AppText>
            </Card>

            <View className="items-center gap-3">
              <MicButton
                state={micState}
                onPress={
                  isListening
                    ? handleMicPress
                    : capture.status === "idle" && !hasFinal
                      ? () => void startListening()
                      : undefined
                }
                accessibilityLabel={
                  isListening
                    ? capture.restartPaused
                      ? "Resume listening"
                      : "Stop listening"
                    : isProcessing
                      ? "Finishing your note"
                      : "Start recording a note"
                }
              />
              <View className="items-center gap-1">
                <AppText
                  variant="label"
                  tone={isListening || hasFinal ? "primary" : "default"}
                >
                  {statusLabel}
                </AppText>
                <AppText variant="caption" tone="muted" className="text-center">
                  {statusHint}
                </AppText>
              </View>
            </View>

            {hasFinal ? (
              <Button fullWidth onPress={handleDone}>
                Done
              </Button>
            ) : isListening ? (
              <Button fullWidth onPress={stopListening}>
                Stop
              </Button>
            ) : (
              <Button fullWidth loading disabled>
                {isProcessing ? "Finishing…" : "Getting ready…"}
              </Button>
            )}
          </>
        )}

        <Button
          variant="ghost"
          size="sm"
          fullWidth
          onPress={handleCancel}
          accessibilityLabel="Cancel recording and discard transcript"
        >
          Cancel
        </Button>
      </View>
    </AppBottomSheet>
  );
}
