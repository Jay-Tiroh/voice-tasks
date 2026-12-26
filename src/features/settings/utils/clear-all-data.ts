import { useProfileStore } from "@/core/profile";
import { useThemePreferenceStore } from "@/core/theme";
import { useHabitsStore } from "@/features/habits";
import { useNotesStore } from "@/features/notes";
import { useOnboardingStore } from "@/features/onboarding";
import { useReminderSettingsStore } from "@/features/reminders";
import { useTasksStore } from "@/features/tasks";
import { cancelAllRemindersAsync } from "@/lib/notifications";

export async function clearAllDataAsync(): Promise<void> {
  await cancelAllRemindersAsync();
  useTasksStore.getState().clearTasks();
  useNotesStore.getState().clearNotes();
  useHabitsStore.getState().clearHabits();
  useReminderSettingsStore.getState().resetSettings();
  useThemePreferenceStore.getState().resetColorTheme();
  useProfileStore.getState().clearName();
  useOnboardingStore.getState().resetOnboarding();
}
