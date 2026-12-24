import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";

import { mmkv } from "@/core/storage/mmkv";

import { isDateKey } from "./dates";
import { MAX_HABITS, type DayLog, type Habit } from "./types";

const STORAGE_KEY = "habits.v1";
const CORRUPT_BACKUP_KEY = "habits.v1.corrupt";
const SCHEMA_VERSION = 1;

type HabitsData = {
  startDate: string | null;
  habits: Habit[];
  logs: Record<string, DayLog>;
};

type HabitsState = HabitsData & {
  addHabit: (title: string, today: string) => void;
  updateHabit: (id: string, title: string) => void;
  removeHabit: (id: string, today: string) => void;
  toggle: (id: string, today: string) => void;
  clearHabits: () => void;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const parseHabit = (value: unknown): Habit | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { id, title } = value;

  if (typeof id !== "string" || id.trim().length === 0) {
    return null;
  }

  if (typeof title !== "string" || title.trim().length === 0) {
    return null;
  }

  return { id, title };
};

const parseDayLog = (value: unknown): DayLog | null => {
  if (!isRecord(value)) {
    return null;
  }

  const { done, total } = value;

  if (
    !Array.isArray(done) ||
    !done.every((id): id is string => typeof id === "string")
  ) {
    return null;
  }

  if (typeof total !== "number" || !Number.isInteger(total) || total < 0) {
    return null;
  }

  return { done: [...new Set(done)], total };
};

const sanitizeHabitsData = (value: unknown): HabitsData => {
  if (!isRecord(value)) {
    return { startDate: null, habits: [], logs: {} };
  }

  const startDate =
    typeof value.startDate === "string" && isDateKey(value.startDate)
      ? value.startDate
      : null;
  const habits: Habit[] = [];
  const seenIds = new Set<string>();

  if (Array.isArray(value.habits)) {
    for (const item of value.habits) {
      const habit = parseHabit(item);

      if (!habit || seenIds.has(habit.id)) {
        continue;
      }

      seenIds.add(habit.id);
      habits.push(habit);

      if (habits.length >= MAX_HABITS) {
        break;
      }
    }
  }

  const logs: Record<string, DayLog> = {};

  if (isRecord(value.logs)) {
    for (const [key, rawLog] of Object.entries(value.logs)) {
      if (!isDateKey(key)) {
        continue;
      }

      const log = parseDayLog(rawLog);

      if (log) {
        logs[key] = log;
      }
    }
  }

  return { startDate, habits, logs };
};

const quarantineCorruptData = (raw: string) => {
  try {
    const existingBackup = mmkv.getString(CORRUPT_BACKUP_KEY);

    if (existingBackup !== raw) {
      mmkv.set(CORRUPT_BACKUP_KEY, raw);
    }
  } catch {
    // Ignore storage failures while still resetting to a safe state.
  }

  console.warn(
    "[habits] Stored habits could not be read; preserved a backup and started fresh.",
  );
};

const habitsStateStorage: StateStorage = {
  getItem: (name) => {
    let raw: string | undefined;

    try {
      raw = mmkv.getString(name);
    } catch {
      return null;
    }

    if (!raw) {
      return null;
    }

    try {
      JSON.parse(raw);

      return raw;
    } catch {
      quarantineCorruptData(raw);

      try {
        mmkv.remove(name);
      } catch {
        // Ignore removal failures; the in-memory state still starts fresh.
      }

      return null;
    }
  },
  setItem: (name, value) => {
    try {
      mmkv.set(name, value);
    } catch (error) {
      console.warn("[habits] Could not persist habits.", error);
    }
  },
  removeItem: (name) => {
    try {
      mmkv.remove(name);
    } catch {
      // Ignore storage failures.
    }
  },
};

const createHabitId = (existingIds: ReadonlySet<string>) => {
  let id = "";

  do {
    id = `habit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  } while (existingIds.has(id));

  return id;
};

const keepKnownDoneIds = (done: string[], habits: Habit[]) => {
  const habitIds = new Set(habits.map((habit) => habit.id));

  return done.filter((doneId) => habitIds.has(doneId));
};

export const useHabitsStore = create<HabitsState>()(
  persist(
    (set, get) => ({
      startDate: null,
      habits: [],
      logs: {},
      addHabit: (title, today) => {
        const trimmed = title.trim();

        if (!trimmed || !isDateKey(today)) {
          return;
        }

        const { startDate, habits, logs } = get();

        if (habits.length >= MAX_HABITS) {
          return;
        }

        const existingIds = new Set(habits.map((habit) => habit.id));
        const habit: Habit = {
          id: createHabitId(existingIds),
          title: trimmed,
        };
        const nextHabits = [...habits, habit];
        const nextLogs = { ...logs };
        const todayLog = nextLogs[today];

        if (todayLog) {
          nextLogs[today] = {
            done: keepKnownDoneIds(todayLog.done, nextHabits),
            total: nextHabits.length,
          };
        }

        set({
          startDate: startDate ?? today,
          habits: nextHabits,
          logs: nextLogs,
        });
      },
      updateHabit: (id, title) => {
        const trimmed = title.trim();
        const { habits } = get();

        if (!trimmed || !habits.some((habit) => habit.id === id)) {
          return;
        }

        set({
          habits: habits.map((habit) =>
            habit.id === id ? { ...habit, title: trimmed } : habit,
          ),
        });
      },
      removeHabit: (id, today) => {
        if (!isDateKey(today)) {
          return;
        }

        const { habits, logs } = get();

        if (!habits.some((habit) => habit.id === id)) {
          return;
        }

        const nextHabits = habits.filter((habit) => habit.id !== id);
        const nextLogs = { ...logs };
        const todayLog = nextLogs[today];

        if (todayLog) {
          if (nextHabits.length === 0) {
            delete nextLogs[today];
          } else {
            nextLogs[today] = {
              done: keepKnownDoneIds(todayLog.done, nextHabits),
              total: nextHabits.length,
            };
          }
        }

        set({ habits: nextHabits, logs: nextLogs });
      },
      toggle: (id, today) => {
        if (!isDateKey(today)) {
          return;
        }

        const { habits, logs } = get();

        if (!habits.some((habit) => habit.id === id)) {
          return;
        }

        const currentLog = logs[today];
        const done = new Set(keepKnownDoneIds(currentLog?.done ?? [], habits));

        if (done.has(id)) {
          done.delete(id);
        } else {
          done.add(id);
        }

        set({
          logs: {
            ...logs,
            [today]: {
              done: [...done],
              total: habits.length,
            },
          },
        });
      },
      clearHabits: () => {
        try {
          mmkv.remove(CORRUPT_BACKUP_KEY);
        } catch {
          // Ignore storage failures; the persisted state still resets.
        }

        set({ startDate: null, habits: [], logs: {} });
      },
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createJSONStorage<HabitsData>(() => habitsStateStorage),
      partialize: (state): HabitsData => ({
        startDate: state.startDate,
        habits: state.habits,
        logs: state.logs,
      }),
      migrate: (persistedState) => sanitizeHabitsData(persistedState),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...sanitizeHabitsData(persistedState),
      }),
    },
  ),
);
