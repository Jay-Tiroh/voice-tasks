export type Task = {
  id: string;
  title: string;
  dueAt: string | null;
  done: boolean;
  createdAt: string;
};

export type TaskDraft = {
  title: string;
  dueAt: string;
};
