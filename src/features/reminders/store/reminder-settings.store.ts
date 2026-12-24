import { create } from "zustand";

import {
  getReminderSettings,
  resetReminderSettings,
  setReminderSettings,
  type ReminderSettings,
  type ReminderTime,
} from "@/lib/notifications";

type ReminderSettingsState = {
  settings: ReminderSettings;
  setFloorEnabled: (enabled: boolean) => void;
  setTasksEnabled: (enabled: boolean) => void;
  setFloorTime: (index: number, time: ReminderTime) => void;
  setTasksTime: (time: ReminderTime) => void;
  resetSettings: () => void;
};

const persist = (settings: ReminderSettings): ReminderSettings => {
  setReminderSettings(settings);

  return settings;
};

export const useReminderSettingsStore = create<ReminderSettingsState>(
  (set, get) => ({
    settings: getReminderSettings(),
    setFloorEnabled: (enabled) => {
      set({
        settings: persist({ ...get().settings, floorEnabled: enabled }),
      });
    },
    setTasksEnabled: (enabled) => {
      set({
        settings: persist({ ...get().settings, tasksEnabled: enabled }),
      });
    },
    setFloorTime: (index, time) => {
      if (index < 0 || index > 2) {
        return;
      }

      const { settings } = get();
      const floorTimes: [ReminderTime, ReminderTime, ReminderTime] = [
        settings.floorTimes[0],
        settings.floorTimes[1],
        settings.floorTimes[2],
      ];

      floorTimes[index] = { hour: time.hour, minute: time.minute };
      set({ settings: persist({ ...settings, floorTimes }) });
    },
    setTasksTime: (time) => {
      set({
        settings: persist({
          ...get().settings,
          tasksTime: { hour: time.hour, minute: time.minute },
        }),
      });
    },
    resetSettings: () => {
      resetReminderSettings();
      set({ settings: getReminderSettings() });
    },
  }),
);
