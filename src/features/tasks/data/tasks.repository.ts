import type { Task } from "../types/task.types";

const atTime = (dayOffset: number, hours: number, minutes = 0) => {
  const date = new Date();

  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);

  return date.toISOString();
};

const createSeedTasks = (): Task[] => [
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
];

export type TasksRepository = {
  list: () => Task[];
  save: (tasks: Task[]) => void;
};

let tasks: Task[] = createSeedTasks();

export const tasksRepository: TasksRepository = {
  list: () => tasks.map((task) => ({ ...task })),
  save: (nextTasks) => {
    tasks = nextTasks.map((task) => ({ ...task }));
  },
};
