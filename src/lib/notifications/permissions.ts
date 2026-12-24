import Constants from "expo-constants";
import * as IntentLauncher from "expo-intent-launcher";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import { IosAuthorizationStatus } from "expo-notifications";
import { Platform } from "react-native";

import { ensureNotificationChannelAsync } from "./channels";
import {
  hasRequestedNotificationPermission,
  markNotificationPermissionRequested,
} from "./storage";
import type {
  ExactAlarmPermissionState,
  NotificationPermissionState,
  NotificationSettingsStatus,
} from "./types";

export type NotificationPermissionSnapshot = {
  state: NotificationPermissionState;
  canAskAgain: boolean;
};

let permissionRequestPromise: Promise<boolean> | null = null;

function isPermissionGranted(
  permissions: Notifications.NotificationPermissionsStatus,
): boolean {
  if (permissions.granted) {
    return true;
  }

  const iosStatus = permissions.ios?.status;

  return (
    iosStatus === IosAuthorizationStatus.PROVISIONAL ||
    iosStatus === IosAuthorizationStatus.EPHEMERAL
  );
}

export async function getNotificationPermissionSnapshotAsync(): Promise<NotificationPermissionSnapshot> {
  try {
    const permissions = await Notifications.getPermissionsAsync();

    if (isPermissionGranted(permissions)) {
      return { state: "granted", canAskAgain: permissions.canAskAgain };
    }

    if (permissions.status === Notifications.PermissionStatus.UNDETERMINED) {
      return { state: "undetermined", canAskAgain: permissions.canAskAgain };
    }

    return { state: "denied", canAskAgain: permissions.canAskAgain };
  } catch {
    return { state: "unavailable", canAskAgain: false };
  }
}

export async function hasNotificationPermissionAsync(): Promise<boolean> {
  const snapshot = await getNotificationPermissionSnapshotAsync();

  return snapshot.state === "granted";
}

function requestNotificationPermissionInternal(
  respectPreviousPrompt: boolean,
): Promise<boolean> {
  if (permissionRequestPromise) {
    return permissionRequestPromise;
  }

  permissionRequestPromise = (async () => {
    try {
      const snapshot = await getNotificationPermissionSnapshotAsync();

      if (snapshot.state === "granted") {
        return true;
      }

      if (
        snapshot.state !== "undetermined" ||
        !snapshot.canAskAgain ||
        (respectPreviousPrompt && hasRequestedNotificationPermission())
      ) {
        return false;
      }

      await ensureNotificationChannelAsync();

      const result = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: false, allowSound: true },
        android: {},
      });

      markNotificationPermissionRequested();

      return isPermissionGranted(result);
    } catch (error) {
      console.warn(
        "[notifications] Failed to request notification permission.",
        error,
      );
      return false;
    }
  })().finally(() => {
    permissionRequestPromise = null;
  });

  return permissionRequestPromise;
}

/**
 * Requests notification permission at most once. After a denial it never
 * prompts again; the Settings screen explains how to enable access later.
 */
export function requestNotificationPermissionOnceAsync(): Promise<boolean> {
  return requestNotificationPermissionInternal(true);
}

/**
 * Requests notification permission when the user explicitly asks for it from
 * Settings, even if the automatic first-run prompt already ran.
 */
export function requestNotificationPermissionAsync(): Promise<boolean> {
  return requestNotificationPermissionInternal(false);
}

export async function getExactAlarmPermissionStateAsync(): Promise<ExactAlarmPermissionState | null> {
  if (Platform.OS !== "android") {
    return null;
  }

  try {
    const permissions = await Notifications.getExactAlarmPermissionsAsync();

    return permissions.granted ? "granted" : "denied";
  } catch {
    return "unavailable";
  }
}

export async function requestExactAlarmPermissionAsync(): Promise<boolean> {
  if (Platform.OS !== "android") {
    return true;
  }

  try {
    const permissions = await Notifications.requestExactAlarmPermissionsAsync();

    return permissions.granted;
  } catch (error) {
    console.warn("[notifications] Failed to open exact alarm settings.", error);
    return false;
  }
}

export async function getNotificationSettingsStatusAsync(): Promise<NotificationSettingsStatus> {
  const [permission, exactAlarm] = await Promise.all([
    getNotificationPermissionSnapshotAsync(),
    getExactAlarmPermissionStateAsync(),
  ]);

  return {
    permission: permission.state,
    canAskAgain: permission.canAskAgain,
    exactAlarm,
  };
}

export async function openNotificationSettingsAsync(): Promise<void> {
  try {
    if (Platform.OS === "android") {
      const packageName = Constants.expoConfig?.android?.package;

      if (packageName) {
        await IntentLauncher.startActivityAsync(
          IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS,
          {
            extra: {
              "android.provider.extra.APP_PACKAGE": packageName,
            },
          },
        );
        return;
      }
    }

    await Linking.openSettings();
  } catch (error) {
    console.warn(
      "[notifications] Failed to open system notification settings.",
      error,
    );

    try {
      await Linking.openSettings();
    } catch {
      // Nothing else to do if the platform cannot open settings.
    }
  }
}
