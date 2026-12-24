import { mmkv } from "@/core/storage/mmkv";

import type { Note, NoteChanges } from "../types/note.types";

const STORAGE_KEY = "notes";
const CORRUPT_BACKUP_KEY = "notes.corrupt";
const SCHEMA_VERSION = 1;

type StoredNotesEnvelope = {
  version: number;
  notes: Note[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isValidDateString = (value: string): boolean =>
  !Number.isNaN(new Date(value).getTime());

const parseNote = (value: unknown): Note | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { id, title, body, pinned, createdAt, updatedAt } = value;

  if (typeof id !== "string" || id.trim().length === 0) {
    return null;
  }

  if (typeof title !== "string" || typeof body !== "string") {
    return null;
  }

  if (typeof pinned !== "boolean") {
    return null;
  }

  if (typeof createdAt !== "string" || !isValidDateString(createdAt)) {
    return null;
  }

  if (typeof updatedAt !== "string" || !isValidDateString(updatedAt)) {
    return null;
  }

  return {
    id: id.trim(),
    title,
    body,
    pinned,
    createdAt,
    updatedAt,
  };
};

const extractRawNotes = (parsed: unknown): unknown[] | null => {
  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const { version, notes } = parsed;

  if (typeof version !== "number" || !Array.isArray(notes)) {
    return null;
  }

  if (version < 0 || version > SCHEMA_VERSION) {
    return null;
  }

  return notes;
};

const parseStoredRaw = (raw: string): Note[] | null => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }

  const rawNotes = extractRawNotes(parsed);

  if (!rawNotes) {
    return null;
  }

  const notes: Note[] = [];
  const seenIds = new Set<string>();

  for (const item of rawNotes) {
    const note = parseNote(item);

    if (!note || seenIds.has(note.id)) {
      return null;
    }

    seenIds.add(note.id);
    notes.push(note);
  }

  return notes;
};

const quarantineCorruptData = (raw: string) => {
  const existingBackup = mmkv.getString(CORRUPT_BACKUP_KEY);

  if (existingBackup !== raw) {
    mmkv.set(CORRUPT_BACKUP_KEY, raw);
  }

  console.warn(
    "[notes] Stored notes could not be read; preserved a backup and started with an empty list.",
  );
};

const cloneNote = (note: Note): Note => ({ ...note });

const readNotes = (): Note[] => {
  const raw = mmkv.getString(STORAGE_KEY);

  if (!raw) {
    return [];
  }

  const notes = parseStoredRaw(raw);

  if (notes === null) {
    quarantineCorruptData(raw);
    return [];
  }

  return notes.map(cloneNote);
};

const writeNotes = (notes: Note[]) => {
  const envelope: StoredNotesEnvelope = {
    version: SCHEMA_VERSION,
    notes: notes.map(cloneNote),
  };

  mmkv.set(STORAGE_KEY, JSON.stringify(envelope));
};

export type NotesRepository = {
  list: () => Note[];
  get: (id: string) => Note | undefined;
  create: (note: Note) => void;
  update: (id: string, changes: NoteChanges) => Note | undefined;
  remove: (id: string) => boolean;
  clear: () => void;
};

export const notesRepository: NotesRepository = {
  list: () => readNotes(),
  get: (id) => readNotes().find((note) => note.id === id),
  create: (note) => {
    const current = readNotes();

    writeNotes([...current, cloneNote(note)]);
  },
  update: (id, changes) => {
    const current = readNotes();
    let updated: Note | undefined;

    const next = current.map((note) => {
      if (note.id !== id) {
        return note;
      }

      updated = cloneNote({ ...note, ...changes });

      return updated;
    });

    if (!updated) {
      return undefined;
    }

    writeNotes(next);

    return cloneNote(updated);
  },
  remove: (id) => {
    const current = readNotes();
    const next = current.filter((note) => note.id !== id);

    if (next.length === current.length) {
      return false;
    }

    writeNotes(next);

    return true;
  },
  clear: () => {
    mmkv.remove(STORAGE_KEY);
    mmkv.remove(CORRUPT_BACKUP_KEY);
  },
};
