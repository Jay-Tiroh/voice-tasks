import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import {
  DISMISS_ACTION_ID,
  NOTIFICATION_CHANNEL_ID,
  SNOOZE_ACTION_ID,
  TASK_REMINDER_CATEGORY,
} from "./types";

export async function ensureNotificationChannelAsync(): Promise<void> {
  if (Platform.OS !== "android") {
    return;
  }

  try {
    const existing = await Notifications.getNotificationChannelAsync(
      NOTIFICATION_CHANNEL_ID,
    );

    if (existing) {
      return;
    }

    await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
      name: "Task reminders",
      description: "Local reminders for scheduled tasks.",
      importance: AndroidImportance.DEFAULT,
      // Omitting `sound` keeps Android's default notification sound enabled.
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      enableLights: false,
      showBadge: false,
    });
  } catch (error) {
    console.warn(
      "[notifications] Failed to configure the Android notification channel.",
      error,
    );
  }
}

export async function ensureNotificationCategoryAsync(): Promise<void> {
  try {
    await Notifications.setNotificationCategoryAsync(TASK_REMINDER_CATEGORY, [
      {
        identifier: SNOOZE_ACTION_ID,
        buttonTitle: "Snooze",
        // Android handles custom action buttons headlessly via the registered
        // task. iOS needs the app to open so the response listener can run.
        options: { opensAppToForeground: Platform.OS === "ios" },
      },
      {
        identifier: DISMISS_ACTION_ID,
        buttonTitle: "Dismiss",
        options: { opensAppToForeground: Platform.OS === "ios" },
      },
    ]);
  } catch (error) {
    console.warn(
      "[notifications] Failed to configure the reminder notification category.",
      error,
    );
  }
}
