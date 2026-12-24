import { toKey, useHabitsStore } from "@/features/habits";
import { useTasksStore } from "@/features/tasks";
import {
  syncDailyRemindersAsync as syncDailyNotificationsAsync,
} from "@/lib/notifications";

import { useReminderSettingsStore } from "../store/reminder-settings.store";

export function syncDailyRemindersAsync(): Promise<void> {
  const todayKey = toKey(new Date());
  const habitsState = useHabitsStore.getState();
  const doneIds = new Set(habitsState.logs[todayKey]?.done ?? []);
  const floorDoneToday = habitsState.habits.filter((habit) =>
    doneIds.has(habit.id),
  ).length;

  return syncDailyNotificationsAsync({
    settings: useReminderSettingsStore.getState().settings,
    floorTotal: habitsState.habits.length,
    floorDoneToday,
    tasks: useTasksStore.getState().tasks.map((task) => ({
      title: task.title,
      dueAt: task.dueAt,
      done: task.done,
    })),
  });
}
