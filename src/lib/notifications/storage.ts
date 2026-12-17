import { mmkv } from "@/core/storage/mmkv";

import {
  DEFAULT_SNOOZE_DURATION_MS,
  type TaskNotificationRecord,
} from "./types";

const TASK_MAP_STORAGE_KEY = "notifications.task-map.v1";
const SNOOZE_DURATION_STORAGE_KEY = "notifications.snooze-duration-ms";
const PERMISSION_PROMPTED_STORAGE_KEY = "notifications.permission-prompted";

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

export function replaceTaskNotificationRecords(
  records: NotificationTaskMap,
) {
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
