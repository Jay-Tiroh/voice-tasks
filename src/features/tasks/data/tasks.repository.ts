import { mmkv } from "@/core/storage/mmkv";

import type { Task, TaskChanges, TaskPriority } from "../types/task.types";

const STORAGE_KEY = "tasks";
const CORRUPT_BACKUP_KEY = "tasks.corrupt";
const SCHEMA_VERSION = 1;

type StoredTasksEnvelope = {
  version: number;
  tasks: Task[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isTaskPriority = (value: unknown): value is TaskPriority =>
  value === "low" || value === "medium" || value === "high";

const isValidDateString = (value: string): boolean =>
  !Number.isNaN(new Date(value).getTime());

const parseTask = (value: unknown): Task | null => {
  if (!isRecord(value)) {
    return null;
  }

  const {
    id,
    title,
    notes,
    dueAt,
    hasTime,
    priority,
    tags,
    done,
    createdAt,
    noteId,
  } = value;

  if (typeof id !== "string" || id.trim().length === 0) {
    return null;
  }

  if (typeof title !== "string" || typeof notes !== "string") {
    return null;
  }

  if (
    dueAt !== null &&
    (typeof dueAt !== "string" || !isValidDateString(dueAt))
  ) {
    return null;
  }

  if (typeof hasTime !== "boolean") {
    return null;
  }

  if (!isTaskPriority(priority)) {
    return null;
  }

  if (
    !Array.isArray(tags) ||
    !tags.every((tag): tag is string => typeof tag === "string")
  ) {
    return null;
  }

  if (typeof done !== "boolean") {
    return null;
  }

  if (typeof createdAt !== "string" || !isValidDateString(createdAt)) {
    return null;
  }

  const normalizedNoteId =
    typeof noteId === "string" && noteId.trim().length > 0
      ? noteId.trim()
      : null;

  if (noteId !== undefined && noteId !== null && normalizedNoteId === null) {
    return null;
  }

  return {
    id: id.trim(),
    title,
    notes,
    dueAt: dueAt as string | null,
    hasTime,
    priority,
    tags: [...tags],
    done,
    createdAt,
    ...(normalizedNoteId ? { noteId: normalizedNoteId } : {}),
  };
};

const extractRawTasks = (parsed: unknown): unknown[] | null => {
  // Version 0 was an unversioned array of tasks.
  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (!isRecord(parsed)) {
    return null;
  }

  const { version, tasks } = parsed;

  if (typeof version !== "number" || !Array.isArray(tasks)) {
    return null;
  }

  if (version < 0 || version > SCHEMA_VERSION) {
    return null;
  }

  return tasks;
};

const parseStoredRaw = (raw: string): Task[] | null => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    return null;
  }

  const rawTasks = extractRawTasks(parsed);

  if (!rawTasks) {
    return null;
  }

  const tasks: Task[] = [];
  const seenIds = new Set<string>();

  for (const item of rawTasks) {
    const task = parseTask(item);

    if (!task || seenIds.has(task.id)) {
      return null;
    }

    seenIds.add(task.id);
    tasks.push(task);
  }

  return tasks;
};

const quarantineCorruptData = (raw: string) => {
  const existingBackup = mmkv.getString(CORRUPT_BACKUP_KEY);

  if (existingBackup !== raw) {
    mmkv.set(CORRUPT_BACKUP_KEY, raw);
  }

  console.warn(
    "[tasks] Stored tasks could not be read; preserved a backup and started with an empty list.",
  );
};

const cloneTask = (task: Task): Task => ({ ...task, tags: [...task.tags] });

const readTasks = (): Task[] => {
  const raw = mmkv.getString(STORAGE_KEY);

  if (!raw) {
    return [];
  }

  const tasks = parseStoredRaw(raw);

  if (tasks === null) {
    quarantineCorruptData(raw);
    return [];
  }

  return tasks.map(cloneTask);
};

const writeTasks = (tasks: Task[]) => {
  const envelope: StoredTasksEnvelope = {
    version: SCHEMA_VERSION,
    tasks: tasks.map(cloneTask),
  };

  mmkv.set(STORAGE_KEY, JSON.stringify(envelope));
};

export type TasksRepository = {
  list: () => Task[];
  get: (id: string) => Task | undefined;
  create: (task: Task) => void;
  update: (id: string, changes: TaskChanges) => Task | undefined;
  remove: (id: string) => boolean;
  clear: () => void;
};

export const tasksRepository: TasksRepository = {
  list: () => readTasks(),
  get: (id) => readTasks().find((task) => task.id === id),
  create: (task) => {
    const current = readTasks();

    writeTasks([...current, cloneTask(task)]);
  },
  update: (id, changes) => {
    const current = readTasks();
    let updated: Task | undefined;

    const next = current.map((task) => {
      if (task.id !== id) {
        return task;
      }

      updated = cloneTask({
        ...task,
        ...changes,
        tags: changes.tags ? [...changes.tags] : [...task.tags],
      });

      return updated;
    });

    if (!updated) {
      return undefined;
    }

    writeTasks(next);

    return cloneTask(updated);
  },
  remove: (id) => {
    const current = readTasks();
    const next = current.filter((task) => task.id !== id);

    if (next.length === current.length) {
      return false;
    }

    writeTasks(next);

    return true;
  },
  clear: () => {
    mmkv.remove(STORAGE_KEY);
    mmkv.remove(CORRUPT_BACKUP_KEY);
  },
};
