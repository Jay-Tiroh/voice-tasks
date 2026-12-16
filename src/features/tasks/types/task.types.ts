export type Task = {
  id: string;
  title: string;
  dueAt: string | null;
  hasTime: boolean;
  done: boolean;
  createdAt: string;
};

export type TaskDraft = {
  title: string;
  dueAt: string | null;
  hasTime: boolean;
};
