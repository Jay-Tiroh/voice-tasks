import { useEffect } from "react";
import { AppState } from "react-native";

import { useHabitsStore } from "@/features/habits";
import { useTasksStore } from "@/features/tasks";

import { useReminderSettingsStore } from "../store/reminder-settings.store";
import { syncDailyRemindersAsync } from "../utils/daily-reminders";

const RESYNC_DELAY_MS = 400;

/**
 * Keeps the 7-day reminder schedule in sync with tasks, floor progress, and
 * reminder settings. Changes are debounced so rapid edits do not reschedule on
 * every keystroke or check.
 */
export function useDailyReminderSync(): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const clearTimer = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const schedule = () => {
      clearTimer();
      timer = setTimeout(() => {
        timer = null;
        void syncDailyRemindersAsync();
      }, RESYNC_DELAY_MS);
    };

    void syncDailyRemindersAsync();

    const unsubscribeTasks = useTasksStore.subscribe(schedule);
    const unsubscribeHabits = useHabitsStore.subscribe(schedule);
    const unsubscribeSettings = useReminderSettingsStore.subscribe(schedule);
    const appStateSubscription = AppState.addEventListener(
      "change",
      (state) => {
        if (state === "active") {
          schedule();
        }
      },
    );

    return () => {
      clearTimer();
      unsubscribeTasks();
      unsubscribeHabits();
      unsubscribeSettings();
      appStateSubscription.remove();
    };
  }, []);
}
