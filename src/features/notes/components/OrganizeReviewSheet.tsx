import { X } from "phosphor-react-native";
import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { formatTaskDate, formatTaskTime } from "@/features/tasks";
import type {
  OrganizeAnswer,
  OrganizedNoteResult,
  VoiceDraft,
} from "@/features/voice";
import {
  AppBottomSheet,
  AppText,
  Button,
  Card,
  Checkbox,
  IconButton,
  SectionLabel,
  SheetTextField,
  type AppBottomSheetRef,
} from "@/shared/components/ui";
import { useKeyboardVisible } from "@/shared/hooks/useKeyboardVisible";

export type OrganizeAcceptPayload = {
  title: string;
  body: string;
  tasks: VoiceDraft[];
};

export type OrganizeReviewSheetProps = {
  visible: boolean;
  result: OrganizedNoteResult | null;
  loading: boolean;
  fallbackNotice: string | null;
  onSubmitAnswers: (
    answers: OrganizeAnswer[],
    skippedQuestions: string[],
  ) => void;
  onAccept: (payload: OrganizeAcceptPayload) => void;
  onClose: () => void;
};

function formatDraftDate(draft: VoiceDraft): string {
  if (!draft.dueAt) {
    return "Inbox";
  }

  const date = formatTaskDate(draft.dueAt);

  if (!date) {
    return "Inbox";
  }

  if (draft.hasTime) {
    const time = formatTaskTime(draft.dueAt);

    return time ? `${date} · ${time}` : date;
  }

  return date;
}

export function OrganizeReviewSheet({
  visible,
  result,
  loading,
  fallbackNotice,
  onSubmitAnswers,
  onAccept,
  onClose,
}: OrganizeReviewSheetProps) {
  const sheetRef = useRef<AppBottomSheetRef>(null);
  const keyboardVisible = useKeyboardVisible();
  const [lastResult, setLastResult] = useState(result);
  const [editedTitle, setEditedTitle] = useState(result?.title ?? "");
  const [editedBody, setEditedBody] = useState(result?.organizedNote ?? "");
  const [excluded, setExcluded] = useState<Set<number>>(() => new Set());
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [foreground] = useCSSVariable(["--color-foreground"]) as [string];

  if (result !== lastResult) {
    setLastResult(result);
    setEditedTitle(result?.title ?? "");
    setEditedBody(result?.organizedNote ?? "");
    setExcluded(new Set());
    setAnswers({});
  }

  const handleDismiss = () => {
    onClose();
  };

  const handleToggleTask = (index: number, checked: boolean) => {
    setExcluded((current) => {
      const next = new Set(current);

      if (checked) {
        next.delete(index);
      } else {
        next.add(index);
      }

      return next;
    });
  };

  const handleAnswerChange = (index: number, value: string) => {
    setAnswers((current) => ({ ...current, [index]: value }));
  };

  const handleSubmitAnswers = () => {
    if (!result) {
      return;
    }

    const answered: OrganizeAnswer[] = [];
    const skipped: string[] = [];

    result.questions.forEach((question, index) => {
      const answer = (answers[index] ?? "").trim();

      if (answer) {
        answered.push({ question, answer });
      } else {
        skipped.push(question);
      }
    });

    onSubmitAnswers(answered, skipped);
  };

  const handleAccept = () => {
    if (!result) {
      return;
    }

    const title = editedTitle.trim() || result.title;
    const selectedTasks = result.tasks.filter(
      (_task, index) => !excluded.has(index),
    );

    onAccept({
      title,
      body: editedBody,
      tasks: selectedTasks,
    });
  };

  const questions = result?.questions ?? [];
  const tasks = result?.tasks ?? [];
  const scrollMaxHeight = keyboardVisible ? 200 : 340;

  return (
    <AppBottomSheet
      ref={sheetRef}
      visible={visible}
      onClose={handleDismiss}
      maxDynamicContentSize={680}
    >
      <View className="gap-4 px-5 pt-2">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <AppText variant="heading">Organize note</AppText>
            <AppText variant="caption" tone="muted">
              {loading
                ? "Organizing with AI…"
                : "Review the note and tasks before applying."}
            </AppText>
          </View>
          <IconButton
            variant="ghost"
            accessibilityLabel="Close organize review"
            onPress={() => sheetRef.current?.dismiss()}
            icon={<X size={18} color={foreground} weight="bold" />}
          />
        </View>

        {fallbackNotice ? (
          <AppText variant="caption" tone="muted">
            {fallbackNotice}
          </AppText>
        ) : null}

        <ScrollView
          style={{ maxHeight: scrollMaxHeight }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-4 pb-1">
            <SheetTextField
              label="Title"
              value={editedTitle}
              onChangeText={setEditedTitle}
              placeholder="Note title"
              returnKeyType="done"
            />

            <SheetTextField
              label="Organized note"
              value={editedBody}
              onChangeText={setEditedBody}
              placeholder="Organized note text"
              multiline
            />

            <View className="gap-2">
              <SectionLabel>Tasks</SectionLabel>
              {tasks.length > 0 ? (
                tasks.map((task, index) => (
                  <View
                    key={`${task.title}-${task.dueAt ?? "inbox"}-${index}`}
                    className="min-h-[60px] flex-row items-center gap-3 rounded-[22px] bg-surface px-4 py-2"
                  >
                    <Checkbox
                      size="sm"
                      checked={!excluded.has(index)}
                      onCheckedChange={(checked) =>
                        handleToggleTask(index, checked)
                      }
                      accessibilityLabel={`Include task ${task.title}`}
                    />
                    <AppText
                      variant="label"
                      className="flex-1 text-[15px]"
                      numberOfLines={2}
                    >
                      {task.title}
                    </AppText>
                    <AppText
                      variant="caption"
                      tone="muted"
                      className="shrink-0 font-lexend-medium text-[12px]"
                    >
                      {formatDraftDate(task)}
                    </AppText>
                  </View>
                ))
              ) : (
                <AppText variant="caption" tone="muted">
                  No tasks found.
                </AppText>
              )}
            </View>

            {questions.length > 0 ? (
              <View className="gap-3">
                <View className="gap-1">
                  <SectionLabel>Questions</SectionLabel>
                  <AppText variant="caption" tone="muted">
                    Answer to refine the note. Leave a question blank to skip
                    it.
                  </AppText>
                </View>

                <View className="gap-3">
                  {questions.map((question, index) => (
                    <SheetTextField
                      key={`${question}-${index}`}
                      label={question}
                      value={answers[index] ?? ""}
                      onChangeText={(value) => handleAnswerChange(index, value)}
                      placeholder="Type your answer"
                      multiline
                    />
                  ))}
                </View>

                <Button
                  variant="secondary"
                  fullWidth
                  loading={loading}
                  onPress={handleSubmitAnswers}
                >
                  Re-run with answers
                </Button>
              </View>
            ) : null}

            {loading ? (
              <Card variant="muted" padding="sm">
                <AppText variant="caption" tone="muted" className="text-center">
                  Organizing with AI…
                </AppText>
              </Card>
            ) : null}
          </View>
        </ScrollView>

        <View className="flex-row gap-3">
          <Button
            variant="secondary"
            className="flex-1"
            disabled={loading}
            onPress={() => sheetRef.current?.dismiss()}
          >
            Cancel
          </Button>
          <Button
            className="flex-1"
            loading={loading}
            disabled={!result}
            onPress={handleAccept}
          >
            Accept
          </Button>
        </View>
      </View>
    </AppBottomSheet>
  );
}
