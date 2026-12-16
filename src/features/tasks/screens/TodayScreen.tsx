import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import {
  AppText,
  Card,
  EmptyState,
  HeaderBackdrop,
  Screen,
  SectionLabel,
} from "@/shared/components/ui";

import { TaskListItem } from "../components/TaskListItem";
import { useTasksStore } from "../store/tasks.store";
import { formatTaskDate } from "../utils/task-date";

export function TodayScreen() {
  const tasks = useTasksStore((state) => state.tasks);
  const toggleTask = useTasksStore((state) => state.toggleTask);
  const [mutedColor] = useCSSVariable(["--color-foreground-muted"]) as [
    string,
  ];

  const sortedTasks = useMemo(
    () =>
      [...tasks].sort(
        (a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime(),
      ),
    [tasks],
  );
  const todayTasks = sortedTasks.filter(
    (task) => formatTaskDate(task.dueAt) === "Today",
  );
  const upcomingTasks = sortedTasks.filter(
    (task) => formatTaskDate(task.dueAt) !== "Today",
  );
  const remaining = tasks.filter((task) => !task.done).length;

  return (
    <Screen
      scroll
      edges={["bottom", "left", "right"]}
      contentContainerClassName="gap-4 p-4"
    >
      <HeaderBackdrop className="-mx-4 -mt-4 rounded-b-3xl px-4 pb-5 pt-4">
        <View className="gap-1">
          <AppText variant="display">Today</AppText>
          <AppText tone="muted">
            {remaining === 0
              ? tasks.length === 0
                ? "Your tasks will show up here"
                : "All caught up"
              : `${remaining} ${remaining === 1 ? "task" : "tasks"} left`}
          </AppText>
        </View>
      </HeaderBackdrop>

      {tasks.length === 0 ? (
        <Card padding="none">
          <EmptyState
            icon={
              <Ionicons name="mic-outline" size={24} color={mutedColor} />
            }
            title="No tasks yet"
            description="Tap the mic and say what you need to do."
          />
        </Card>
      ) : (
        <View className="gap-4">
          {todayTasks.length > 0 ? (
            <View className="gap-3">
              <SectionLabel>Today</SectionLabel>
              {todayTasks.map((task) => (
                <TaskListItem
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                />
              ))}
            </View>
          ) : null}

          {upcomingTasks.length > 0 ? (
            <View className="gap-3">
              <SectionLabel>Upcoming</SectionLabel>
              {upcomingTasks.map((task) => (
                <TaskListItem
                  key={task.id}
                  task={task}
                  onToggle={() => toggleTask(task.id)}
                />
              ))}
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}
