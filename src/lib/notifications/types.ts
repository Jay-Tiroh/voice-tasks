export const NOTIFICATION_CHANNEL_ID = "task-reminders";
export const TASK_REMINDER_CATEGORY = "task_reminder";
export const SNOOZE_ACTION_ID = "task_reminder_snooze";
export const DISMISS_ACTION_ID = "task_reminder_dismiss";
export const BACKGROUND_NOTIFICATION_TASK = "voice-tasks-notification-actions";
export const DEFAULT_SNOOZE_DURATION_MS = 5 * 60 * 1000;

export type ReminderKind = "reminder" | "snoozed";

export type ReminderTask = {
  id: string;
  title: string;
  notes?: string;
  dueAt: string | null;
  hasTime: boolean;
  done: boolean;
};

export type TaskNotificationData = {
  taskId: string;
  kind: ReminderKind;
  taskTitle: string;
  taskNotes: string;
};

export type ReminderContentSource = {
  taskId: string;
  taskTitle: string;
  taskNotes?: string;
};

export type TaskNotificationRecord = {
  reminderId?: string;
  snoozedId?: string;
};

export type NotificationPermissionState =
  | "granted"
  | "denied"
  | "undetermined"
  | "unavailable";

export type ExactAlarmPermissionState = "granted" | "denied" | "unavailable";

export type NotificationSettingsStatus = {
  permission: NotificationPermissionState;
  canAskAgain: boolean;
  exactAlarm: ExactAlarmPermissionState | null;
};
