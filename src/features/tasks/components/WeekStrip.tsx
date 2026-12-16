import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

import {
  formatWeekday,
  getWeekDays,
  isSameDay,
} from "../utils/task-date";

const weekStripStyles = tv({
  slots: {
    root: "flex-row justify-between gap-1.5",
    day: "h-[60px] w-full items-center justify-center gap-1 rounded-[22px]",
    weekday: "font-lexend-medium text-[11px] leading-none",
    date: "font-lexend-semibold text-[17px] leading-none",
  },
  variants: {
    selected: {
      true: {
        day: "bg-primary",
        weekday: "text-primary-foreground/90",
        date: "text-primary-foreground",
      },
      false: {
        day: "bg-surface",
        weekday: "text-foreground-muted",
        date: "text-foreground",
      },
    },
  },
  defaultVariants: {
    selected: false,
  },
});

type DayPillProps = {
  date: Date;
  selected: boolean;
  onPress: () => void;
};

function DayPill({ date, selected, onPress }: DayPillProps) {
  const [pressed, setPressed] = useState(false);
  const styles = weekStripStyles({ selected });
  const accessibilityLabel = date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      className="max-w-11 flex-1"
    >
      <EaseView
        className={styles.day()}
        animate={{ scale: pressed ? 0.95 : 1 }}
        transition={{ type: "timing", duration: 120, easing: "easeOut" }}
      >
        <Text className={styles.weekday()}>{formatWeekday(date)}</Text>
        <Text className={styles.date()}>{date.getDate()}</Text>
      </EaseView>
    </Pressable>
  );
}

export type WeekStripProps = {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  className?: string;
};

export function WeekStrip({
  selectedDate,
  onSelectDate,
  className,
}: WeekStripProps) {
  const styles = weekStripStyles();
  const days = getWeekDays(selectedDate);

  return (
    <View className={styles.root({ className })}>
      {days.map((day) => (
        <DayPill
          key={day.toISOString()}
          date={day}
          selected={isSameDay(day, selectedDate)}
          onPress={() => onSelectDate(day)}
        />
      ))}
    </View>
  );
}
