import { mmkv } from "@/core/storage/mmkv";

import type { Task } from "../types/task.types";

const STORAGE_KEY = "tasks";

const isTask = (value: unknown): value is Task => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const task = value as Record<string, unknown>;

  return (
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.dueAt === "string" &&
    typeof task.done === "boolean" &&
    typeof task.createdAt === "string"
  );
};

export type TasksRepository = {
  list: () => Task[];
  save: (tasks: Task[]) => void;
};

export const tasksRepository: TasksRepository = {
  list: () => {
    const stored = mmkv.getString(STORAGE_KEY);

    if (!stored) {
      return [];
    }

    try {
      const parsed: unknown = JSON.parse(stored);

      return Array.isArray(parsed) ? parsed.filter(isTask) : [];
    } catch {
      return [];
    }
  },
  save: (tasks) => {
    mmkv.set(STORAGE_KEY, JSON.stringify(tasks));
  },
};
