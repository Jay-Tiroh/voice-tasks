import { create } from "zustand";

import { tasksRepository } from "../data/tasks.repository";
import type { Task, TaskDraft } from "../types/task.types";

type TasksState = {
  tasks: Task[];
  addTask: (draft: TaskDraft) => Task;
  toggleTask: (id: string) => void;
};

const createTaskId = () =>
  `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export const useTasksStore = create<TasksState>((set, get) => ({
  tasks: tasksRepository.list(),
  addTask: (draft) => {
    const task: Task = {
      id: createTaskId(),
      title: draft.title,
      dueAt: draft.dueAt,
      hasTime: draft.dueAt !== null && draft.hasTime,
      done: false,
      createdAt: new Date().toISOString(),
    };
    const tasks = [...get().tasks, task];

    tasksRepository.save(tasks);
    set({ tasks });

    return task;
  },
  toggleTask: (id) => {
    const tasks = get().tasks.map((task) =>
      task.id === id ? { ...task, done: !task.done } : task,
    );

    tasksRepository.save(tasks);
    set({ tasks });
  },
}));
