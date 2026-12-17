import { AppText, TaskRow } from "@/shared/components/ui";

import type { Task } from "../types/task.types";
import { formatTaskDate, formatTaskTime } from "../utils/task-date";

export type TaskListItemProps = {
  task: Task;
  onToggle: (done: boolean) => void;
  onOpen?: () => void;
  overdue?: boolean;
};

export function TaskListItem({
  task,
  onToggle,
  onOpen,
  overdue = false,
}: TaskListItemProps) {
  const dueLabel = task.done
    ? "Done"
    : overdue
      ? formatTaskDate(task.dueAt) || "Overdue"
      : task.hasTime
        ? formatTaskTime(task.dueAt)
        : "";

  return (
    <TaskRow
      title={task.title}
      done={task.done}
      onCheckedChange={onToggle}
      onPress={onOpen}
      rightIcon={
        dueLabel ? (
          <AppText
            variant="caption"
            tone={overdue && !task.done ? "late" : "muted"}
            className="font-lexend-medium"
          >
            {dueLabel}
          </AppText>
        ) : undefined
      }
    />
  );
}
