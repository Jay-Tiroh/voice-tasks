import { mmkv } from "@/core/storage/mmkv";

import {
  DEFAULT_REMINDER_SETTINGS,
  DEFAULT_SNOOZE_DURATION_MS,
  type ReminderSettings,
  type ReminderTime,
  type TaskNotificationRecord,
} from "./types";

const TASK_MAP_STORAGE_KEY = "notifications.task-map.v1";
const SNOOZE_DURATION_STORAGE_KEY = "notifications.snooze-duration-ms";
const PERMISSION_PROMPTED_STORAGE_KEY = "notifications.permission-prompted";
const REMINDER_SETTINGS_STORAGE_KEY = "notifications.reminder-settings.v1";

type NotificationTaskMap = Record<string, TaskNotificationRecord>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readTaskMap = (): NotificationTaskMap => {
  const raw = mmkv.getString(TASK_MAP_STORAGE_KEY);

  if (!raw) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isRecord(parsed)) {
      return {};
    }

    const map: NotificationTaskMap = {};

    for (const [taskId, value] of Object.entries(parsed)) {
      if (!isRecord(value)) {
        continue;
      }

      const reminderId =
        typeof value.reminderId === "string" ? value.reminderId : undefined;
      const snoozedId =
        typeof value.snoozedId === "string" ? value.snoozedId : undefined;

      if (reminderId || snoozedId) {
        map[taskId] = { reminderId, snoozedId };
      }
    }

    return map;
  } catch {
    return {};
  }
};

const writeTaskMap = (map: NotificationTaskMap) => {
  if (Object.keys(map).length === 0) {
    mmkv.remove(TASK_MAP_STORAGE_KEY);
    return;
  }

  mmkv.set(TASK_MAP_STORAGE_KEY, JSON.stringify(map));
};

export function getAllTaskNotificationRecords(): NotificationTaskMap {
  return readTaskMap();
}

export function getTaskNotificationRecord(
  taskId: string,
): TaskNotificationRecord | undefined {
  return readTaskMap()[taskId];
}

export function setTaskNotificationRecord(
  taskId: string,
  record: TaskNotificationRecord,
) {
  const map = readTaskMap();
  const next: TaskNotificationRecord = {
    reminderId: record.reminderId || undefined,
    snoozedId: record.snoozedId || undefined,
  };

  if (!next.reminderId && !next.snoozedId) {
    delete map[taskId];
  } else {
    map[taskId] = next;
  }

  writeTaskMap(map);
}

export function removeTaskNotificationIdentifier(
  taskId: string,
  identifier: string,
) {
  const map = readTaskMap();
  const record = map[taskId];

  if (!record) {
    return;
  }

  const next: TaskNotificationRecord = {
    reminderId:
      record.reminderId === identifier ? undefined : record.reminderId,
    snoozedId: record.snoozedId === identifier ? undefined : record.snoozedId,
  };

  if (!next.reminderId && !next.snoozedId) {
    delete map[taskId];
  } else {
    map[taskId] = next;
  }

  writeTaskMap(map);
}

export function clearTaskNotificationRecord(taskId: string) {
  const map = readTaskMap();

  if (!(taskId in map)) {
    return;
  }

  delete map[taskId];
  writeTaskMap(map);
}

export function clearAllTaskNotificationRecords() {
  mmkv.remove(TASK_MAP_STORAGE_KEY);
}

export function replaceTaskNotificationRecords(records: NotificationTaskMap) {
  writeTaskMap(records);
}

export function getSnoozeDurationMs(): number {
  const stored = mmkv.getNumber(SNOOZE_DURATION_STORAGE_KEY);

  if (typeof stored === "number" && Number.isFinite(stored) && stored > 0) {
    return stored;
  }

  return DEFAULT_SNOOZE_DURATION_MS;
}

export function setSnoozeDurationMs(durationMs: number) {
  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    return;
  }

  mmkv.set(SNOOZE_DURATION_STORAGE_KEY, durationMs);
}

export function hasRequestedNotificationPermission(): boolean {
  return mmkv.getBoolean(PERMISSION_PROMPTED_STORAGE_KEY) ?? false;
}

export function markNotificationPermissionRequested() {
  mmkv.set(PERMISSION_PROMPTED_STORAGE_KEY, true);
}

const isReminderTime = (value: unknown): value is ReminderTime => {
  if (!isRecord(value)) {
    return false;
  }

  const { hour, minute } = value;

  return (
    typeof hour === "number" &&
    Number.isInteger(hour) &&
    hour >= 0 &&
    hour <= 23 &&
    typeof minute === "number" &&
    Number.isInteger(minute) &&
    minute >= 0 &&
    minute <= 59
  );
};

const cloneTime = (time: ReminderTime): ReminderTime => ({
  hour: time.hour,
  minute: time.minute,
});

export const cloneDefaultReminderSettings = (): ReminderSettings => ({
  floorEnabled: DEFAULT_REMINDER_SETTINGS.floorEnabled,
  floorTimes: [
    cloneTime(DEFAULT_REMINDER_SETTINGS.floorTimes[0]),
    cloneTime(DEFAULT_REMINDER_SETTINGS.floorTimes[1]),
    cloneTime(DEFAULT_REMINDER_SETTINGS.floorTimes[2]),
  ],
  tasksEnabled: DEFAULT_REMINDER_SETTINGS.tasksEnabled,
  tasksTime: cloneTime(DEFAULT_REMINDER_SETTINGS.tasksTime),
});

export function getReminderSettings(): ReminderSettings {
  const raw = mmkv.getString(REMINDER_SETTINGS_STORAGE_KEY);

  if (!raw) {
    return cloneDefaultReminderSettings();
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!isRecord(parsed)) {
      return cloneDefaultReminderSettings();
    }

    const defaults = cloneDefaultReminderSettings();
    const rawFloorTimes = parsed.floorTimes;
    const floorTimes = Array.isArray(rawFloorTimes)
      ? defaults.floorTimes.map((defaultTime, index) => {
          const value: unknown = rawFloorTimes[index];

          return isReminderTime(value) ? cloneTime(value) : defaultTime;
        })
      : defaults.floorTimes;

    return {
      floorEnabled:
        typeof parsed.floorEnabled === "boolean"
          ? parsed.floorEnabled
          : defaults.floorEnabled,
      floorTimes: [floorTimes[0], floorTimes[1], floorTimes[2]],
      tasksEnabled:
        typeof parsed.tasksEnabled === "boolean"
          ? parsed.tasksEnabled
          : defaults.tasksEnabled,
      tasksTime: isReminderTime(parsed.tasksTime)
        ? cloneTime(parsed.tasksTime)
        : defaults.tasksTime,
    };
  } catch {
    return cloneDefaultReminderSettings();
  }
}

export function setReminderSettings(settings: ReminderSettings) {
  mmkv.set(REMINDER_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function resetReminderSettings() {
  mmkv.remove(REMINDER_SETTINGS_STORAGE_KEY);
}
