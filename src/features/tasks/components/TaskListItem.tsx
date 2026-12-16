import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText, TaskRow } from "@/shared/components/ui";

import type { Task } from "../types/task.types";
import { formatTaskDate, formatTaskTime } from "../utils/task-date";

export type TaskListItemProps = {
  task: Task;
  onToggle: (done: boolean) => void;
};

export function TaskListItem({ task, onToggle }: TaskListItemProps) {
  const [mutedColor] = useCSSVariable(["--color-foreground-muted"]) as [
    string,
  ];

  return (
    <TaskRow
      title={task.title}
      done={task.done}
      onCheckedChange={onToggle}
      rightIcon={
        <View className="items-end gap-0.5">
          <AppText variant="caption" tone="muted">
            {formatTaskDate(task.dueAt)}
          </AppText>
          <View className="flex-row items-center gap-1">
            <Ionicons name="time-outline" size={12} color={mutedColor} />
            <AppText variant="caption" tone="muted">
              {formatTaskTime(task.dueAt)}
            </AppText>
          </View>
        </View>
      }
    />
  );
}
