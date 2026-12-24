import { create } from "zustand";

import { notesRepository } from "../data/notes.repository";
import type { Note, NoteChanges, NoteDraft } from "../types/note.types";

type NotesState = {
  notes: Note[];
  addNote: (draft?: NoteDraft) => Note;
  updateNote: (id: string, changes: NoteChanges) => Note | undefined;
  setNotePinned: (id: string, pinned: boolean) => Note | undefined;
  deleteNote: (id: string) => void;
  clearNotes: () => void;
};

const createNoteId = (existingIds: ReadonlySet<string>) => {
  let id = "";

  do {
    id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  } while (existingIds.has(id));

  return id;
};

export const useNotesStore = create<NotesState>((set) => ({
  notes: notesRepository.list(),
  addNote: (draft) => {
    const existingIds = new Set(notesRepository.list().map((note) => note.id));
    const now = new Date().toISOString();
    const note: Note = {
      id: createNoteId(existingIds),
      title: draft?.title ?? "",
      body: draft?.body ?? "",
      pinned: draft?.pinned ?? false,
      createdAt: now,
      updatedAt: now,
    };

    notesRepository.create(note);
    set({ notes: notesRepository.list() });

    return note;
  },
  updateNote: (id, changes) => {
    const updated = notesRepository.update(id, {
      ...changes,
      updatedAt: changes.updatedAt ?? new Date().toISOString(),
    });

    if (!updated) {
      return undefined;
    }

    set({ notes: notesRepository.list() });

    return updated;
  },
  setNotePinned: (id, pinned) => {
    const updated = notesRepository.update(id, { pinned });

    if (!updated) {
      return undefined;
    }

    set({ notes: notesRepository.list() });

    return updated;
  },
  deleteNote: (id) => {
    if (notesRepository.remove(id)) {
      set({ notes: notesRepository.list() });
    }
  },
  clearNotes: () => {
    notesRepository.clear();
    set({ notes: [] });
  },
}));
