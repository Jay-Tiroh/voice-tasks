export const MAX_HABITS = 3;

export type Habit = {
  id: string;
  title: string;
};

export type DayLog = {
  done: string[];
  total: number;
};
