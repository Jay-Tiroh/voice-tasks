import { router, useFocusEffect } from "expo-router";
import {
  ArrowLeft,
  ListChecks,
  PushPin,
  WarningCircle,
} from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
} from "react";
import { AppState, Keyboard, Pressable, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { useTasksStore } from "@/features/tasks";
import {
  AI_FALLBACK_NOTICES,
  describeVoiceIssue,
  MicButton,
  organizeWithAiAsync,
  parseTaskPhrases,
  useVoiceCapture,
  type MicButtonState,
  type OrganizeAnswer,
  type OrganizedNoteResult,
} from "@/features/voice";
import {
  AppText,
  Button,
  EmptyState,
  HeaderBackdrop,
  IconButton,
  Screen,
} from "@/shared/components/ui";
import {
  showErrorToast,
  showInfoToast,
  showUpdateToast,
  showWarningToast,
} from "@/shared/utils/toast";

import {
  OrganizeReviewSheet,
  type OrganizeAcceptPayload,
} from "../components/OrganizeReviewSheet";
import { notesRepository } from "../data/notes.repository";
import { useNotesStore } from "../store/notes.store";
import type { Note } from "../types/note.types";
import { getNoteDisplayTitle } from "../utils/note-content";
import { formatNoteTimestamp } from "../utils/note-date";
import {
  filterNewDrafts,
  getExistingTaskSignatures,
} from "../utils/note-tasks";

const AUTOSAVE_DELAY_MS = 500;

export type NoteEditorScreenProps = {
  noteId?: string;
};

export function NoteEditorScreen({
  noteId: noteIdProp,
}: NoteEditorScreenProps) {
  const insets = useSafeAreaInsets();
  const addNote = useNotesStore((state) => state.addNote);
  const updateNote = useNotesStore((state) => state.updateNote);
  const deleteNote = useNotesStore((state) => state.deleteNote);
  const addTask = useTasksStore((state) => state.addTask);
  const deleteTask = useTasksStore((state) => state.deleteTask);
  const [initialNote] = useState<Note | undefined>(() =>
    noteIdProp ? notesRepository.get(noteIdProp) : undefined,
  );
  const missing = Boolean(noteIdProp && !initialNote);
  const [title, setTitle] = useState(initialNote?.title ?? "");
  const [body, setBody] = useState(initialNote?.body ?? "");
  const [pinned, setPinned] = useState(initialNote?.pinned ?? false);
  const [noteId, setNoteId] = useState<string | null>(initialNote?.id ?? null);
  const [lastSavedAt, setLastSavedAt] = useState(
    initialNote?.updatedAt ?? new Date().toISOString(),
  );
  const [saving, setSaving] = useState(false);
  const [selection, setSelection] = useState<
    { start: number; end: number } | undefined
  >(undefined);
  const [organizeVisible, setOrganizeVisible] = useState(false);
  const [organizeLoading, setOrganizeLoading] = useState(false);
  const [organizeResult, setOrganizeResult] =
    useState<OrganizedNoteResult | null>(null);
  const [organizeFallback, setOrganizeFallback] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const bodyInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [foreground, muted, primary, primaryForeground, placeholder] =
    useCSSVariable([
      "--color-foreground",
      "--color-foreground-muted",
      "--color-primary",
      "--color-primary-foreground",
      "--color-placeholder",
    ]) as [string, string, string, string, string];

  const titleRef = useRef(title);
  const bodyRef = useRef(body);
  const pinnedRef = useRef(pinned);
  const noteIdRef = useRef<string | null>(noteId);
  const selectionRef = useRef({ start: body.length, end: body.length });
  const lastSavedRef = useRef(
    initialNote
      ? {
          title: initialNote.title,
          body: initialNote.body,
          pinned: initialNote.pinned,
        }
      : null,
  );
  const capture = useVoiceCapture({
    transcribeOnly: true,
    onTranscript: (transcript) => {
      const text = transcript.trim();

      if (!text) {
        return;
      }

      const currentBody = bodyRef.current;
      const insertAt = Math.max(
        0,
        Math.min(selectionRef.current.start, currentBody.length),
      );
      const nextBody =
        currentBody.slice(0, insertAt) + text + currentBody.slice(insertAt);
      const nextCursor = insertAt + text.length;
      const nextSelection = { start: nextCursor, end: nextCursor };

      bodyRef.current = nextBody;
      selectionRef.current = nextSelection;
      setBody(nextBody);
      setSelection(nextSelection);
      setSaving(true);
      requestAnimationFrame(() => bodyInputRef.current?.focus());
    },
  });

  const persist = useCallback(
    (discardIfEmpty: boolean): string | null => {
      if (missing) {
        return null;
      }

      const currentTitle = titleRef.current;
      const currentBody = bodyRef.current;
      const currentPinned = pinnedRef.current;
      const currentId = noteIdRef.current;
      const isEmpty =
        currentTitle.trim().length === 0 && currentBody.trim().length === 0;

      if (isEmpty) {
        if (discardIfEmpty && currentId) {
          deleteNote(currentId);
          noteIdRef.current = null;
          setNoteId(null);
        }

        setSaving(false);
        return currentId;
      }

      const last = lastSavedRef.current;

      if (
        currentId &&
        last &&
        last.title === currentTitle &&
        last.body === currentBody &&
        last.pinned === currentPinned
      ) {
        setSaving(false);
        return currentId;
      }

      if (currentId) {
        const updated = updateNote(currentId, {
          title: currentTitle,
          body: currentBody,
          pinned: currentPinned,
        });

        if (updated) {
          lastSavedRef.current = {
            title: currentTitle,
            body: currentBody,
            pinned: currentPinned,
          };
          setLastSavedAt(updated.updatedAt);
        }

        setSaving(false);
        return currentId;
      }

      const created = addNote({
        title: currentTitle,
        body: currentBody,
        pinned: currentPinned,
      });

      noteIdRef.current = created.id;
      lastSavedRef.current = {
        title: created.title,
        body: created.body,
        pinned: created.pinned,
      };
      setNoteId(created.id);
      setLastSavedAt(created.updatedAt);
      setSaving(false);

      return created.id;
    },
    [addNote, deleteNote, missing, updateNote],
  );

  const persistRef = useRef(persist);

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  const hydratedRef = useRef(false);

  useEffect(() => {
    if (missing) {
      return;
    }

    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }

    const timer = setTimeout(() => {
      persistRef.current(false);
    }, AUTOSAVE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [body, missing, pinned, title]);

  useEffect(() => {
    if (missing) {
      return;
    }

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") {
        persistRef.current(true);
      }
    });

    return () => subscription.remove();
  }, [missing]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        if (!missing) {
          persistRef.current(true);
        }
      };
    }, [missing]),
  );

  useEffect(() => {
    const measureOverlap = (keyboardTop: number) => {
      const node = rootRef.current;

      if (!node) {
        return;
      }

      node.measureInWindow((_x, y, _width, height) => {
        const bottom = y + height;
        const overlap = Math.max(0, bottom - keyboardTop);

        setKeyboardOverlap(overlap);
      });
    };

    const showSubscription = Keyboard.addListener(
      "keyboardDidShow",
      (event) => {
        setKeyboardVisible(true);
        const keyboardTop = event.endCoordinates.screenY;

        requestAnimationFrame(() => measureOverlap(keyboardTop));
      },
    );
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      setKeyboardVisible(false);
      setKeyboardOverlap(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const voiceStatus = capture.status;
  const voiceIssue = capture.issue;
  const cancelVoice = capture.cancel;

  useEffect(() => {
    if (voiceStatus !== "idle" || !voiceIssue) {
      return;
    }

    const description = describeVoiceIssue(voiceIssue, "note");

    showErrorToast({
      title: description.title,
      message: description.message,
    });
    cancelVoice();
  }, [voiceStatus, voiceIssue, cancelVoice]);

  const returnToNotes = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/notes");
    }
  };

  const handleBack = () => {
    persistRef.current(true);
    returnToNotes();
  };

  const handleTitleChange = (value: string) => {
    titleRef.current = value;
    setTitle(value);
    setSaving(true);
  };

  const handleBodyChange = (value: string) => {
    bodyRef.current = value;
    setBody(value);
    setSaving(true);
  };

  const handleSelectionChange: NonNullable<
    ComponentProps<typeof TextInput>["onSelectionChange"]
  > = (event) => {
    const next = event.nativeEvent.selection;

    selectionRef.current = next;
    setSelection(next);
  };

  const handleTogglePin = () => {
    const next = !pinnedRef.current;

    pinnedRef.current = next;
    setPinned(next);
    setSaving(true);
  };

  const applyOrganizeResult = (next: OrganizedNoteResult) => {
    setOrganizeResult(next);
  };

  const filterForNote = (
    tasks: OrganizedNoteResult["tasks"],
    id: string | null,
  ) => {
    const existing = getExistingTaskSignatures(
      useTasksStore.getState().tasks,
      id,
    );

    return filterNewDrafts(tasks, existing);
  };

  const handleOrganize = async () => {
    if (organizeLoading) {
      return;
    }

    const rawTitle = titleRef.current;
    const rawBody = bodyRef.current;
    const text = rawBody.trim() || rawTitle.trim();

    if (!text) {
      showErrorToast({
        title: "Nothing to organize",
        message: "Write something in this note first.",
      });
      return;
    }

    const id = persistRef.current(false);

    setOrganizeLoading(true);

    const ai = await organizeWithAiAsync({
      text,
      title: rawTitle.trim() || undefined,
    });

    setOrganizeLoading(false);

    if (ai.ok) {
      setOrganizeFallback(null);
      applyOrganizeResult({
        ...ai.result,
        tasks: filterForNote(ai.result.tasks, id),
      });
      setOrganizeVisible(true);
      return;
    }

    const notice = AI_FALLBACK_NOTICES[ai.reason];

    showWarningToast({
      title: "AI unavailable",
      message: notice,
    });
    setOrganizeFallback(notice);
    applyOrganizeResult({
      title:
        rawTitle.trim() ||
        getNoteDisplayTitle({ title: rawTitle, body: rawBody }),
      organizedNote: rawBody.trim() || rawTitle.trim(),
      tasks: filterForNote(parseTaskPhrases(text), id),
      questions: [],
    });
    setOrganizeVisible(true);
  };

  const handleOrganizeAnswers = async (
    answers: OrganizeAnswer[],
    skippedQuestions: string[],
  ) => {
    const rawTitle = titleRef.current;
    const rawBody = bodyRef.current;
    const text = rawBody.trim() || rawTitle.trim();

    if (!text || organizeLoading) {
      return;
    }

    setOrganizeLoading(true);

    const ai = await organizeWithAiAsync({
      text,
      title: rawTitle.trim() || undefined,
      answers,
      skippedQuestions,
    });

    setOrganizeLoading(false);

    if (ai.ok) {
      setOrganizeFallback(null);
      applyOrganizeResult({
        ...ai.result,
        tasks: filterForNote(ai.result.tasks, noteIdRef.current),
      });
      return;
    }

    const notice = AI_FALLBACK_NOTICES[ai.reason];

    showWarningToast({
      title: "AI unavailable",
      message: notice,
    });
    setOrganizeFallback(notice);
    setOrganizeResult((current) =>
      current
        ? {
            ...current,
            tasks: filterForNote(parseTaskPhrases(text), noteIdRef.current),
            questions: [],
          }
        : current,
    );
  };

  const handleOrganizeAccept = (payload: OrganizeAcceptPayload) => {
    const id = noteIdRef.current ?? persistRef.current(false);
    const originalTitle = titleRef.current;
    const originalBody = bodyRef.current;
    const originalPinned = pinnedRef.current;
    const nextTitle = payload.title.trim() || originalTitle;
    const nextBody = payload.body;

    titleRef.current = nextTitle;
    bodyRef.current = nextBody;
    setTitle(nextTitle);
    setBody(nextBody);
    setSaving(false);

    if (id) {
      const updated = updateNote(id, { title: nextTitle, body: nextBody });

      if (updated) {
        lastSavedRef.current = {
          title: nextTitle,
          body: nextBody,
          pinned: originalPinned,
        };
        setLastSavedAt(updated.updatedAt);
      }
    }

    const addedTaskIds: string[] = [];

    payload.tasks.forEach((draft) => {
      const task = addTask({
        title: draft.title,
        dueAt: draft.dueAt,
        hasTime: draft.dueAt !== null && draft.hasTime,
        priority: draft.priority,
        noteId: id ?? undefined,
      });

      addedTaskIds.push(task.id);
    });

    setOrganizeVisible(false);

    const restoreOriginal = () => {
      titleRef.current = originalTitle;
      bodyRef.current = originalBody;
      setTitle(originalTitle);
      setBody(originalBody);

      if (id) {
        const restored = updateNote(id, {
          title: originalTitle,
          body: originalBody,
        });

        if (restored) {
          lastSavedRef.current = {
            title: originalTitle,
            body: originalBody,
            pinned: originalPinned,
          };
          setLastSavedAt(restored.updatedAt);
        }
      }

      addedTaskIds.forEach((taskId) => deleteTask(taskId));

      showInfoToast({
        title: "Undone",
        message: "Original note restored.",
      });
    };

    showUpdateToast({
      title: "Note organized",
      message:
        addedTaskIds.length > 0
          ? `${addedTaskIds.length} ${
              addedTaskIds.length === 1 ? "task" : "tasks"
            } added.`
          : "Note updated.",
      actionLabel: "Undo",
      onActionPress: restoreOriginal,
    });
  };

  const handleDictate = () => {
    if (capture.status === "listening") {
      if (capture.restartPaused) {
        capture.resumeListening();
        return;
      }

      capture.stopListening();
      return;
    }

    if (capture.status === "idle") {
      void capture.startListening();
    }
  };

  const recordingActive =
    capture.status === "preparing" ||
    capture.status === "listening" ||
    capture.status === "processing";
  const micState: MicButtonState =
    capture.status === "listening"
      ? "listening"
      : capture.status === "idle"
        ? "idle"
        : "processing";
  const dictationLabel = capture.restartPaused
    ? "Paused"
    : capture.status === "preparing"
      ? "Getting ready…"
      : capture.status === "listening"
        ? "Listening…"
        : "Finishing…";
  const dictationHint =
    capture.status === "preparing"
      ? "Checking on-device speech and microphone access."
      : capture.status === "processing"
        ? "Finishing your transcript."
        : capture.restartPaused
          ? (capture.notice ?? "Tap the mic to resume, or cancel.")
          : "Speak now. Tap the mic to insert the text.";

  if (missing) {
    return (
      <View className="flex-1 bg-background">
        <Screen
          scroll
          edges={["top", "left", "right", "bottom"]}
          contentContainerClassName="px-5 pt-3"
        >
          <View className="h-11 flex-row items-center">
            <IconButton
              variant="ghost"
              size="touch"
              accessibilityLabel="Back to notes"
              onPress={returnToNotes}
              icon={<ArrowLeft size={20} color={foreground} weight="bold" />}
            />
          </View>
          <EmptyState
            className="mt-16"
            icon={<WarningCircle size={24} color={muted} weight="bold" />}
            title="Note not found"
            description="This note may have been deleted."
            action={<Button onPress={returnToNotes}>Back to Notes</Button>}
          />
        </Screen>
      </View>
    );
  }

  return (
    <View ref={rootRef} className="flex-1 bg-background">
      <HeaderBackdrop variant="corners" className="pb-0">
        <View className="px-5" style={{ paddingTop: insets.top + 12 }}>
          <View className="h-11 flex-row items-center justify-between">
            <IconButton
              variant="ghost"
              size="touch"
              accessibilityLabel="Save and go back"
              onPress={handleBack}
              icon={<ArrowLeft size={20} color={foreground} weight="bold" />}
            />
            <IconButton
              variant="ghost"
              size="touch"
              active={pinned}
              accessibilityLabel={pinned ? "Unpin note" : "Pin note"}
              onPress={handleTogglePin}
              icon={
                <PushPin
                  size={20}
                  color={pinned ? primary : foreground}
                  weight={pinned ? "fill" : "bold"}
                />
              }
            />
          </View>

          <TextInput
            value={title}
            onChangeText={handleTitleChange}
            placeholder="Title"
            placeholderTextColor={placeholder}
            selectionColor={primary}
            cursorColor={primary}
            selectionHandleColor={primary}
            returnKeyType="next"
            onSubmitEditing={() => bodyInputRef.current?.focus()}
            accessibilityLabel="Note title"
            className="mt-4 font-lexend-bold text-[28px] leading-tight text-foreground"
          />

          <AppText
            variant="caption"
            tone="muted"
            className="mt-2 font-lexend-medium text-[12px]"
          >
            {`${formatNoteTimestamp(lastSavedAt)} · ${
              saving ? "Saving…" : "Saved"
            }`}
          </AppText>
        </View>
      </HeaderBackdrop>

      <View className="flex-1">
        <TextInput
          ref={bodyInputRef}
          value={body}
          onChangeText={handleBodyChange}
          multiline
          scrollEnabled
          textAlignVertical="top"
          placeholder="Start writing…"
          placeholderTextColor={placeholder}
          selectionColor={primary}
          cursorColor={primary}
          selectionHandleColor={primary}
          selection={selection}
          onSelectionChange={handleSelectionChange}
          accessibilityLabel="Note body"
          className="flex-1 px-5 pb-4 pt-2 font-lexend-regular text-base leading-[26px] text-foreground"
        />
      </View>

      <View
        className="border-t border-border bg-background px-5 pt-3"
        style={{
          paddingBottom: keyboardVisible ? 12 : insets.bottom + 12,
          marginBottom: keyboardOverlap,
        }}
      >
        {recordingActive ? (
          <View className="mb-3 gap-1">
            <View className="flex-row items-center justify-between gap-2">
              <AppText
                variant="label"
                tone={
                  capture.status === "listening" && !capture.restartPaused
                    ? "primary"
                    : "default"
                }
              >
                {dictationLabel}
              </AppText>
              <Pressable
                onPress={capture.cancel}
                hitSlop={8}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Cancel dictation"
              >
                <AppText
                  variant="caption"
                  tone="muted"
                  className="font-lexend-medium"
                >
                  Cancel
                </AppText>
              </Pressable>
            </View>
            <AppText
              variant="caption"
              tone={capture.transcript ? "default" : "muted"}
              numberOfLines={2}
            >
              {capture.transcript || dictationHint}
            </AppText>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between gap-4">
          <Button
            onPress={() => void handleOrganize()}
            loading={organizeLoading}
            disabled={organizeLoading}
            leftIcon={
              <ListChecks size={18} color={primaryForeground} weight="bold" />
            }
          >
            Organize
          </Button>
          <MicButton
            size="sm"
            state={micState}
            onPress={handleDictate}
            accessibilityLabel={
              capture.status === "listening"
                ? capture.restartPaused
                  ? "Resume dictation"
                  : "Stop dictation"
                : capture.status === "idle"
                  ? "Dictate into note"
                  : "Getting speech recognition ready"
            }
          />
        </View>
      </View>

      <OrganizeReviewSheet
        visible={organizeVisible}
        result={organizeResult}
        loading={organizeLoading}
        fallbackNotice={organizeFallback}
        onSubmitAnswers={(answers, skipped) =>
          void handleOrganizeAnswers(answers, skipped)
        }
        onAccept={handleOrganizeAccept}
        onClose={() => {
          setOrganizeVisible(false);
          setOrganizeResult(null);
          setOrganizeFallback(null);
        }}
      />
    </View>
  );
}
