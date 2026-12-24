export const NOTIFICATION_CHANNEL_ID = "task-reminders";
export const TASK_REMINDER_CATEGORY = "task_reminder";
export const SNOOZE_ACTION_ID = "task_reminder_snooze";
export const DISMISS_ACTION_ID = "task_reminder_dismiss";
export const BACKGROUND_NOTIFICATION_TASK = "voice-tasks-notification-actions";
export const DEFAULT_SNOOZE_DURATION_MS = 5 * 60 * 1000;
export const DAILY_REMINDER_DAYS = 7;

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

export type ReminderTime = {
  hour: number;
  minute: number;
};

export type ReminderSettings = {
  floorEnabled: boolean;
  floorTimes: [ReminderTime, ReminderTime, ReminderTime];
  tasksEnabled: boolean;
  tasksTime: ReminderTime;
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  floorEnabled: true,
  floorTimes: [
    { hour: 9, minute: 0 },
    { hour: 14, minute: 0 },
    { hour: 20, minute: 0 },
  ],
  tasksEnabled: true,
  tasksTime: { hour: 18, minute: 0 },
};

export type DailyReminderKind = "floor" | "tasks";

export type DailyReminderData = {
  daily: DailyReminderKind;
  dateKey: string;
};

export type FloorProgressState = "not_started" | "partly_done" | "nearly_there";

export type DailyReminderTask = {
  title: string;
  dueAt: string | null;
  done: boolean;
};

export type DailyReminderInput = {
  settings: ReminderSettings;
  floorTotal: number;
  floorDoneToday: number;
  tasks: DailyReminderTask[];
  now?: Date;
};

export type NotificationPermissionState =
  "granted" | "denied" | "undetermined" | "unavailable";

export type ExactAlarmPermissionState = "granted" | "denied" | "unavailable";

export type NotificationSettingsStatus = {
  permission: NotificationPermissionState;
  canAskAgain: boolean;
  exactAlarm: ExactAlarmPermissionState | null;
};
