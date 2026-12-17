import { create } from "zustand";

import { tasksRepository } from "../data/tasks.repository";
import type { Task, TaskChanges, TaskDraft } from "../types/task.types";

type TasksState = {
  tasks: Task[];
  addTask: (draft: TaskDraft) => Task;
  updateTask: (id: string, changes: TaskChanges) => Task | undefined;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
};

const createTaskId = () =>
  `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useTasksStore = create<TasksState>((set) => ({
  tasks: tasksRepository.list(),
  addTask: (draft) => {
    const task: Task = {
      id: createTaskId(),
      title: draft.title,
      notes: draft.notes ?? "",
      dueAt: draft.dueAt,
      hasTime: draft.dueAt !== null && draft.hasTime,
      priority: draft.priority ?? "medium",
      tags: draft.tags ? [...draft.tags] : [],
      done: false,
      createdAt: new Date().toISOString(),
    };

    tasksRepository.create(task);
    set({ tasks: tasksRepository.list() });

    return task;
  },
  updateTask: (id, changes) => {
    const task = tasksRepository.update(id, changes);

    if (task) {
      set({ tasks: tasksRepository.list() });
    }

    return task;
  },
  deleteTask: (id) => {
    if (tasksRepository.remove(id)) {
      set({ tasks: tasksRepository.list() });
    }
  },
  toggleTask: (id) => {
    const task = tasksRepository.get(id);

    if (!task) {
      return;
    }

    tasksRepository.update(id, { done: !task.done });
    set({ tasks: tasksRepository.list() });
  },
}));
