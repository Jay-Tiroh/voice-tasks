import type { Task, TaskChanges } from "../types/task.types";

const atTime = (dayOffset: number, hours: number, minutes = 0) => {
  const date = new Date();

  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);

  return date.toISOString();
};

type SeedTask = Omit<Task, "notes" | "priority" | "tags"> &
  Partial<Pick<Task, "notes" | "priority" | "tags">>;

const createSeedTasks = (): Task[] =>
  (
    [
      {
        id: "seed-submit-logbook",
        title: "Submit logbook",
        dueAt: atTime(-1, 17),
        hasTime: true,
        done: false,
        createdAt: atTime(-2, 9),
      },
      {
        id: "seed-call-tunde",
        title: "Call Tunde",
        dueAt: atTime(0, 15),
        hasTime: true,
        done: false,
        createdAt: atTime(-1, 9),
      },
      {
        id: "seed-buy-data",
        title: "Buy data",
        dueAt: atTime(0, 18),
        hasTime: true,
        done: false,
        createdAt: atTime(-1, 9, 5),
      },
      {
        id: "seed-morning-walk",
        title: "Morning walk",
        dueAt: atTime(0, 8),
        hasTime: true,
        done: true,
        createdAt: atTime(-1, 9, 10),
      },
      {
        id: "seed-book-dentist",
        title: "Book dentist appointment",
        dueAt: null,
        hasTime: false,
        done: false,
        createdAt: atTime(-1, 10),
      },
      {
        id: "seed-plan-weekend",
        title: "Plan weekend",
        dueAt: null,
        hasTime: false,
        done: false,
        createdAt: atTime(-1, 10, 5),
      },
      {
        id: "seed-read-pages",
        title: "Read 20 pages",
        dueAt: null,
        hasTime: false,
        done: false,
        createdAt: atTime(-1, 10, 10),
      },
    ] satisfies SeedTask[]
  ).map((task) => ({
    notes: "",
    priority: "medium",
    tags: [],
    ...task,
  }));

const cloneTask = (task: Task): Task => ({ ...task, tags: [...task.tags] });

export type TasksRepository = {
  list: () => Task[];
  get: (id: string) => Task | undefined;
  create: (task: Task) => void;
  update: (id: string, changes: TaskChanges) => Task | undefined;
  remove: (id: string) => boolean;
};

let tasks: Task[] = createSeedTasks();

export const tasksRepository: TasksRepository = {
  list: () => tasks.map(cloneTask),
  get: (id) => {
    const task = tasks.find((item) => item.id === id);

    return task ? cloneTask(task) : undefined;
  },
  create: (task) => {
    tasks = [...tasks, cloneTask(task)];
  },
  update: (id, changes) => {
    let updated: Task | undefined;

    tasks = tasks.map((task) => {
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

    return updated ? cloneTask(updated) : undefined;
  },
  remove: (id) => {
    const nextTasks = tasks.filter((task) => task.id !== id);
    const removed = nextTasks.length !== tasks.length;

    tasks = nextTasks;

    return removed;
  },
};
