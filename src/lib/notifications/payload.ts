import type {
  DailyReminderData,
  DailyReminderKind,
  ReminderKind,
  TaskNotificationData,
} from "./types";

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readNotificationData = (content: unknown): unknown => {
  if (!isRecord(content)) {
    return null;
  }

  let raw: unknown = content.data;

  // Android background task payloads expose the serialized content.data as a
  // dataString rather than the mapped object exposed to foreground listeners.
  if (
    (raw === undefined || raw === null) &&
    typeof content.dataString === "string"
  ) {
    try {
      raw = JSON.parse(content.dataString) as unknown;
    } catch {
      return null;
    }
  }

  return raw;
};

export function parseReminderData(value: unknown): TaskNotificationData | null {
  if (!isRecord(value)) {
    return null;
  }

  const taskId = typeof value.taskId === "string" ? value.taskId.trim() : "";

  if (!taskId) {
    return null;
  }

  const kind: ReminderKind = value.kind === "snoozed" ? "snoozed" : "reminder";
  const taskTitle =
    typeof value.taskTitle === "string" && value.taskTitle.trim().length > 0
      ? value.taskTitle.trim()
      : "Task reminder";
  const taskNotes = typeof value.taskNotes === "string" ? value.taskNotes : "";

  return { taskId, kind, taskTitle, taskNotes };
}

export function parseDailyReminderData(
  value: unknown,
): DailyReminderData | null {
  if (!isRecord(value)) {
    return null;
  }

  const daily: DailyReminderKind | null =
    value.daily === "floor"
      ? "floor"
      : value.daily === "tasks"
        ? "tasks"
        : null;

  if (!daily) {
    return null;
  }

  const dateKey =
    typeof value.dateKey === "string" && DATE_KEY_PATTERN.test(value.dateKey)
      ? value.dateKey
      : "";

  if (!dateKey) {
    return null;
  }

  return { daily, dateKey };
}

export function getReminderDataFromContent(
  content: unknown,
): TaskNotificationData | null {
  return parseReminderData(readNotificationData(content));
}

export function getDailyReminderDataFromContent(
  content: unknown,
): DailyReminderData | null {
  return parseDailyReminderData(readNotificationData(content));
}
