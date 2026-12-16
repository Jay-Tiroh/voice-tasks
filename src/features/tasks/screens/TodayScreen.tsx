import {
  MagnifyingGlass,
  Microphone,
  Moon,
  Plus,
  Sun,
} from "phosphor-react-native";
import { useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable, useUniwind } from "uniwind";

import { useThemePreference } from "@/core/theme";
import {
  AppText,
  Fab,
  HeaderBackdrop,
  IconButton,
  Screen,
  SectionLabel,
} from "@/shared/components/ui";

import { AddTaskSheet } from "../components/AddTaskSheet";
import { InboxSection } from "../components/InboxSection";
import { RecordTaskModal } from "../components/RecordTaskModal";
import { TaskListItem } from "../components/TaskListItem";
import { WeekStrip } from "../components/WeekStrip";
import { useTasksStore } from "../store/tasks.store";
import {
  formatHeaderDate,
  formatSelectedDayLabel,
  isSameDay,
  isTaskOverdue,
  startOfDay,
} from "../utils/task-date";

const USER_NAME = "Jethro";

function getGreeting(date: Date): string {
  const hour = date.getHours();

  if (hour < 12) {
    return "Morning";
  }

  if (hour < 17) {
    return "Afternoon";
  }

  return "Evening";
}

export function TodayScreen() {
  const insets = useSafeAreaInsets();
  const { theme } = useUniwind();
  const { setPreference } = useThemePreference();
  const tasks = useTasksStore((state) => state.tasks);
  const addTask = useTasksStore((state) => state.addTask);
  const toggleTask = useTasksStore((state) => state.toggleTask);
  const [now] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() =>
    startOfDay(new Date()),
  );
  const [addSheetVisible, setAddSheetVisible] = useState(false);
  const [recordModalVisible, setRecordModalVisible] = useState(false);
  const [foreground, primaryForeground] = useCSSVariable([
    "--color-foreground",
    "--color-primary-foreground",
  ]) as [string, string];

  const today = useMemo(() => startOfDay(now), [now]);
  const selectedIsToday = isSameDay(selectedDate, today);

  const datedTasks = useMemo(
    () =>
      tasks
        .filter((task) => task.dueAt !== null)
        .sort(
          (a, b) =>
            new Date(a.dueAt as string).getTime() -
            new Date(b.dueAt as string).getTime(),
        ),
    [tasks],
  );

  const openCount = datedTasks.filter((task) => !task.done).length;
  const overdueCount = datedTasks.filter((task) =>
    isTaskOverdue(task.dueAt, task.done, now),
  ).length;
  const overdueTasks = selectedIsToday
    ? datedTasks.filter((task) => isTaskOverdue(task.dueAt, task.done, now))
    : [];
  const selectedTasks = datedTasks.filter(
    (task) => task.dueAt && isSameDay(new Date(task.dueAt), selectedDate),
  );
  const inboxTasks = tasks.filter((task) => task.dueAt === null);

  const summary = `${formatHeaderDate(now)} · ${openCount} open, ${overdueCount} overdue`;
  const greeting = getGreeting(now);
  const selectedDayLabel = formatSelectedDayLabel(selectedDate, now);
  const emptyMessage = selectedIsToday
    ? "Nothing for today. Hold the mic and say it."
    : `Nothing for ${selectedDayLabel}. Hold the mic and say it.`;
  const isDark = theme === "dark";

  const handleToggleTheme = () => {
    setPreference(isDark ? "light" : "dark");
  };

  const handleSearchPress = () => undefined;

  const handleAddTask = (title: string) => {
    const dueDate = new Date(selectedDate);

    dueDate.setHours(9, 0, 0, 0);
    addTask({ title, dueAt: dueDate.toISOString() });
  };

  return (
    <View className="flex-1 bg-background">
      <Screen
        scroll
        edges={["left", "right", "bottom"]}
        contentContainerClassName="pb-56"
      >
        <HeaderBackdrop variant="corners" className="pb-0">
          <View className="px-5" style={{ paddingTop: insets.top + 12 }}>
            <View className="flex-row items-center justify-between gap-3">
              <AppText
                variant="caption"
                tone="muted"
                className="flex-1 font-lexend-medium"
                numberOfLines={1}
              >
                {summary}
              </AppText>
              <View className="flex-row items-center gap-2">
                <IconButton
                  variant="surface"
                  accessibilityLabel="Search tasks"
                  onPress={handleSearchPress}
                  icon={
                    <MagnifyingGlass
                      size={17}
                      color={foreground}
                      weight="bold"
                    />
                  }
                />
                <IconButton
                  variant="surface"
                  accessibilityLabel={
                    isDark ? "Switch to light theme" : "Switch to dark theme"
                  }
                  onPress={handleToggleTheme}
                  icon={
                    isDark ? (
                      <Sun size={18} color={foreground} weight="bold" />
                    ) : (
                      <Moon size={18} color={foreground} weight="bold" />
                    )
                  }
                />
              </View>
            </View>

            <AppText variant="hero" className="mt-2">
              {greeting},{" "}
              <AppText variant="hero" className="text-primary/60">
                {USER_NAME}
              </AppText>
            </AppText>

            <WeekStrip
              className="mt-5"
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
            />
          </View>
        </HeaderBackdrop>

        <View className="mt-6 gap-5 px-5">
          {overdueTasks.length > 0 ? (
            <View className="gap-3">
              <SectionLabel tone="late">Overdue</SectionLabel>
              <View className="gap-2">
                {overdueTasks.map((task) => (
                  <TaskListItem
                    key={task.id}
                    task={task}
                    overdue
                    onToggle={() => toggleTask(task.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          <View className="gap-3">
            <SectionLabel>{selectedDayLabel}</SectionLabel>
            {selectedTasks.length === 0 ? (
              <AppText tone="muted" className="py-6 text-center">
                {emptyMessage}
              </AppText>
            ) : (
              <View className="gap-2">
                {selectedTasks.map((task) => (
                  <TaskListItem
                    key={task.id}
                    task={task}
                    onToggle={() => toggleTask(task.id)}
                  />
                ))}
              </View>
            )}
          </View>

          <InboxSection tasks={inboxTasks} onToggleTask={toggleTask} />
        </View>
      </Screen>

      <View
        pointerEvents="box-none"
        className="absolute right-5 items-center gap-2.5"
        style={{ bottom: insets.bottom + 90 }}
      >
        <Fab
          size="sm"
          tone="surface"
          accessibilityLabel="Add task"
          onPress={() => setAddSheetVisible(true)}
          icon={<Plus size={20} color={foreground} weight="bold" />}
        />
        <Fab
          size="lg"
          tone="primary"
          accessibilityLabel="Hold to record a voice task"
          onPress={() => setRecordModalVisible(true)}
          onLongPress={() => setRecordModalVisible(true)}
          delayLongPress={250}
          icon={
            <Microphone size={24} color={primaryForeground} weight="fill" />
          }
        />
      </View>

      <AddTaskSheet
        visible={addSheetVisible}
        dueLabel={selectedDayLabel}
        onClose={() => setAddSheetVisible(false)}
        onSubmit={handleAddTask}
      />
      <RecordTaskModal
        visible={recordModalVisible}
        onClose={() => setRecordModalVisible(false)}
      />
    </View>
  );
}
