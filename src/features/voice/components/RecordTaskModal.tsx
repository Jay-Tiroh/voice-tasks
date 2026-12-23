import { Ionicons } from "@expo/vector-icons";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ComponentType,
} from "react";
import { BackHandler, Keyboard, Platform, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import {
  AppText,
  Button,
  Card,
  IconButton,
  TextField,
} from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { useVoiceCapture } from "../hooks/useVoiceCapture";
import type {
  VoiceDraft,
  VoiceScheduleEditorProps,
} from "../types/voice.types";
import { formatVoiceLocale } from "../utils/voice-locale";
import { MicButton } from "./MicButton";
import { VoiceIssuePanel } from "./VoiceIssuePanel";

export type RecordTaskModalProps = {
  visible: boolean;
  onClose: () => void;
  onSave: (drafts: VoiceDraft[]) => void;
  ScheduleEditor: ComponentType<VoiceScheduleEditorProps>;
};

export function RecordTaskModal({
  visible,
  onClose,
  onSave,
  ScheduleEditor,
}: RecordTaskModalProps) {
  const capture = useVoiceCapture();
  const {
    abort,
    cancel,
    removeDraftAt,
    resumeListening,
    startListening,
    stopListening,
    submitTyped,
    updateDraftAt,
  } = capture;
  const [typedMode, setTypedMode] = useState(false);
  const [typedPhrase, setTypedPhrase] = useState("");
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  const keyboardVisibleRef = useRef(false);
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [foreground, placeholder, background, border] = useCSSVariable([
    "--color-foreground",
    "--color-placeholder",
    "--color-background",
    "--color-border",
  ]) as [string, string, string, string];

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      keyboardVisibleRef.current = false;
      return;
    }

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        abort();
        sheetRef.current?.dismiss();
        return true;
      },
    );

    return () => subscription.remove();
  }, [visible, abort]);

  useEffect(() => {
    if (!visible || Platform.OS !== "android") {
      return;
    }

    const measureOverlap = (keyboardTop: number) => {
      const node = contentRef.current;

      if (!node) {
        return;
      }

      node.measureInWindow((_x, y, _width, height) => {
        const overlap = Math.max(0, y + height - keyboardTop);

        setKeyboardOverlap(overlap > 0 ? overlap + 12 : 0);
      });
    };

    const showSubscription = Keyboard.addListener(
      "keyboardDidShow",
      (event) => {
        if (keyboardVisibleRef.current) {
          return;
        }

        keyboardVisibleRef.current = true;
        const keyboardTop = event.endCoordinates.screenY;

        requestAnimationFrame(() => measureOverlap(keyboardTop));
      },
    );
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      keyboardVisibleRef.current = false;
      setKeyboardOverlap(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [visible]);

  const handleDismiss = () => {
    cancel();
    setTypedMode(false);
    setTypedPhrase("");
    setKeyboardOverlap(0);
    onClose();
  };

  const handleSheetChange = (index: number) => {
    if (index === -1) {
      abort();
    }
  };

  const closeSheet = () => {
    abort();
    sheetRef.current?.dismiss();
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

    if (capture.status === "idle") {
      void startListening();
    }
  };

  const handleTypeInstead = () => {
    cancel();
    setTypedPhrase("");
    setTypedMode(true);
  };

  const handleUseVoiceInstead = () => {
    cancel();
    setTypedPhrase("");
    setTypedMode(false);
  };

  const handleTypedSubmit = () => {
    if (!typedPhrase.trim()) {
      return;
    }

    submitTyped(typedPhrase);
    setTypedPhrase("");
    setTypedMode(false);
  };

  const handleSave = () => {
    const drafts = capture.drafts
      .map((draft) => ({
        title: draft.title.trim(),
        dueAt: draft.dueAt,
        hasTime: draft.dueAt !== null && draft.hasTime,
        priority: draft.priority,
      }))
      .filter((draft) => draft.title.length > 0);

    if (drafts.length !== capture.drafts.length || drafts.length === 0) {
      return;
    }

    onSave(drafts);
    closeSheet();
  };

  const handleDiscard = () => {
    closeSheet();
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.4}
        pressBehavior="close"
      />
    ),
    [],
  );

  const hasIssue = capture.issue !== null && capture.status === "idle";
  const viewKey = typedMode ? "typed" : hasIssue ? "issue" : capture.status;
  const transition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 200, easing: "easeOut" } as const);
  const isListening = capture.status === "listening";
  const isBusy =
    capture.status === "preparing" || capture.status === "processing";
  const micState = isListening ? "listening" : isBusy ? "processing" : "idle";
  const headerTitle = typedMode
    ? "Type a task"
    : capture.status === "draft"
      ? capture.drafts.length > 1
        ? "Review tasks"
        : "Review task"
      : "Voice task";

  const renderIdle = () => (
    <View className="items-center gap-4">
      <MicButton
        state="idle"
        onPress={handleMicPress}
        accessibilityLabel="Start recording a task"
      />
      <View className="items-center gap-1">
        <AppText variant="label">Tap to record</AppText>
        <AppText tone="muted" className="max-w-[280px] text-center">
          Runs on this device. Audio is not sent to a server or saved.
        </AppText>
      </View>
      <Button variant="ghost" size="sm" onPress={handleTypeInstead}>
        Type instead
      </Button>
    </View>
  );

  const renderListening = () => (
    <View className="items-center gap-4">
      <Card
        variant="muted"
        padding="md"
        className="min-h-20 w-full justify-center"
      >
        <AppText
          variant={capture.transcript ? "body" : "caption"}
          tone={capture.transcript ? "default" : "muted"}
          className="text-center"
        >
          {capture.transcript || "Say something like “Call Mum tomorrow at 5”."}
        </AppText>
      </Card>

      {capture.notice ? (
        <AppText variant="caption" tone="muted" className="text-center">
          {capture.notice}
        </AppText>
      ) : null}

      <MicButton
        state={micState}
        onPress={isListening ? handleMicPress : undefined}
        accessibilityLabel={
          isListening
            ? capture.restartPaused
              ? "Resume listening"
              : "Stop listening"
            : capture.status === "processing"
              ? "Finishing your task"
              : "Getting speech recognition ready"
        }
      />

      <View className="items-center gap-1">
        <AppText variant="label" tone={isListening ? "primary" : "default"}>
          {isListening
            ? capture.restartPaused
              ? "Paused"
              : "Listening…"
            : capture.status === "processing"
              ? "Processing…"
              : "Getting ready…"}
        </AppText>
        <AppText variant="caption" tone="muted" className="text-center">
          {isListening
            ? capture.restartPaused
              ? "Tap the mic to resume, or Stop to review what you've said."
              : `${formatVoiceLocale(capture.locale, capture.localeFallback)} · Tap Stop when you're done`
            : capture.status === "processing"
              ? "Turning your words into tasks. This should only take a moment."
              : "Checking on-device speech and microphone access."}
        </AppText>
      </View>

      <Button
        fullWidth
        disabled={!isListening}
        onPress={stopListening}
        accessibilityLabel="Stop listening and review tasks"
      >
        {isListening
          ? "Stop"
          : capture.status === "processing"
            ? "Processing…"
            : "Getting ready…"}
      </Button>

      <View className="flex-row items-center gap-2">
        <Button variant="ghost" size="sm" onPress={handleTypeInstead}>
          Type instead
        </Button>
        <Button variant="ghost" size="sm" onPress={closeSheet}>
          Cancel
        </Button>
      </View>
    </View>
  );

  const renderTyped = () => (
    <View className="gap-3">
      <TextField
        label="Task phrase"
        value={typedPhrase}
        onChangeText={setTypedPhrase}
        placeholder="Call Mum tomorrow at 5"
        helper="Date and time words are removed from the title."
        leftIcon={
          <Ionicons name="create-outline" size={18} color={placeholder} />
        }
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleTypedSubmit}
      />
      <Button
        fullWidth
        disabled={typedPhrase.trim().length === 0}
        onPress={handleTypedSubmit}
      >
        Create draft
      </Button>
      <View className="flex-row gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="flex-1"
          onPress={handleUseVoiceInstead}
        >
          Use voice instead
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="flex-1"
          onPress={closeSheet}
        >
          Cancel
        </Button>
      </View>
    </View>
  );

  const renderIssue = () => {
    if (!capture.issue) {
      return null;
    }

    return (
      <View className="gap-3">
        <VoiceIssuePanel
          issue={capture.issue}
          onRetry={() => void startListening()}
          onType={handleTypeInstead}
        />
        <Button variant="ghost" size="sm" fullWidth onPress={closeSheet}>
          Cancel
        </Button>
      </View>
    );
  };

  const renderDraft = () => {
    const drafts = capture.drafts;
    const canSave =
      drafts.length > 0 &&
      drafts.every((draft) => draft.title.trim().length > 0);

    return (
      <View className="gap-4">
        {capture.notice ? (
          <AppText variant="caption" tone="muted">
            {capture.notice}
          </AppText>
        ) : null}

        {drafts.length === 0 ? (
          <AppText tone="muted" className="py-4 text-center">
            No tasks left. Record again or discard this draft.
          </AppText>
        ) : (
          <View className="gap-3">
            {drafts.map((draft, index) => (
              <Card key={index} variant="muted" padding="sm" className="gap-3">
                <View className="flex-row items-center justify-between gap-2">
                  <AppText variant="label">
                    {drafts.length > 1
                      ? `Task ${index + 1} of ${drafts.length}`
                      : "Task"}
                  </AppText>
                  <IconButton
                    variant="ghost"
                    accessibilityLabel={`Remove task ${index + 1}`}
                    onPress={() => removeDraftAt(index)}
                    icon={
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={foreground}
                      />
                    }
                  />
                </View>

                <TextField
                  label="Task title"
                  value={draft.title}
                  onChangeText={(title) => updateDraftAt(index, { title })}
                  placeholder="What needs doing?"
                  leftIcon={
                    <Ionicons
                      name="create-outline"
                      size={18}
                      color={placeholder}
                    />
                  }
                  returnKeyType="done"
                />

                <View className="gap-1.5">
                  <AppText variant="label">Schedule</AppText>
                  <ScheduleEditor
                    dueAt={draft.dueAt}
                    hasTime={draft.hasTime}
                    onChange={(value) => updateDraftAt(index, value)}
                  />
                  {!draft.dueAt ? (
                    <AppText variant="caption" tone="muted">
                      No date set — this task will go to Unscheduled.
                    </AppText>
                  ) : null}
                  {draft.priority ? (
                    <AppText variant="caption" tone="muted">
                      Priority: {draft.priority}
                    </AppText>
                  ) : null}
                </View>
              </Card>
            ))}
          </View>
        )}

        <View className="flex-row gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            onPress={handleDiscard}
          >
            Discard
          </Button>
          <Button className="flex-1" disabled={!canSave} onPress={handleSave}>
            {drafts.length > 1 ? `Save ${drafts.length} tasks` : "Save"}
          </Button>
        </View>
      </View>
    );
  };

  const renderContent = () => {
    if (typedMode) {
      return renderTyped();
    }

    if (hasIssue) {
      return renderIssue();
    }

    if (capture.status === "draft") {
      return renderDraft();
    }

    if (capture.status === "idle") {
      return renderIdle();
    }

    return renderListening();
  };

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      onChange={handleSheetChange}
      backgroundStyle={{
        backgroundColor: background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      handleIndicatorStyle={{ backgroundColor: border }}
    >
      <BottomSheetView>
        <View
          style={{
            paddingBottom: insets.bottom + 20 + keyboardOverlap,
          }}
        >
          <View ref={contentRef} className="gap-4 px-5 pt-2">
            <View className="flex-row items-center justify-between">
              <AppText variant="heading">{headerTitle}</AppText>
              <IconButton
                variant="ghost"
                accessibilityLabel="Close voice task sheet"
                onPress={closeSheet}
                icon={<Ionicons name="close" size={20} color={foreground} />}
              />
            </View>

            {capture.aiNoticeText ? (
              <AppText variant="caption" tone="muted">
                {capture.aiNoticeText}
              </AppText>
            ) : null}

            <EaseView
              key={viewKey}
              initialAnimate={
                reducedMotion
                  ? { opacity: 1, translateY: 0 }
                  : { opacity: 0, translateY: 8 }
              }
              animate={{ opacity: 1, translateY: 0 }}
              transition={transition}
            >
              {renderContent()}
            </EaseView>
          </View>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
