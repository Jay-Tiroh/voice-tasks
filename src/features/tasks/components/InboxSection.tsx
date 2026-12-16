import { CaretRight } from "phosphor-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import type { Task } from "../types/task.types";
import { TaskListItem } from "./TaskListItem";

const inboxStyles = tv({
  slots: {
    root: "gap-2",
    trigger: "h-12 flex-row items-center rounded-[18px] bg-surface px-4",
    label: "font-lexend-medium text-[15px] text-foreground",
    count: "ml-2 font-lexend-medium text-[13px] text-foreground-muted",
    chevron: "ml-auto",
    tasks: "gap-2",
  },
});

export type InboxSectionProps = {
  tasks: Task[];
  onToggleTask: (id: string) => void;
};

export function InboxSection({ tasks, onToggleTask }: InboxSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const reducedMotion = useReducedMotion();
  const styles = inboxStyles();
  const [mutedColor] = useCSSVariable(["--color-foreground-muted"]) as [string];

  const chevronTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 180, easing: "easeOut" } as const);

  return (
    <View className={styles.root()}>
      <Pressable
        onPress={() => setExpanded((value) => !value)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Inbox, ${tasks.length} undated ${
          tasks.length === 1 ? "task" : "tasks"
        }`}
        accessibilityState={{ expanded }}
        className={styles.trigger()}
      >
        <Text className={styles.label()}>Inbox</Text>
        <Text className={styles.count()}>{tasks.length}</Text>
        <EaseView
          className={styles.chevron()}
          animate={{ rotate: expanded ? 90 : 0 }}
          transition={chevronTransition}
        >
          <CaretRight size={16} color={mutedColor} weight="bold" />
        </EaseView>
      </Pressable>

      {expanded && tasks.length > 0 ? (
        <EaseView
          className={styles.tasks()}
          initialAnimate={{ opacity: 0, translateY: -6 }}
          animate={{ opacity: 1, translateY: 0 }}
          transition={
            reducedMotion
              ? { type: "none" }
              : { type: "timing", duration: 180, easing: "easeOut" }
          }
        >
          {tasks.map((task) => (
            <TaskListItem
              key={task.id}
              task={task}
              onToggle={() => onToggleTask(task.id)}
            />
          ))}
        </EaseView>
      ) : null}
    </View>
  );
}
