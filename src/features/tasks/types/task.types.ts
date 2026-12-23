export type TaskPriority = "low" | "medium" | "high";

export type Task = {
  id: string;
  title: string;
  notes: string;
  dueAt: string | null;
  hasTime: boolean;
  priority: TaskPriority;
  tags: string[];
  done: boolean;
  createdAt: string;
  noteId?: string;
};

export type TaskDraft = {
  title: string;
  dueAt: string | null;
  hasTime: boolean;
  notes?: string;
  priority?: TaskPriority;
  tags?: string[];
  noteId?: string;
};

export type TaskChanges = Partial<
  Pick<
    Task,
    "title" | "notes" | "dueAt" | "hasTime" | "priority" | "tags" | "done"
  >
>;

export type TaskTime = {
  hour: number;
  minute: number;
};

export type TaskSchedulePanel = "none" | "calendar" | "time";

export type TaskScheduleState = {
  date: Date | null;
  time: TaskTime | null;
  dateAuto: boolean;
  notice: string | null;
  openPanel: TaskSchedulePanel;
};
