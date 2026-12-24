import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import {
  ensureNotificationCategoryAsync,
  ensureNotificationChannelAsync,
} from "./channels";
import {
  getDailyReminderDataFromContent,
  getReminderDataFromContent,
} from "./payload";
import {
  dismissTaskNotificationAsync,
  snoozeTaskReminderAsync,
} from "./scheduler";
import {
  BACKGROUND_NOTIFICATION_TASK,
  DISMISS_ACTION_ID,
  SNOOZE_ACTION_ID,
} from "./types";

export type NotificationResponseOutcome =
  | { type: "open"; taskId: string }
  | { type: "openToday" }
  | { type: "handled" }
  | { type: "ignored" };

export type HandleNotificationResponseOptions = {
  allowOpenTask?: boolean;
};

let handlerConfigured = false;
let setupPromise: Promise<void> | null = null;
let backgroundTaskRegistration: Promise<void> | null = null;

export function configureNotificationHandler(): void {
  if (handlerConfigured) {
    return;
  }

  handlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.DEFAULT,
    }),
  });
}

async function dismissNotificationSafely(identifier: string): Promise<void> {
  try {
    await Notifications.dismissNotificationAsync(identifier);
  } catch {
    // Nothing to dismiss.
  }
}

export async function handleNotificationResponseAsync(
  response: Notifications.NotificationResponse,
  options: HandleNotificationResponseOptions = {},
): Promise<NotificationResponseOutcome> {
  const data = getReminderDataFromContent(
    response.notification.request.content,
  );
  const dailyData = getDailyReminderDataFromContent(
    response.notification.request.content,
  );
  const { actionIdentifier } = response;
  const notificationIdentifier = response.notification.request.identifier;

  if (actionIdentifier === SNOOZE_ACTION_ID) {
    if (data) {
      await snoozeTaskReminderAsync(data, notificationIdentifier);
    } else {
      await dismissNotificationSafely(notificationIdentifier);
    }

    return { type: "handled" };
  }

  if (actionIdentifier === DISMISS_ACTION_ID) {
    if (data) {
      await dismissTaskNotificationAsync(data.taskId, notificationIdentifier);
    } else {
      await dismissNotificationSafely(notificationIdentifier);
    }

    return { type: "handled" };
  }

  if (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER) {
    if (dailyData) {
      if (!options.allowOpenTask) {
        return { type: "ignored" };
      }

      return { type: "openToday" };
    }

    if (!options.allowOpenTask || !data?.taskId) {
      return { type: "ignored" };
    }

    return { type: "open", taskId: data.taskId };
  }

  return { type: "ignored" };
}

function isNotificationResponsePayload(
  payload: Notifications.NotificationTaskPayload,
): payload is Notifications.NotificationResponse {
  return (
    typeof payload === "object" &&
    payload !== null &&
    "actionIdentifier" in payload &&
    "notification" in payload
  );
}

async function handleBackgroundNotificationPayload(
  payload: Notifications.NotificationTaskPayload,
): Promise<void> {
  if (!isNotificationResponsePayload(payload)) {
    return;
  }

  await handleNotificationResponseAsync(payload, { allowOpenTask: false });
}

if (!TaskManager.isTaskDefined(BACKGROUND_NOTIFICATION_TASK)) {
  TaskManager.defineTask<Notifications.NotificationTaskPayload>(
    BACKGROUND_NOTIFICATION_TASK,
    async ({ data, error }) => {
      if (error || !data) {
        return;
      }

      try {
        await handleBackgroundNotificationPayload(data);
      } catch (taskError) {
        console.warn(
          "[notifications] Failed to handle background notification action.",
          taskError,
        );
      }
    },
  );
}

export function ensureBackgroundNotificationTaskAsync(): Promise<void> {
  if (Platform.OS !== "android") {
    return Promise.resolve();
  }

  if (backgroundTaskRegistration) {
    return backgroundTaskRegistration;
  }

  backgroundTaskRegistration = (async () => {
    try {
      const available = await TaskManager.isAvailableAsync();

      if (!available) {
        return;
      }

      const alreadyRegistered = await TaskManager.isTaskRegisteredAsync(
        BACKGROUND_NOTIFICATION_TASK,
      );

      if (!alreadyRegistered) {
        await Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK);
      }
    } catch (error) {
      console.warn(
        "[notifications] Failed to register the background notification task.",
        error,
      );
    }
  })().finally(() => {
    backgroundTaskRegistration = null;
  });

  return backgroundTaskRegistration;
}

export function ensureNotificationSetupAsync(): Promise<void> {
  if (setupPromise) {
    return setupPromise;
  }

  setupPromise = (async () => {
    await ensureNotificationChannelAsync();
    await ensureNotificationCategoryAsync();
    await ensureBackgroundNotificationTaskAsync();
  })().finally(() => {
    setupPromise = null;
  });

  return setupPromise;
}

export function initializeNotifications(): void {
  configureNotificationHandler();
  void ensureNotificationSetupAsync();
}
