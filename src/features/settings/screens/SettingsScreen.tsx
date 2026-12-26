import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProfile } from "@/core/profile";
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
} from "@/lib/notifications";
import { AppText, Screen, ThemeSwitcher } from "@/shared/components/ui";
import { showErrorToast, showSuccessToast } from "@/shared/utils/toast";

import { ClearDataDialog } from "../components/ClearDataDialog";
import { ColorThemePicker } from "../components/ColorThemePicker";
import { NameEditorDialog } from "../components/NameEditorDialog";
import { SettingsGroup } from "../components/SettingsGroup";
import { SettingsRow } from "../components/SettingsRow";
import { SettingsToggleRow } from "../components/SettingsToggleRow";
import { clearAllDataAsync } from "../utils/clear-all-data";

const MAX_HABITS = 3;
const TAB_BAR_CLEARANCE = 96;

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

function getNotificationDescription(
  status: NotificationSettingsStatus | null,
): string {
  switch (status?.permission) {
    case "denied":
      return "Notifications are off. Tap to open system settings.";
    case "undetermined":
      return "Allow notifications so reminders can reach you.";
    default:
      return "Notifications are not available on this device.";
  }
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const [status, setStatus] = useState<NotificationSettingsStatus | null>(null);
  const [requestingPermission, setRequestingPermission] = useState(false);
  const [requestingExactAlarm, setRequestingExactAlarm] = useState(false);
  const [clearDialogVisible, setClearDialogVisible] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [nameDialogVisible, setNameDialogVisible] = useState(false);
  const [timeEditor, setTimeEditor] = useState<TimeEditorTarget | null>(null);

  const { name, setName } = useProfile();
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

  const handleNotificationAccessPress = useCallback(() => {
    if (!status) {
      return;
    }

    if (status.permission === "undetermined" && status.canAskAgain) {
      void requestPermissionIfNeeded();
      return;
    }

    void handleOpenNotificationSettings();
  }, [handleOpenNotificationSettings, requestPermissionIfNeeded, status]);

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

  const handleSaveName = useCallback(
    (nextName: string) => {
      setName(nextName);
      setNameDialogVisible(false);
    },
    [setName],
  );

  const handleConfirmClear = useCallback(async () => {
    setClearing(true);

    try {
      await clearAllDataAsync();
      setClearDialogVisible(false);
      showSuccessToast({ message: "All data cleared." });
      router.replace("/onboarding");
    } catch (error) {
      console.warn("[settings] Failed to clear all data.", error);
      showErrorToast({ message: "Could not clear all data. Try again." });
    } finally {
      setClearing(false);
    }
  }, []);

  const notificationsGranted = status?.permission === "granted";
  const exactAlarm = status?.exactAlarm ?? null;
  const showNotificationAccess = status !== null && !notificationsGranted;
  const showExactAlarm = Platform.OS === "android" && exactAlarm === "denied";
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
        contentContainerClassName="gap-6 px-5 pt-6"
        contentContainerStyle={{
          paddingBottom: insets.bottom + TAB_BAR_CLEARANCE,
        }}
      >
        <View className="gap-1">
          <AppText variant="title">Settings</AppText>
          <AppText tone="muted">Reminders, appearance, and your data.</AppText>
        </View>

        <SettingsGroup heading="Profile">
          <SettingsRow
            label="Name"
            description={name ? undefined : "Used for your greeting"}
            value={name ?? "Not set"}
            valueTone={name ? "default" : "primary"}
            onPress={() => setNameDialogVisible(true)}
            showChevron
          />
        </SettingsGroup>

        <SettingsGroup heading="Appearance">
          <SettingsRow
            label="Theme"
            description="Light, dark, or system"
            right={<ThemeSwitcher />}
          />
          <ColorThemePicker />
        </SettingsGroup>

        <SettingsGroup heading="Reminders">
          <SettingsToggleRow
            label="Floor reminders"
            description="Three check-ins a day for your floor."
            value={settings.floorEnabled}
            onValueChange={handleFloorToggle}
          />
          {settings.floorEnabled
            ? settings.floorTimes.map((time, index) => (
                <SettingsRow
                  key={`floor-reminder-${index}`}
                  label={`Floor reminder ${index + 1}`}
                  value={formatTimeValue(time.hour, time.minute)}
                  onPress={() => setTimeEditor({ kind: "floor", index })}
                  showChevron
                />
              ))
            : null}

          <SettingsToggleRow
            label="End-of-day task reminder"
            description="One reminder a day if tasks are still open."
            value={settings.tasksEnabled}
            onValueChange={handleTasksToggle}
          />
          {settings.tasksEnabled ? (
            <SettingsRow
              label="Task reminder time"
              value={formatTimeValue(
                settings.tasksTime.hour,
                settings.tasksTime.minute,
              )}
              onPress={() => setTimeEditor({ kind: "tasks" })}
              showChevron
            />
          ) : null}

          {showNotificationAccess ? (
            <SettingsRow
              label="Notification access"
              description={getNotificationDescription(status)}
              value={getPermissionLabel(status)}
              valueTone={status?.permission === "denied" ? "danger" : "muted"}
              onPress={handleNotificationAccessPress}
              disabled={requestingPermission}
              showChevron
            />
          ) : null}

          {showExactAlarm ? (
            <SettingsRow
              label="Exact reminder timing"
              description="Allow Alarms & reminders so notifications fire on time."
              value="Not allowed"
              valueTone="danger"
              onPress={() => {
                void handleRequestExactAlarm();
              }}
              disabled={requestingExactAlarm}
              showChevron
            />
          ) : null}
        </SettingsGroup>

        <SettingsGroup heading="Floor">
          <SettingsRow
            label="Manage floor"
            value={`${habits.length} of ${MAX_HABITS}`}
            onPress={() => router.push("/habits")}
            showChevron
          />
        </SettingsGroup>

        <SettingsGroup
          heading="Privacy & data"
          footer={
            <AppText variant="caption" tone="muted">
              Organizing a note sends its text to Google Gemini for AI
              processing. Audio recordings stay on this device.
            </AppText>
          }
        >
          <SettingsRow
            label="Clear all data"
            destructive
            onPress={() => setClearDialogVisible(true)}
          />
        </SettingsGroup>

        <View className="items-center gap-1 pb-2">
          <AppText variant="caption" tone="muted">
            Version {version}
          </AppText>
        </View>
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

      {nameDialogVisible ? (
        <NameEditorDialog
          key={name ?? "new-name"}
          visible
          initialName={name}
          onCancel={() => setNameDialogVisible(false)}
          onSave={handleSaveName}
        />
      ) : null}
    </>
  );
}
