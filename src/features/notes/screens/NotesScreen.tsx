import { router } from "expo-router";
import { MagnifyingGlass, NotePencil, Plus, X } from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import {
  describeVoiceIssue,
  MicButton,
  useVoiceCapture,
  type MicButtonState,
} from "@/features/voice";
import {
  AppText,
  Button,
  Card,
  EmptyState,
  Fab,
  HeaderBackdrop,
  IconButton,
  Screen,
  SectionLabel,
  TextField,
  ThemeSwitcher,
} from "@/shared/components/ui";
import { showErrorToast } from "@/shared/utils/toast";

import { NoteActionsSheet } from "../components/NoteActionsSheet";
import { NoteCard } from "../components/NoteCard";
import { NoteDeleteDialog } from "../components/NoteDeleteDialog";
import { useNotesStore } from "../store/notes.store";
import type { Note } from "../types/note.types";
import {
  getNoteDisplayTitle,
  noteMatchesQuery,
  sortNotesByUpdatedAt,
} from "../utils/note-content";

const VOICE_STATUS_LABELS = {
  preparing: "Getting ready…",
  listening: "Listening…",
  processing: "Finishing…",
} as const;

export function NotesScreen() {
  const insets = useSafeAreaInsets();
  const notes = useNotesStore((state) => state.notes);
  const addNote = useNotesStore((state) => state.addNote);
  const setNotePinned = useNotesStore((state) => state.setNotePinned);
  const deleteNote = useNotesStore((state) => state.deleteNote);
  const capture = useVoiceCapture({
    transcribeOnly: true,
    onTranscript: (transcript) => {
      const text = transcript.trim();

      if (!text) {
        return;
      }

      const note = addNote({ body: text });

      router.push({ pathname: "/note/[id]", params: { id: note.id } });
    },
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [actionNoteId, setActionNoteId] = useState<string | null>(null);
  const [deleteNoteId, setDeleteNoteId] = useState<string | null>(null);
  const [foreground, muted, primaryForeground] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
    "--color-primary-foreground",
  ]) as [string, string, string];

  const filteredNotes = useMemo(
    () => notes.filter((note) => noteMatchesQuery(note, query)),
    [notes, query],
  );
  const pinnedNotes = useMemo(
    () => sortNotesByUpdatedAt(filteredNotes.filter((note) => note.pinned)),
    [filteredNotes],
  );
  const recentNotes = useMemo(
    () => sortNotesByUpdatedAt(filteredNotes.filter((note) => !note.pinned)),
    [filteredNotes],
  );
  const recentRows = useMemo(() => {
    const rows: Note[][] = [];

    for (let index = 0; index < recentNotes.length; index += 2) {
      rows.push(recentNotes.slice(index, index + 2));
    }

    return rows;
  }, [recentNotes]);

  const actionNote = actionNoteId
    ? (notes.find((note) => note.id === actionNoteId) ?? null)
    : null;
  const deleteTarget = deleteNoteId
    ? (notes.find((note) => note.id === deleteNoteId) ?? null)
    : null;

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

  const openNewNote = () => {
    router.push("/note/new");
  };

  const handleOpenNote = (noteId: string) => {
    router.push({ pathname: "/note/[id]", params: { id: noteId } });
  };

  const handleMicPress = () => {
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

  const handleCloseSearch = () => {
    setQuery("");
    setSearchOpen(false);
  };

  const handleTogglePin = useCallback(
    (note: Note) => {
      setNotePinned(note.id, !note.pinned);
    },
    [setNotePinned],
  );

  const handleRequestDelete = useCallback((note: Note) => {
    setDeleteNoteId(note.id);
  }, []);

  const handleConfirmDelete = () => {
    if (deleteNoteId) {
      deleteNote(deleteNoteId);
    }

    setDeleteNoteId(null);
  };

  const countLabel = `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;
  const hasQuery = query.trim().length > 0;
  const noNotes = notes.length === 0;
  const noResults = !noNotes && filteredNotes.length === 0 && hasQuery;
  const voiceLabel = capture.restartPaused
    ? "Paused"
    : capture.status === "preparing" ||
        capture.status === "listening" ||
        capture.status === "processing"
      ? VOICE_STATUS_LABELS[capture.status]
      : "";
  const voiceHint =
    capture.status === "preparing"
      ? "Checking on-device speech and microphone access."
      : capture.status === "processing"
        ? "Finishing your transcript."
        : capture.restartPaused
          ? (capture.notice ?? "Tap the mic to resume, or cancel.")
          : "Speak now. Tap the mic to stop.";

  return (
    <View className="flex-1 bg-background">
      <Screen
        scroll
        edges={["left", "right", "bottom"]}
        contentContainerClassName="pb-64"
      >
        <HeaderBackdrop variant="corners" className="pb-0">
          <View className="px-5" style={{ paddingTop: insets.top + 12 }}>
            {searchOpen ? (
              <View className="flex-row items-center gap-2">
                <TextField
                  className="flex-1"
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Search notes"
                  autoFocus
                  returnKeyType="search"
                  inputClassName="py-2.5"
                  accessibilityLabel="Search notes"
                  leftIcon={
                    <MagnifyingGlass size={18} color={muted} weight="bold" />
                  }
                />
                <IconButton
                  variant="ghost"
                  size="touch"
                  accessibilityLabel="Close search"
                  onPress={handleCloseSearch}
                  icon={<X size={20} color={foreground} weight="bold" />}
                />
              </View>
            ) : (
              <View className="flex-row items-center justify-between gap-3">
                <AppText
                  variant="caption"
                  tone="muted"
                  className="flex-1 font-lexend-medium"
                  numberOfLines={1}
                >
                  {countLabel}
                </AppText>
                <View className="flex-row items-center gap-1">
                  <IconButton
                    variant="ghost"
                    size="touch"
                    accessibilityLabel="Search notes"
                    onPress={() => setSearchOpen(true)}
                    icon={
                      <MagnifyingGlass
                        size={20}
                        color={foreground}
                        weight="bold"
                      />
                    }
                  />
                  <ThemeSwitcher variant="compact" />
                </View>
              </View>
            )}

            <AppText variant="hero" className="mt-2">
              Notes
            </AppText>
          </View>
        </HeaderBackdrop>

        <View className="mt-4 gap-6 px-5">
          {noNotes ? (
            <EmptyState
              className="mt-10"
              icon={<NotePencil size={24} color={muted} weight="bold" />}
              title="No notes yet"
              description="Tap + to write a note, or use the mic to dictate one."
              action={<Button onPress={openNewNote}>New note</Button>}
            />
          ) : noResults ? (
            <EmptyState
              className="mt-10"
              icon={<MagnifyingGlass size={24} color={muted} weight="bold" />}
              title="No notes found"
              description={`Nothing matches “${query.trim()}”.`}
              action={
                <Button variant="secondary" onPress={() => setQuery("")}>
                  Clear search
                </Button>
              }
            />
          ) : (
            <>
              {pinnedNotes.length > 0 ? (
                <View className="gap-3">
                  <SectionLabel>Pinned</SectionLabel>
                  <View className="gap-3">
                    {pinnedNotes.map((note) => (
                      <NoteCard
                        key={note.id}
                        note={note}
                        fullWidth
                        onPress={() => handleOpenNote(note.id)}
                        onLongPress={() => setActionNoteId(note.id)}
                      />
                    ))}
                  </View>
                </View>
              ) : null}

              {recentNotes.length > 0 ? (
                <View className="gap-3">
                  <SectionLabel>Recent</SectionLabel>
                  <View className="gap-3">
                    {recentRows.map((row, rowIndex) => (
                      <View
                        key={row[0]?.id ?? `row-${rowIndex}`}
                        className="flex-row gap-3"
                      >
                        {row.map((note) => (
                          <NoteCard
                            key={note.id}
                            note={note}
                            className="flex-1"
                            onPress={() => handleOpenNote(note.id)}
                            onLongPress={() => setActionNoteId(note.id)}
                          />
                        ))}
                        {row.length === 1 ? <View className="flex-1" /> : null}
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          )}
        </View>
      </Screen>

      {recordingActive ? (
        <View
          className="absolute left-5"
          style={{ bottom: insets.bottom + 88, right: 96 }}
        >
          <Card variant="default" padding="sm" className="gap-1.5">
            <View className="flex-row items-center justify-between gap-2">
              <AppText
                variant="label"
                tone={
                  capture.status === "listening" && !capture.restartPaused
                    ? "primary"
                    : "default"
                }
              >
                {voiceLabel}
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
              {capture.transcript || voiceHint}
            </AppText>
          </Card>
        </View>
      ) : null}

      <View
        pointerEvents="box-none"
        className="absolute right-5 items-center gap-3"
        style={{ bottom: insets.bottom + 88 }}
      >
        {!recordingActive ? (
          <Fab
            tone="primary"
            size="lg"
            accessibilityLabel="New note"
            onPress={openNewNote}
            icon={<Plus size={24} color={primaryForeground} weight="bold" />}
          />
        ) : null}
        <MicButton
          size="sm"
          state={micState}
          onPress={handleMicPress}
          accessibilityLabel={
            capture.status === "listening"
              ? capture.restartPaused
                ? "Resume dictation"
                : "Stop dictation"
              : capture.status === "idle"
                ? "Dictate a new note"
                : "Getting speech recognition ready"
          }
        />
      </View>

      <NoteActionsSheet
        visible={actionNote !== null}
        note={actionNote}
        onClose={() => setActionNoteId(null)}
        onTogglePin={handleTogglePin}
        onDelete={handleRequestDelete}
      />
      <NoteDeleteDialog
        visible={deleteTarget !== null}
        noteTitle={deleteTarget ? getNoteDisplayTitle(deleteTarget) : ""}
        onCancel={() => setDeleteNoteId(null)}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}
