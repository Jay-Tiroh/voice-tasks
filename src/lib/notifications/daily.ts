import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { ensureNotificationChannelAsync } from "./channels";
import { getDailyReminderDataFromContent } from "./payload";
import { hasNotificationPermissionAsync } from "./permissions";
import { enqueueOperation } from "./queue";
import {
  DAILY_REMINDER_DAYS,
  NOTIFICATION_CHANNEL_ID,
  type DailyReminderData,
  type DailyReminderInput,
  type DailyReminderKind,
  type DailyReminderTask,
  type FloorProgressState,
  type ReminderTime,
} from "./types";

type LocalDateKey = string;

const pad = (value: number) => String(value).padStart(2, "0");

const toDateKey = (date: Date): LocalDateKey =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const startOfLocalDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const addLocalDays = (date: Date, days: number): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const combineLocalDateAndTime = (date: Date, time: ReminderTime): Date =>
  new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    time.hour,
    time.minute,
    0,
    0,
  );

const formatWeekday = (date: Date): string =>
  date.toLocaleDateString("en-US", { weekday: "long" });

const shortenTitle = (title: string, maxLength = 56): string => {
  const trimmed = title.trim().replace(/\s+/g, " ");

  if (trimmed.length <= maxLength) {
    return trimmed;
  }

  return `${trimmed.slice(0, maxLength - 1).trimEnd()}…`;
};

const pick = <T>(items: readonly T[], seed: number): T =>
  items[Math.abs(Math.trunc(seed)) % items.length] ?? items[0]!;

const FLOOR_MESSAGES: Record<FloorProgressState, readonly string[]> = {
  not_started: [
    "Your floor is waiting. Pick one small thing to start.",
    "Nothing on your floor yet. One tiny win starts it.",
    "Today's floor is untouched. Start with the easiest one.",
    "Ready when you are — your floor hasn't started yet.",
  ],
  partly_done: [
    "You're partway there. Keep the streak going.",
    "Good start. A little more and your floor is done.",
    "Halfway-ish. One more habit keeps it moving.",
    "Nice progress. Keep stacking the small wins.",
  ],
  nearly_there: [
    "Almost there — just one left on your floor.",
    "One habit away from finishing your floor.",
    "So close! Finish the last one and you're done.",
    "Nearly there. One last habit wraps up your floor.",
  ],
};

const FLOOR_FUTURE_MESSAGES: readonly string[] = [
  "Your floor is ready whenever you are.",
  "A quick check-in for your floor.",
  "Take a moment for your floor today.",
  "Your floor check-in is here.",
];

const TASK_TODAY_BODIES: readonly ((firstTask: string) => string)[] = [
  (firstTask) => `Start with “${firstTask}”.`,
  (firstTask) => `First up: “${firstTask}”.`,
  (firstTask) => `Maybe start with “${firstTask}”.`,
  (firstTask) => `One place to begin: “${firstTask}”.`,
];

const getFloorProgressState = (
  done: number,
  total: number,
): FloorProgressState | "complete" | "empty" => {
  if (total <= 0) {
    return "empty";
  }

  if (done <= 0) {
    return "not_started";
  }

  if (done >= total) {
    return "complete";
  }

  if (total - done === 1) {
    return "nearly_there";
  }

  return "partly_done";
};

const getUndoneTasksForToday = (
  tasks: readonly DailyReminderTask[],
  now: Date,
): DailyReminderTask[] => {
  const endOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59,
    999,
  );
  const undone = tasks.filter((task) => {
    if (task.done || !task.dueAt) {
      return false;
    }

    const due = new Date(task.dueAt);

    if (Number.isNaN(due.getTime())) {
      return false;
    }

    return due.getTime() <= endOfToday.getTime();
  });

  return undone.sort((a, b) => {
    const aTime = a.dueAt
      ? new Date(a.dueAt).getTime()
      : Number.MAX_SAFE_INTEGER;
    const bTime = b.dueAt
      ? new Date(b.dueAt).getTime()
      : Number.MAX_SAFE_INTEGER;

    return aTime - bTime;
  });
};

const getTasksForDateKey = (
  tasks: readonly DailyReminderTask[],
  dateKey: LocalDateKey,
): DailyReminderTask[] =>
  tasks.filter((task) => {
    if (task.done || !task.dueAt) {
      return false;
    }

    const due = new Date(task.dueAt);

    if (Number.isNaN(due.getTime())) {
      return false;
    }

    return toDateKey(due) === dateKey;
  });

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

function buildDailyContent(
  title: string,
  body: string,
  data: DailyReminderData,
): Notifications.NotificationContentInput {
  return {
    title,
    body,
    data: { ...data },
    sound: "default",
    autoDismiss: true,
  };
}

function buildFloorReminderContent(options: {
  dateKey: LocalDateKey;
  dayOffset: number;
  slot: number;
  floorDoneToday: number;
  floorTotal: number;
}): Notifications.NotificationContentInput {
  const { dateKey, dayOffset, slot, floorDoneToday, floorTotal } = options;
  const data: DailyReminderData = { daily: "floor", dateKey };
  const state =
    dayOffset === 0
      ? getFloorProgressState(floorDoneToday, floorTotal)
      : "empty";

  const body =
    dayOffset === 0 && state !== "empty" && state !== "complete"
      ? pick(FLOOR_MESSAGES[state], dayOffset + slot)
      : pick(FLOOR_FUTURE_MESSAGES, dayOffset + slot);

  return buildDailyContent("Floor check-in", body, data);
}

function buildTasksTodayContent(
  undoneToday: readonly DailyReminderTask[],
  dateKey: LocalDateKey,
  now: Date,
): Notifications.NotificationContentInput {
  const count = undoneToday.length;
  const firstTitle = shortenTitle(undoneToday[0]?.title ?? "your task");
  const title = count === 1 ? "1 task left today" : `${count} tasks left today`;
  const body = pick(TASK_TODAY_BODIES, now.getDate())(firstTitle);

  return buildDailyContent(title, body, { daily: "tasks", dateKey });
}

function buildTasksFutureContent(
  date: Date,
  dayOffset: number,
  dateKey: LocalDateKey,
): Notifications.NotificationContentInput {
  if (dayOffset === 1) {
    return buildDailyContent(
      "Tasks for tomorrow",
      "You have tasks planned for tomorrow.",
      { daily: "tasks", dateKey },
    );
  }

  const weekday = formatWeekday(date);

  return buildDailyContent(
    `Tasks for ${weekday}`,
    `You have tasks planned for ${weekday}.`,
    { daily: "tasks", dateKey },
  );
}

async function cancelIdentifier(identifier: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Already fired or removed.
  }
}

async function dismissPresentedDailyAsync(
  kind: DailyReminderKind,
  dateKey: LocalDateKey,
): Promise<void> {
  try {
    const presented = await Notifications.getPresentedNotificationsAsync();

    for (const notification of presented) {
      const data = getDailyReminderDataFromContent(
        notification.request.content,
      );

      if (data?.daily !== kind || data.dateKey !== dateKey) {
        continue;
      }

      try {
        await Notifications.dismissNotificationAsync(
          notification.request.identifier,
        );
      } catch {
        // Already dismissed.
      }
    }
  } catch {
    // Notification tray may be unavailable.
  }
}

export function syncDailyRemindersAsync(
  input: DailyReminderInput,
): Promise<void> {
  return enqueueOperation(async () => {
    try {
      await ensureNotificationChannelAsync();

      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      const existingDaily = scheduled.filter((request) =>
        Boolean(getDailyReminderDataFromContent(request.content)),
      );

      for (const request of existingDaily) {
        await cancelIdentifier(request.identifier);
      }

      const permissionGranted = await hasNotificationPermissionAsync();
      const now = input.now ?? new Date();
      const today = startOfLocalDay(now);
      const todayKey = toDateKey(today);
      const undoneToday = getUndoneTasksForToday(input.tasks, now);
      const floorState = getFloorProgressState(
        input.floorDoneToday,
        input.floorTotal,
      );
      const tasksCompleteToday = undoneToday.length === 0;

      if (floorState === "complete") {
        await dismissPresentedDailyAsync("floor", todayKey);
      }

      if (tasksCompleteToday) {
        await dismissPresentedDailyAsync("tasks", todayKey);
      }

      if (!permissionGranted) {
        return;
      }

      for (let dayOffset = 0; dayOffset < DAILY_REMINDER_DAYS; dayOffset += 1) {
        const day = addLocalDays(today, dayOffset);
        const dateKey = toDateKey(day);

        if (input.settings.floorEnabled && input.floorTotal > 0) {
          const skipToday = dayOffset === 0 && floorState === "complete";

          if (!skipToday) {
            for (
              let slot = 0;
              slot < input.settings.floorTimes.length;
              slot += 1
            ) {
              const time = input.settings.floorTimes[slot];

              if (!time) {
                continue;
              }

              const fireDate = combineLocalDateAndTime(day, time);

              if (fireDate.getTime() <= now.getTime()) {
                continue;
              }

              await Notifications.scheduleNotificationAsync({
                content: buildFloorReminderContent({
                  dateKey,
                  dayOffset,
                  slot,
                  floorDoneToday: input.floorDoneToday,
                  floorTotal: input.floorTotal,
                }),
                trigger: buildDateTrigger(fireDate),
              });
            }
          }
        }

        if (input.settings.tasksEnabled) {
          const fireDate = combineLocalDateAndTime(
            day,
            input.settings.tasksTime,
          );

          if (fireDate.getTime() <= now.getTime()) {
            continue;
          }

          if (dayOffset === 0) {
            if (tasksCompleteToday) {
              continue;
            }

            await Notifications.scheduleNotificationAsync({
              content: buildTasksTodayContent(undoneToday, dateKey, now),
              trigger: buildDateTrigger(fireDate),
            });
            continue;
          }

          if (getTasksForDateKey(input.tasks, dateKey).length === 0) {
            continue;
          }

          await Notifications.scheduleNotificationAsync({
            content: buildTasksFutureContent(day, dayOffset, dateKey),
            trigger: buildDateTrigger(fireDate),
          });
        }
      }
    } catch (error) {
      console.warn(
        "[notifications] Failed to schedule daily reminders.",
        error,
      );
    }
  });
}
