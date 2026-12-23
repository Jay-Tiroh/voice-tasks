export type Note = {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
};

export type NoteDraft = {
  title?: string;
  body?: string;
  pinned?: boolean;
};

export type NoteChanges = Partial<
  Pick<Note, "title" | "body" | "pinned" | "updatedAt">
>;
