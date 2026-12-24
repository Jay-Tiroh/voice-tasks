import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { ensureNotificationChannelAsync } from "./channels";
import { getReminderDataFromContent } from "./payload";
import {
  hasNotificationPermissionAsync,
  requestNotificationPermissionOnceAsync,
} from "./permissions";
import { enqueueOperation } from "./queue";
import {
  clearAllTaskNotificationRecords,
  clearTaskNotificationRecord,
  getSnoozeDurationMs,
  getTaskNotificationRecord,
  removeTaskNotificationIdentifier,
  replaceTaskNotificationRecords,
  setTaskNotificationRecord,
} from "./storage";
import {
  NOTIFICATION_CHANNEL_ID,
  TASK_REMINDER_CATEGORY,
  type ReminderContentSource,
  type ReminderKind,
  type ReminderTask,
  type TaskNotificationData,
  type TaskNotificationRecord,
} from "./types";

export type SyncTaskReminderOptions = {
  requestPermission?: boolean;
};

export function getFutureDueDate(task: ReminderTask): Date | null {
  if (!task.hasTime || task.done || !task.dueAt) {
    return null;
  }

  const due = new Date(task.dueAt);

  if (Number.isNaN(due.getTime()) || due.getTime() <= Date.now()) {
    return null;
  }

  return due;
}

function buildNotificationContent(
  source: ReminderContentSource,
  kind: ReminderKind,
): Notifications.NotificationContentInput {
  const title = source.taskTitle.trim() || "Task reminder";
  const notes = source.taskNotes?.trim() ?? "";
  const body =
    kind === "snoozed"
      ? "Snoozed reminder"
      : notes || "It's time for this task.";

  return {
    title,
    body,
    data: {
      taskId: source.taskId,
      kind,
      taskTitle: title,
      taskNotes: notes,
    },
    categoryIdentifier: TASK_REMINDER_CATEGORY,
    sound: "default",
    autoDismiss: true,
  };
}

function buildDateTrigger(date: Date): Notifications.DateTriggerInput {
  return {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date,
    delivery: "bestEffort",
    ...(Platform.OS === "android"
      ? { channelId: NOTIFICATION_CHANNEL_ID }
      : {}),
  };
}

async function scheduleNotificationInternal(
  source: ReminderContentSource,
  date: Date,
  kind: ReminderKind,
): Promise<string> {
  await ensureNotificationChannelAsync();

  return Notifications.scheduleNotificationAsync({
    content: buildNotificationContent(source, kind),
    trigger: buildDateTrigger(date),
  });
}

async function getScheduledIdsForTask(taskId: string): Promise<string[]> {
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();

    return scheduled
      .filter((request) => {
        const data = getReminderDataFromContent(request.content);

        return data?.taskId === taskId;
      })
      .map((request) => request.identifier);
  } catch {
    return [];
  }
}

async function cancelIdentifier(identifier: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Already fired or removed.
  }
}

async function dismissPresentedForTask(taskId: string): Promise<void> {
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();

    for (const notification of presented) {
      const data = getReminderDataFromContent(notification.request.content);

      if (data?.taskId === taskId) {
        try {
          await Notifications.dismissNotificationAsync(
            notification.request.identifier,
          );
        } catch {
          // Already dismissed.
        }
      }
    }
  } catch {
    // Notification tray may be unavailable.
  }
}

async function cancelTaskNotificationsInternal(taskId: string): Promise<void> {
  const record = getTaskNotificationRecord(taskId);
  const identifiers = new Set<string>();

  if (record?.reminderId) {
    identifiers.add(record.reminderId);
  }

  if (record?.snoozedId) {
    identifiers.add(record.snoozedId);
  }

  for (const identifier of await getScheduledIdsForTask(taskId)) {
    identifiers.add(identifier);
  }

  for (const identifier of identifiers) {
    await cancelIdentifier(identifier);
  }

  await dismissPresentedForTask(taskId);
  clearTaskNotificationRecord(taskId);
}

/**
 * Schedules, reschedules, or removes the reminder for a task. Safe to call
 * repeatedly; failures are logged and never thrown to the caller.
 */
export function syncTaskReminderAsync(
  task: ReminderTask,
  options: SyncTaskReminderOptions = {},
): Promise<void> {
  return enqueueOperation(async () => {
    try {
      const dueDate = getFutureDueDate(task);

      if (!dueDate) {
        await cancelTaskNotificationsInternal(task.id);
        return;
      }

      let permissionGranted = await hasNotificationPermissionAsync();

      if (!permissionGranted && options.requestPermission) {
        permissionGranted = await requestNotificationPermissionOnceAsync();
      }

      // Remove any existing reminder or snoozed notification before
      // scheduling so the task always has exactly one pending reminder.
      await cancelTaskNotificationsInternal(task.id);

      if (!permissionGranted) {
        return;
      }

      const identifier = await scheduleNotificationInternal(
        {
          taskId: task.id,
          taskTitle: task.title,
          taskNotes: task.notes,
        },
        dueDate,
        "reminder",
      );

      setTaskNotificationRecord(task.id, { reminderId: identifier });
    } catch (error) {
      console.warn(
        `[notifications] Failed to schedule reminder for task "${task.id}".`,
        error,
      );
    }
  });
}

export function cancelTaskReminderAsync(taskId: string): Promise<void> {
  return enqueueOperation(async () => {
    try {
      await cancelTaskNotificationsInternal(taskId);
    } catch (error) {
      console.warn(
        `[notifications] Failed to cancel reminders for task "${taskId}".`,
        error,
      );
    }
  });
}

export function dismissTaskNotificationAsync(
  taskId: string,
  notificationIdentifier: string,
): Promise<void> {
  return enqueueOperation(async () => {
    try {
      await Notifications.dismissNotificationAsync(notificationIdentifier);
    } catch {
      // Already dismissed.
    }

    removeTaskNotificationIdentifier(taskId, notificationIdentifier);
  });
}

export function snoozeTaskReminderAsync(
  data: TaskNotificationData,
  originalNotificationIdentifier?: string,
): Promise<void> {
  return enqueueOperation(async () => {
    try {
      const permissionGranted = await hasNotificationPermissionAsync();

      // Clearing the task's existing scheduled and presented notifications
      // prevents duplicate reminders and resolves the original notification.
      await cancelTaskNotificationsInternal(data.taskId);

      if (originalNotificationIdentifier) {
        try {
          await Notifications.dismissNotificationAsync(
            originalNotificationIdentifier,
          );
        } catch {
          // Already dismissed.
        }
      }

      if (!permissionGranted) {
        return;
      }

      const snoozeDate = new Date(Date.now() + getSnoozeDurationMs());
      const identifier = await scheduleNotificationInternal(
        {
          taskId: data.taskId,
          taskTitle: data.taskTitle,
          taskNotes: data.taskNotes,
        },
        snoozeDate,
        "snoozed",
      );

      setTaskNotificationRecord(data.taskId, { snoozedId: identifier });
    } catch (error) {
      console.warn(
        `[notifications] Failed to snooze reminder for task "${data.taskId}".`,
        error,
      );
    }
  });
}

export function cancelAllRemindersAsync(): Promise<void> {
  return enqueueOperation(async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await Notifications.dismissAllNotificationsAsync();
    } catch (error) {
      console.warn("[notifications] Failed to cancel all reminders.", error);
    }

    clearAllTaskNotificationRecords();
  });
}

/**
 * Reconciles scheduled notifications with the saved task list. Cancels
 * reminders for missing or completed tasks, removes duplicates, and schedules
 * missing reminders for future timed tasks. Never prompts for permission.
 */
export function reconcileTaskRemindersAsync(
  tasks: ReminderTask[],
): Promise<void> {
  return enqueueOperation(async () => {
    try {
      const tasksById = new Map(tasks.map((task) => [task.id, task]));
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      const records: Record<string, TaskNotificationRecord> = {};
      const identifiersToCancel = new Set<string>();
      const removedTaskIds = new Set<string>();

      for (const request of scheduled) {
        const data = getReminderDataFromContent(request.content);

        if (!data) {
          continue;
        }

        const task = tasksById.get(data.taskId);

        if (!task || task.done) {
          identifiersToCancel.add(request.identifier);
          removedTaskIds.add(data.taskId);
          continue;
        }

        const record = records[data.taskId] ?? {};

        if (data.kind === "snoozed") {
          if (record.snoozedId) {
            identifiersToCancel.add(request.identifier);
          } else {
            record.snoozedId = request.identifier;
          }
        } else if (record.reminderId) {
          identifiersToCancel.add(request.identifier);
        } else {
          record.reminderId = request.identifier;
        }

        records[data.taskId] = record;
      }

      for (const identifier of identifiersToCancel) {
        await cancelIdentifier(identifier);
      }

      for (const task of tasks) {
        if (task.done) {
          removedTaskIds.add(task.id);
        }
      }

      for (const taskId of removedTaskIds) {
        await dismissPresentedForTask(taskId);
      }

      replaceTaskNotificationRecords(records);

      let permissionGranted: boolean | null = null;

      for (const task of tasks) {
        if (task.done) {
          continue;
        }

        const record = records[task.id];

        if (record?.reminderId || record?.snoozedId) {
          continue;
        }

        const dueDate = getFutureDueDate(task);

        if (!dueDate) {
          continue;
        }

        if (permissionGranted === null) {
          permissionGranted = await hasNotificationPermissionAsync();
        }

        if (!permissionGranted) {
          continue;
        }

        try {
          const identifier = await scheduleNotificationInternal(
            {
              taskId: task.id,
              taskTitle: task.title,
              taskNotes: task.notes,
            },
            dueDate,
            "reminder",
          );

          setTaskNotificationRecord(task.id, { reminderId: identifier });
        } catch (error) {
          console.warn(
            `[notifications] Failed to schedule reminder for task "${task.id}".`,
            error,
          );
        }
      }
    } catch (error) {
      console.warn(
        "[notifications] Failed to reconcile scheduled notifications.",
        error,
      );
    }
  });
}
