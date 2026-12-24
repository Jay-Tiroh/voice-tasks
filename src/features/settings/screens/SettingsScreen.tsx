import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, Pressable, Switch, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { useHabitsStore } from "@/features/habits";
import {
  syncDailyRemindersAsync,
  useReminderSettingsStore,
} from "@/features/reminders";
import { formatTimeValue, TimeWheelSheet } from "@/features/tasks";
import {
  getNotificationSettingsStatusAsync,
  openNotificationSettingsAsync,
  requestExactAlarmPermissionAsync,
  requestNotificationPermissionAsync,
  type NotificationSettingsStatus,
  type ReminderTime,
} from "@/lib/notifications";
import {
  AppText,
  Button,
  Card,
  Screen,
  SectionLabel,
  ThemeSwitcher,
} from "@/shared/components/ui";
import { showErrorToast, showSuccessToast } from "@/shared/utils/toast";

import { ClearDataDialog } from "../components/ClearDataDialog";
import { clearAllDataAsync } from "../utils/clear-all-data";

const MAX_HABITS = 3;

type TimeEditorTarget = { kind: "floor"; index: number } | { kind: "tasks" };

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

type SettingSwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
};

function SettingSwitch({ value, onValueChange }: SettingSwitchProps) {
  const [primary, border, foreground, primaryForeground] = useCSSVariable([
    "--color-primary",
    "--color-border",
    "--color-foreground",
    "--color-primary-foreground",
  ]) as [string, string, string, string];

  return (
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: border, true: primary }}
      thumbColor={value ? primaryForeground : foreground}
    />
  );
}

type ToggleRowProps = {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
};

function ToggleRow({
  label,
  description,
  value,
  onValueChange,
}: ToggleRowProps) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <View className="flex-1 gap-0.5">
        <AppText variant="label">{label}</AppText>
        {description ? (
          <AppText variant="caption" tone="muted">
            {description}
          </AppText>
        ) : null}
      </View>
      <SettingSwitch value={value} onValueChange={onValueChange} />
    </View>
  );
}

type TimeRowProps = {
  label: string;
  time: ReminderTime;
  onPress: () => void;
};

function TimeRow({ label, time, onPress }: TimeRowProps) {
  const formatted = formatTimeValue(time.hour, time.minute);

  return (
    <Pressable
      onPress={onPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${formatted}. Tap to change.`}
      className="min-h-11 flex-row items-center justify-between gap-3 rounded-2xl bg-surface-muted px-3.5 py-2.5"
    >
      <AppText variant="label">{label}</AppText>
      <AppText variant="label" tone="muted" className="font-lexend-semibold">
        {formatted}
      </AppText>
    </Pressable>
  );
}

export function SettingsScreen() {
  const [status, setStatus] = useState<NotificationSettingsStatus | null>(null);
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [requestingExactAlarm, setRequestingExactAlarm] = useState(false);
  const [clearDialogVisible, setClearDialogVisible] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [timeEditor, setTimeEditor] = useState<TimeEditorTarget | null>(null);

  const habits = useHabitsStore((state) => state.habits);
  const settings = useReminderSettingsStore((state) => state.settings);
  const setFloorEnabled = useReminderSettingsStore(
    (state) => state.setFloorEnabled,
  );
  const setTasksEnabled = useReminderSettingsStore(
    (state) => state.setTasksEnabled,
  );
  const setFloorTime = useReminderSettingsStore((state) => state.setFloorTime);
  const setTasksTime = useReminderSettingsStore((state) => state.setTasksTime);

  const refreshStatus = useCallback(async () => {
    setStatus(await getNotificationSettingsStatusAsync());
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshStatus();
    }, [refreshStatus]),
  );

  const requestPermissionIfNeeded = useCallback(async () => {
    if (requestingPermission) {
      return;
    }

    setRequestingPermission(true);

    try {
      const granted = await requestNotificationPermissionAsync();

      if (granted) {
        await syncDailyRemindersAsync();
      }
    } finally {
      setRequestingPermission(false);
      await refreshStatus();
    }
  }, [refreshStatus, requestingPermission]);

  const handleOpenNotificationSettings = useCallback(async () => {
    await openNotificationSettingsAsync();
    await refreshStatus();
    void syncDailyRemindersAsync();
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

  const handleFloorToggle = useCallback(
    (enabled: boolean) => {
      setFloorEnabled(enabled);

      if (enabled && status?.permission !== "granted") {
        void requestPermissionIfNeeded();
      }
    },
    [requestPermissionIfNeeded, setFloorEnabled, status?.permission],
  );

  const handleTasksToggle = useCallback(
    (enabled: boolean) => {
      setTasksEnabled(enabled);

      if (enabled && status?.permission !== "granted") {
        void requestPermissionIfNeeded();
      }
    },
    [requestPermissionIfNeeded, setTasksEnabled, status?.permission],
  );

  const handleTimeChange = useCallback(
    (hour: number, minute: number) => {
      if (!timeEditor) {
        return;
      }

      if (timeEditor.kind === "floor") {
        setFloorTime(timeEditor.index, { hour, minute });
        return;
      }

      setTasksTime({ hour, minute });
    },
    [setFloorTime, setTasksTime, timeEditor],
  );

  const handleConfirmClear = useCallback(async () => {
    setClearing(true);

    try {
      await clearAllDataAsync();
      setClearDialogVisible(false);
      showSuccessToast({ message: "All data cleared." });
    } catch (error) {
      console.warn("[settings] Failed to clear all data.", error);
      showErrorToast({ message: "Could not clear all data. Try again." });
    } finally {
      setClearing(false);
    }
  }, []);

  const notificationsGranted = status?.permission === "granted";
  const exactAlarm = status?.exactAlarm ?? null;
  const version = Constants.expoConfig?.version ?? "1.0.0";
  const activeTime =
    timeEditor?.kind === "floor"
      ? settings.floorTimes[timeEditor.index]
      : timeEditor?.kind === "tasks"
        ? settings.tasksTime
        : null;

  return (
    <>
      <Screen
        scroll
        edges={["top", "left", "right"]}
        contentContainerClassName="gap-6 px-5 pb-32 pt-6"
      >
        <View className="gap-1">
          <AppText variant="title">Settings</AppText>
          <AppText tone="muted">Reminders, appearance, and your data.</AppText>
        </View>

        <View className="gap-3">
          <SectionLabel>Notifications</SectionLabel>
          <Card padding="md" className="gap-3">
            <View className="flex-row items-center justify-between gap-3">
              <AppText variant="label">Notification access</AppText>
              <AppText
                variant="caption"
                tone={notificationsGranted ? "primary" : "muted"}
                className="font-lexend-medium"
              >
                {getPermissionLabel(status)}
              </AppText>
            </View>

            {!notificationsGranted ? (
              <>
                <AppText variant="caption" tone="muted">
                  {status?.permission === "denied"
                    ? "Notifications are turned off for Voice Tasks. You can enable them in system settings."
                    : status?.permission === "undetermined"
                      ? "Allow notifications so Voice Tasks can remind you about your floor and open tasks."
                      : "Notifications are not available on this device."}
                </AppText>
                {status?.permission === "undetermined" && status.canAskAgain ? (
                  <Button
                    variant="secondary"
                    fullWidth
                    loading={requestingPermission}
                    onPress={() => {
                      void requestPermissionIfNeeded();
                    }}
                  >
                    Allow notifications
                  </Button>
                ) : null}
                {status?.permission === "denied" ? (
                  <Button
                    variant="secondary"
                    fullWidth
                    onPress={() => {
                      void handleOpenNotificationSettings();
                    }}
                  >
                    Open notification settings
                  </Button>
                ) : null}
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
                  Android can delay reminders unless Alarms &amp; reminders
                  access is allowed. Without it, reminders still work using
                  best-effort timing.
                </AppText>
                {exactAlarm === "denied" ? (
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
          </Card>
        </View>

        <View className="gap-3">
          <SectionLabel>Reminders</SectionLabel>
          <Card padding="md" className="gap-3">
            <ToggleRow
              label="Floor reminders"
              description="Three check-ins a day for your floor."
              value={settings.floorEnabled}
              onValueChange={handleFloorToggle}
            />
            {settings.floorEnabled ? (
              <View className="gap-2">
                {settings.floorTimes.map((time, index) => (
                  <TimeRow
                    key={index}
                    label={`Floor reminder ${index + 1}`}
                    time={time}
                    onPress={() => setTimeEditor({ kind: "floor", index })}
                  />
                ))}
              </View>
            ) : null}

            <View className="h-px bg-border" />

            <ToggleRow
              label="End-of-day task reminder"
              description="One reminder a day if tasks are still open."
              value={settings.tasksEnabled}
              onValueChange={handleTasksToggle}
            />
            {settings.tasksEnabled ? (
              <TimeRow
                label="Task reminder time"
                time={settings.tasksTime}
                onPress={() => setTimeEditor({ kind: "tasks" })}
              />
            ) : null}
          </Card>
        </View>

        <View className="gap-3">
          <SectionLabel>Floor</SectionLabel>
          <Card padding="md" className="gap-3">
            <View className="flex-row items-center justify-between gap-3">
              <AppText variant="label">Your floor</AppText>
              <AppText
                variant="caption"
                tone="muted"
                className="font-lexend-medium"
              >
                {habits.length} of {MAX_HABITS} habits
              </AppText>
            </View>

            {habits.length === 0 ? (
              <AppText variant="caption" tone="muted">
                Pick up to 3 things you&apos;ll do even on a bad day.
              </AppText>
            ) : (
              <View className="gap-1">
                {habits.map((habit) => (
                  <AppText key={habit.id} variant="body" numberOfLines={1}>
                    • {habit.title}
                  </AppText>
                ))}
              </View>
            )}

            <Button
              variant="secondary"
              fullWidth
              onPress={() => router.push("/habits")}
            >
              {habits.length === 0 ? "Set up floor" : "Manage floor"}
            </Button>
          </Card>
        </View>

        <View className="gap-3">
          <SectionLabel>Appearance</SectionLabel>
          <Card
            padding="md"
            className="flex-row items-center justify-between gap-3"
          >
            <AppText variant="label">Theme</AppText>
            <ThemeSwitcher />
          </Card>
        </View>

        <View className="gap-3">
          <SectionLabel>AI</SectionLabel>
          <Card padding="md">
            <AppText tone="muted">
              Organizing a note sends its text to Google Gemini for AI
              processing. Audio recordings stay on this device.
            </AppText>
          </Card>
        </View>

        <View className="gap-3">
          <SectionLabel>Data</SectionLabel>
          <Card padding="md" className="gap-3">
            <AppText variant="label">Clear all data</AppText>
            <AppText variant="caption" tone="muted">
              Removes all tasks, notes, floor habits, and reminder settings from
              this device. This cannot be undone.
            </AppText>
            <Button
              variant="danger"
              fullWidth
              onPress={() => setClearDialogVisible(true)}
            >
              Clear all data
            </Button>
          </Card>

          <Card
            padding="md"
            className="flex-row items-center justify-between gap-3"
          >
            <AppText variant="label">Version</AppText>
            <AppText
              variant="caption"
              tone="muted"
              className="font-lexend-medium"
            >
              {version}
            </AppText>
          </Card>
        </View>

        <AppText variant="caption" tone="muted" className="text-center">
          Solar icons by 480 Design (CC BY 4.0)
        </AppText>
      </Screen>

      <TimeWheelSheet
        visible={timeEditor !== null && activeTime !== null}
        hour={activeTime?.hour ?? 0}
        minute={activeTime?.minute ?? 0}
        onChange={handleTimeChange}
        onClose={() => setTimeEditor(null)}
      />

      <ClearDataDialog
        visible={clearDialogVisible}
        loading={clearing}
        onCancel={() => setClearDialogVisible(false)}
        onConfirm={() => {
          void handleConfirmClear();
        }}
      />
    </>
  );
}
