import { create } from "zustand";

import {
  cancelTaskReminderAsync,
  getFutureDueDate,
  syncTaskReminderAsync,
} from "@/lib/notifications";

import { tasksRepository } from "../data/tasks.repository";
import type { Task, TaskChanges, TaskDraft } from "../types/task.types";

export type AddTaskOptions = {
  requestNotificationPermission?: boolean;
};

type TasksState = {
  tasks: Task[];
  addTask: (draft: TaskDraft, options?: AddTaskOptions) => Task;
  updateTask: (id: string, changes: TaskChanges) => Task | undefined;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  clearTasks: () => void;
};

const hasFutureReminder = (task: Task) => getFutureDueDate(task) !== null;

const createTaskId = (existingIds: ReadonlySet<string>) => {
  let id = "";

  do {
    id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  } while (existingIds.has(id));

  return id;
};

export const useTasksStore = create<TasksState>((set) => ({
  tasks: tasksRepository.list(),
  addTask: (draft, options) => {
    const existingIds = new Set(tasksRepository.list().map((task) => task.id));
    const task: Task = {
      id: createTaskId(existingIds),
      title: draft.title,
      notes: draft.notes ?? "",
      dueAt: draft.dueAt,
      hasTime: draft.dueAt !== null && draft.hasTime,
      priority: draft.priority ?? "medium",
      tags: draft.tags ? [...draft.tags] : [],
      done: false,
      createdAt: new Date().toISOString(),
      ...(draft.noteId ? { noteId: draft.noteId } : {}),
    };

    tasksRepository.create(task);
    set({ tasks: tasksRepository.list() });

    void syncTaskReminderAsync(task, {
      requestPermission: options?.requestNotificationPermission ?? true,
    });

    return task;
  },
  updateTask: (id, changes) => {
    const previous = tasksRepository.get(id);
    const task = tasksRepository.update(id, changes);

    if (!task) {
      return undefined;
    }

    set({ tasks: tasksRepository.list() });

    const scheduleChanged =
      !previous ||
      previous.dueAt !== task.dueAt ||
      previous.hasTime !== task.hasTime ||
      previous.done !== task.done;

    if (scheduleChanged) {
      if (hasFutureReminder(task)) {
        void syncTaskReminderAsync(task, { requestPermission: true });
      } else {
        void cancelTaskReminderAsync(task.id);
      }
    }

    return task;
  },
  deleteTask: (id) => {
    if (tasksRepository.remove(id)) {
      set({ tasks: tasksRepository.list() });
      void cancelTaskReminderAsync(id);
    }
  },
  toggleTask: (id) => {
    const task = tasksRepository.get(id);

    if (!task) {
      return;
    }

    const updated = tasksRepository.update(id, { done: !task.done });

    if (!updated) {
      return;
    }

    set({ tasks: tasksRepository.list() });

    if (hasFutureReminder(updated)) {
      void syncTaskReminderAsync(updated, { requestPermission: false });
    } else {
      void cancelTaskReminderAsync(updated.id);
    }
  },
  clearTasks: () => {
    tasksRepository.clear();
    set({ tasks: [] });
  },
}));
