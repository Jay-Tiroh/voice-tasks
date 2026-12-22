import { router } from "expo-router";
import { MagnifyingGlass } from "phosphor-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { FloorCard } from "@/features/habits";
import { RecordTaskModal, type VoiceDraft } from "@/features/voice";
import {
  AppText,
  HeaderBackdrop,
  IconButton,
  Screen,
  SectionLabel,
  ThemeSwitcher,
} from "@/shared/components/ui";

import { AddTaskSheet } from "../components/AddTaskSheet";
import { CaptureFab } from "../components/CaptureFab";
import { InboxSection } from "../components/InboxSection";
import { TaskListItem } from "../components/TaskListItem";
import { VoiceTaskScheduleEditor } from "../components/VoiceTaskScheduleEditor";
import { WeekStrip } from "../components/WeekStrip";
import { useTasksStore } from "../store/tasks.store";
import type { TaskDraft } from "../types/task.types";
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
  const tasks = useTasksStore((state) => state.tasks);
  const addTask = useTasksStore((state) => state.addTask);
  const toggleTask = useTasksStore((state) => state.toggleTask);
  const [now, setNow] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(() =>
    startOfDay(new Date()),
  );
  const todayRef = useRef(startOfDay(now));

  const refreshNow = useCallback(() => {
    const nextNow = new Date();
    const nextToday = startOfDay(nextNow);
    const previousToday = todayRef.current;

    if (!isSameDay(previousToday, nextToday)) {
      setSelectedDate((selected) =>
        isSameDay(selected, previousToday) ? nextToday : selected,
      );
      todayRef.current = nextToday;
    }

    setNow(nextNow);
  }, []);

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout> | null = null;

    const clearMidnightTimer = () => {
      if (midnightTimer !== null) {
        clearTimeout(midnightTimer);
        midnightTimer = null;
      }
    };

    const scheduleMidnightRefresh = () => {
      clearMidnightTimer();

      const current = new Date();
      const nextMidnight = new Date(
        current.getFullYear(),
        current.getMonth(),
        current.getDate() + 1,
        0,
        0,
        0,
        0,
      );

      midnightTimer = setTimeout(
        () => {
          refreshNow();
          scheduleMidnightRefresh();
        },
        Math.max(0, nextMidnight.getTime() - current.getTime()),
      );
    };

    scheduleMidnightRefresh();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshNow();
        scheduleMidnightRefresh();
      }
    });

    return () => {
      clearMidnightTimer();
      subscription.remove();
    };
  }, [refreshNow]);
  const [addSheetVisible, setAddSheetVisible] = useState(false);
  const [recordModalVisible, setRecordModalVisible] = useState(false);
  const [foreground] = useCSSVariable(["--color-foreground"]) as [string];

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
    ? "Nothing for today. Tap + to add one."
    : `Nothing for ${selectedDayLabel}. Hold the mic and say it.`;
  const handleSearchPress = () => undefined;

  const handleAddTask = (draft: TaskDraft) => {
    addTask(draft);
  };

  const handleSaveVoiceTasks = (drafts: VoiceDraft[]) => {
    drafts.forEach((draft) => addTask(draft));
  };

  const handleOpenTask = (taskId: string) => {
    router.push({ pathname: "/task/[id]", params: { id: taskId } });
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
              <View className="flex-row items-center gap-1">
                <IconButton
                  variant="ghost"
                  size="touch"
                  accessibilityLabel="Search tasks"
                  onPress={handleSearchPress}
                  icon={
                    <MagnifyingGlass
                      size={20}
                      color={foreground}
                      weight="bold"
                    />
                  }
                />
                <ThemeSwitcher variant="compact" />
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
              today={today}
              onSelectDate={setSelectedDate}
            />
          </View>
        </HeaderBackdrop>

        <View style={{ marginHorizontal: 18, marginTop: 18 }}>
          <FloorCard />
        </View>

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
                    onOpen={() => handleOpenTask(task.id)}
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
                    onOpen={() => handleOpenTask(task.id)}
                  />
                ))}
              </View>
            )}
          </View>

          <InboxSection
            tasks={inboxTasks}
            onToggleTask={toggleTask}
            onOpenTask={handleOpenTask}
          />
        </View>
      </Screen>

      <CaptureFab
        onRecord={() => setRecordModalVisible(true)}
        onType={() => setAddSheetVisible(true)}
      />

      <AddTaskSheet
        visible={addSheetVisible}
        onClose={() => setAddSheetVisible(false)}
        onSubmit={handleAddTask}
      />
      <RecordTaskModal
        visible={recordModalVisible}
        onClose={() => setRecordModalVisible(false)}
        onSave={handleSaveVoiceTasks}
        ScheduleEditor={VoiceTaskScheduleEditor}
      />
    </View>
  );
}
