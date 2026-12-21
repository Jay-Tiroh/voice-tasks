import { CaretRight } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import type { Task } from "../types/task.types";
import { TaskListItem } from "./TaskListItem";

const ANIMATION_DURATION = 180;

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
  onOpenTask: (id: string) => void;
};

export function InboxSection({
  tasks,
  onToggleTask,
  onOpenTask,
}: InboxSectionProps) {
  const [expanded, setExpanded] = useState(false);
  const [contentMounted, setContentMounted] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reducedMotion = useReducedMotion();
  const styles = inboxStyles();
  const [mutedColor] = useCSSVariable(["--color-foreground-muted"]) as [string];

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const handleToggle = () => {
    clearCloseTimer();

    if (expanded) {
      setExpanded(false);

      if (reducedMotion) {
        setContentMounted(false);
      } else {
        closeTimerRef.current = setTimeout(() => {
          closeTimerRef.current = null;
          setContentMounted(false);
        }, ANIMATION_DURATION);
      }
    } else {
      setContentMounted(true);
      setExpanded(true);
    }
  };

  const transition = reducedMotion
    ? ({ type: "none" } as const)
    : ({
        type: "timing",
        duration: ANIMATION_DURATION,
        easing: "easeOut",
      } as const);

  if (tasks.length === 0) {
    return null;
  }

  return (
    <View className={styles.root()}>
      <Pressable
        onPress={handleToggle}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Unscheduled, ${tasks.length} undated ${
          tasks.length === 1 ? "task" : "tasks"
        }`}
        accessibilityState={{ expanded }}
        className={styles.trigger()}
      >
        <Text className={styles.label()}>Unscheduled</Text>
        <Text className={styles.count()}>{tasks.length}</Text>
        <EaseView
          className={styles.chevron()}
          animate={{ rotate: expanded ? 90 : 0 }}
          transition={transition}
        >
          <CaretRight size={16} color={mutedColor} weight="bold" />
        </EaseView>
      </Pressable>

      {contentMounted ? (
        <EaseView
          className={styles.tasks()}
          initialAnimate={{ opacity: 0, translateY: -6 }}
          animate={{
            opacity: expanded ? 1 : 0,
            translateY: expanded ? 0 : -6,
          }}
          transition={transition}
          pointerEvents={expanded ? "auto" : "none"}
          accessibilityElementsHidden={!expanded}
          importantForAccessibility={expanded ? "auto" : "no-hide-descendants"}
        >
          {tasks.map((task) => (
            <TaskListItem
              key={task.id}
              task={task}
              onToggle={() => onToggleTask(task.id)}
              onOpen={() => onOpenTask(task.id)}
            />
          ))}
        </EaseView>
      ) : null}
    </View>
  );
}
