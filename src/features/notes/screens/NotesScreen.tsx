import { router } from "expo-router";
import { MagnifyingGlass, NotePencil, X } from "phosphor-react-native";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import {
  AppText,
  Button,
  CaptureFab,
  EmptyState,
  HeaderBackdrop,
  IconButton,
  Screen,
  SectionLabel,
  TextField,
  ThemeSwitcher,
} from "@/shared/components/ui";

import { NoteActionsSheet } from "../components/NoteActionsSheet";
import { NoteCard } from "../components/NoteCard";
import { NoteDeleteDialog } from "../components/NoteDeleteDialog";
import { RecordNoteSheet } from "../components/RecordNoteSheet";
import { useNotesStore } from "../store/notes.store";
import type { Note } from "../types/note.types";
import {
  getNoteDisplayTitle,
  noteMatchesQuery,
  sortNotesByUpdatedAt,
} from "../utils/note-content";

export function NotesScreen() {
  const insets = useSafeAreaInsets();
  const notes = useNotesStore((state) => state.notes);
  const addNote = useNotesStore((state) => state.addNote);
  const setNotePinned = useNotesStore((state) => state.setNotePinned);
  const deleteNote = useNotesStore((state) => state.deleteNote);
  const [recordVisible, setRecordVisible] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [actionNoteId, setActionNoteId] = useState<string | null>(null);
  const [deleteNoteId, setDeleteNoteId] = useState<string | null>(null);
  const [foreground, muted] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
  ]) as [string, string];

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

  const openNewNote = () => {
    router.push("/note/new");
  };

  const handleSaveRecordedNote = (transcript: string) => {
    const text = transcript.trim();

    if (!text) {
      return;
    }

    const note = addNote({ body: text });

    router.push({ pathname: "/note/[id]", params: { id: note.id } });
  };

  const handleTypeInstead = () => {
    setRecordVisible(false);
    openNewNote();
  };

  const handleOpenNote = (noteId: string) => {
    router.push({ pathname: "/note/[id]", params: { id: noteId } });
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

      <CaptureFab
        onRecord={() => setRecordVisible(true)}
        onType={openNewNote}
        recordAccessibilityLabel="Record a note"
        typeAccessibilityLabel="Write a note"
        fabAccessibilityLabel="Add or record a note"
        closeAccessibilityLabel="Close note options"
      />

      <RecordNoteSheet
        visible={recordVisible}
        onClose={() => setRecordVisible(false)}
        onSave={handleSaveRecordedNote}
        onTypeInstead={handleTypeInstead}
      />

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
