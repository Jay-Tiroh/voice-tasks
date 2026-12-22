import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import {
  formatTaskDate,
  formatTaskTime,
  type TaskDraft,
} from "@/features/tasks";
import { AppText } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

const taskPreviewStyles = tv({
  slots: {
    root: "w-full gap-4 rounded-3xl bg-surface p-5 shadow-sm",
    header: "flex-row items-center gap-3",
    badge:
      "h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-soft",
    heading: "flex-1 gap-0.5",
    meta: "flex-row flex-wrap items-center gap-x-4 gap-y-1.5",
    metaItem: "flex-row items-center gap-1.5",
  },
});

export type TaskPreviewCardProps = {
  task: TaskDraft;
  className?: string;
};

export function TaskPreviewCard({ task, className }: TaskPreviewCardProps) {
  const styles = taskPreviewStyles();
  const reducedMotion = useReducedMotion();
  const [primary, muted] = useCSSVariable([
    "--color-primary",
    "--color-foreground-muted",
  ]) as [string, string];
  const dateLabel = task.dueAt ? formatTaskDate(task.dueAt) : "Unscheduled";
  const timeLabel =
    task.dueAt && task.hasTime ? formatTaskTime(task.dueAt) : null;

  return (
    <EaseView
      className={styles.root({ className })}
      initialAnimate={{ opacity: 0, translateY: 12, scale: 0.98 }}
      animate={{ opacity: 1, translateY: 0, scale: 1 }}
      transition={
        reducedMotion
          ? { type: "none" }
          : { type: "spring", damping: 18, stiffness: 220, mass: 0.9 }
      }
      accessible
      accessibilityLabel={
        timeLabel
          ? `Task: ${task.title}, ${dateLabel} at ${timeLabel}`
          : `Task: ${task.title}, ${dateLabel}`
      }
    >
      <View className={styles.header()}>
        <View
          className={styles.badge()}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Ionicons name="checkmark" size={20} color={primary} />
        </View>

        <View className={styles.heading()}>
          <AppText variant="caption" tone="muted">
            Task
          </AppText>
          <AppText variant="heading" numberOfLines={2}>
            {task.title}
          </AppText>
        </View>
      </View>

      <View className={styles.meta()}>
        <View className={styles.metaItem()}>
          <Ionicons name="calendar-outline" size={16} color={muted} />
          <AppText variant="label" tone="muted">
            {dateLabel}
          </AppText>
        </View>
        {timeLabel ? (
          <View className={styles.metaItem()}>
            <Ionicons name="time-outline" size={16} color={muted} />
            <AppText variant="label" tone="muted">
              {timeLabel}
            </AppText>
          </View>
        ) : null}
      </View>
    </EaseView>
  );
}
