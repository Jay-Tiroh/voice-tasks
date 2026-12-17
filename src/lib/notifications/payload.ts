import type { ReminderKind, TaskNotificationData } from "./types";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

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

export function getReminderDataFromContent(
  content: unknown,
): TaskNotificationData | null {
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

  return parseReminderData(raw);
}
