import { useState } from "react";
import { Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

import { AppText } from "@/shared/components/ui";

import type { TaskPriority } from "../types/task.types";

const PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

const priorityStyles = tv({
  slots: {
    root: "flex-row gap-2",
    option:
      "h-11 w-full flex-row items-center justify-center gap-2 rounded-full border bg-surface",
    dot: "h-2.5 w-2.5 rounded-full",
    label: "font-lexend-medium text-[13px]",
  },
  variants: {
    priority: {
      low: { dot: "bg-priority-low" },
      medium: { dot: "bg-priority-medium" },
      high: { dot: "bg-priority-high" },
    },
    selected: {
      true: {
        option: "border-primary bg-primary-soft",
        label: "text-foreground",
      },
      false: {
        option: "border-transparent",
        label: "text-foreground-muted",
      },
    },
  },
  defaultVariants: {
    priority: "medium",
    selected: false,
  },
});

type PriorityOptionProps = {
  value: TaskPriority;
  label: string;
  selected: boolean;
  onPress: () => void;
};

function PriorityOption({
  value,
  label,
  selected,
  onPress,
}: PriorityOptionProps) {
  const [pressed, setPressed] = useState(false);
  const styles = priorityStyles({ priority: value, selected });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessible
      accessibilityRole="radio"
      accessibilityLabel={`${label} priority`}
      accessibilityState={{ selected, checked: selected }}
      className="flex-1"
    >
      <EaseView
        className={styles.option()}
        animate={{ scale: pressed ? 0.97 : 1 }}
        transition={{ type: "timing", duration: 120, easing: "easeOut" }}
      >
        <View
          className={styles.dot()}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
        <AppText variant="label" className={styles.label()}>
          {label}
        </AppText>
      </EaseView>
    </Pressable>
  );
}

export type TaskPrioritySelectorProps = {
  value: TaskPriority;
  onChange: (priority: TaskPriority) => void;
};

export function TaskPrioritySelector({
  value,
  onChange,
}: TaskPrioritySelectorProps) {
  const styles = priorityStyles();

  return (
    <View className={styles.root()}>
      {PRIORITIES.map((priority) => (
        <PriorityOption
          key={priority.value}
          value={priority.value}
          label={priority.label}
          selected={value === priority.value}
          onPress={() => onChange(priority.value)}
        />
      ))}
    </View>
  );
}
