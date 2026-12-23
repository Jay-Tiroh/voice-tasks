import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, View } from "react-native";

import { appwriteClient } from "@/core/appwrite";
import { APPWRITE_CONFIG } from "@/core/config/appwrite";
import {
  getNotificationSettingsStatusAsync,
  getSnoozeDurationMs,
  openNotificationSettingsAsync,
  requestExactAlarmPermissionAsync,
  type NotificationSettingsStatus,
} from "@/lib/notifications";
import {
  AppText,
  Button,
  Card,
  Screen,
  SectionLabel,
} from "@/shared/components/ui";

function getPermissionLabel(status: NotificationSettingsStatus | null): string {
  if (!status) {
    return "Checking...";
  }

  switch (status.permission) {
    case "granted":
      return "Enabled";
    case "denied":
      return "Blocked";
    case "undetermined":
      return "Not requested";
    case "unavailable":
      return "Unavailable";
  }
}

export function SettingsScreen() {
  const [status, setStatus] = useState<NotificationSettingsStatus | null>(null);
  const [requestingExactAlarm, setRequestingExactAlarm] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const refreshStatus = useCallback(async () => {
    setStatus(await getNotificationSettingsStatusAsync());
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshStatus();
    }, [refreshStatus]),
  );

  const handleOpenNotificationSettings = useCallback(async () => {
    await openNotificationSettingsAsync();
    await refreshStatus();
  }, [refreshStatus]);

  const handleRequestExactAlarm = useCallback(async () => {
    setRequestingExactAlarm(true);

    try {
      await requestExactAlarmPermissionAsync();
    } finally {
      setRequestingExactAlarm(false);
      await refreshStatus();
    }
  }, [refreshStatus]);

  const handleTestConnection = useCallback(async () => {
    setTestingConnection(true);
    setConnectionResult(null);

    try {
      await appwriteClient.ping();
      setConnectionResult({ ok: true, message: "Connected to Appwrite." });
    } catch (error) {
      setConnectionResult({
        ok: false,
        message:
          error instanceof Error ? error.message : "Could not reach Appwrite.",
      });
    } finally {
      setTestingConnection(false);
    }
  }, []);

  const snoozeMinutes = Math.round(getSnoozeDurationMs() / 60_000);
  const notificationsGranted = status?.permission === "granted";
  const exactAlarm = status?.exactAlarm ?? null;

  return (
    <Screen
      scroll
      edges={["top", "left", "right"]}
      contentContainerClassName="gap-6 px-5 pb-32 pt-6"
    >
      <View className="gap-1">
        <AppText variant="title">Settings</AppText>
        <AppText tone="muted">Notification access and reminder timing.</AppText>
      </View>

      <View className="gap-3">
        <SectionLabel>Notifications</SectionLabel>
        <Card padding="md" className="gap-3">
          <View className="flex-row items-center justify-between gap-3">
            <AppText variant="label">Task reminders</AppText>
            <AppText
              variant="caption"
              tone={notificationsGranted ? "primary" : "muted"}
              className="font-lexend-medium"
            >
              {getPermissionLabel(status)}
            </AppText>
          </View>

          <AppText tone="muted">
            Reminders are scheduled locally on this device when you save a task
            with a time. No account or push server is needed.
          </AppText>

          {!notificationsGranted ? (
            <>
              <AppText variant="caption" tone="muted">
                {status?.permission === "denied"
                  ? "Notifications are turned off for Voice Tasks. You can enable them in system settings."
                  : "Voice Tasks asks for notification access the first time you save a task with a time."}
              </AppText>
              <Button
                variant="secondary"
                fullWidth
                onPress={() => {
                  void handleOpenNotificationSettings();
                }}
              >
                Open notification settings
              </Button>
            </>
          ) : null}

          {Platform.OS === "android" && exactAlarm !== null ? (
            <View className="gap-2 border-t border-border pt-3">
              <View className="flex-row items-center justify-between gap-3">
                <AppText variant="label">Exact reminder timing</AppText>
                <AppText
                  variant="caption"
                  tone={exactAlarm === "granted" ? "primary" : "muted"}
                  className="font-lexend-medium"
                >
                  {exactAlarm === "granted"
                    ? "Allowed"
                    : exactAlarm === "denied"
                      ? "Not allowed"
                      : "Unavailable"}
                </AppText>
              </View>
              <AppText variant="caption" tone="muted">
                Android can delay reminders unless Alarms &amp; reminders access
                is allowed. Without it, reminders still work using best-effort
                timing.
              </AppText>
              {exactAlarm !== "granted" && exactAlarm !== "unavailable" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  loading={requestingExactAlarm}
                  onPress={() => {
                    void handleRequestExactAlarm();
                  }}
                >
                  Open alarm &amp; reminder settings
                </Button>
              ) : null}
            </View>
          ) : null}

          <AppText variant="caption" tone="muted">
            Snooze schedules another reminder after {snoozeMinutes} minutes.
            Doze mode, battery optimization, device-specific battery savers, and
            force-stopping the app can delay or block reminders.
          </AppText>
        </Card>
      </View>

      <View className="gap-3">
        <SectionLabel>Appwrite</SectionLabel>
        <Card padding="md" className="gap-3">
          <View className="gap-1">
            <AppText variant="label">Connection</AppText>
            <AppText variant="caption" tone="muted">
              {APPWRITE_CONFIG.projectName} · {APPWRITE_CONFIG.endpoint}
            </AppText>
          </View>

          <AppText tone="muted">
            Checks that this device can reach the Appwrite server used for AI
            task extraction.
          </AppText>

          <Button
            variant="secondary"
            fullWidth
            loading={testingConnection}
            disabled={testingConnection}
            onPress={() => {
              void handleTestConnection();
            }}
          >
            Test connection
          </Button>

          {connectionResult ? (
            <AppText
              variant="caption"
              tone={connectionResult.ok ? "primary" : "danger"}
            >
              {connectionResult.message}
            </AppText>
          ) : null}
        </Card>
      </View>

      <AppText variant="caption" tone="muted" className="text-center">
        Solar icons by 480 Design (CC BY 4.0)
      </AppText>
    </Screen>
  );
}
