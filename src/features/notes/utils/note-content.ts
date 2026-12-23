import type { Note } from "../types/note.types";

function getBodyLines(body: string): string[] {
  return body.split(/\r?\n/);
}

export function getNoteDisplayTitle(
  note: Pick<Note, "title" | "body">,
): string {
  const title = note.title.trim();

  if (title) {
    return title;
  }

  const firstLine =
    getBodyLines(note.body)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? "";

  return firstLine || "Untitled note";
}

export function getNotePreview(note: Pick<Note, "title" | "body">): string {
  const title = note.title.trim();

  if (title) {
    return note.body.replace(/\s+/g, " ").trim();
  }

  const lines = getBodyLines(note.body);
  const firstLineIndex = lines.findIndex((line) => line.trim().length > 0);

  if (firstLineIndex === -1) {
    return "";
  }

  return lines
    .slice(firstLineIndex + 1)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function noteMatchesQuery(
  note: Pick<Note, "title" | "body">,
  query: string,
): boolean {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return true;
  }

  return (
    note.title.toLowerCase().includes(normalized) ||
    note.body.toLowerCase().includes(normalized)
  );
}

export function sortNotesByUpdatedAt(notes: Note[]): Note[] {
  return [...notes].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  );
}
