import { CaretLeft, CaretRight } from "phosphor-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { isSameDay, startOfDay, startOfMonth } from "../utils/task-date";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CELLS = 42;

const calendarStyles = tv({
  slots: {
    root: "gap-3 rounded-[22px] bg-surface p-3",
    header: "flex-row items-center justify-between",
    monthLabel: "font-lexend-semibold text-sm text-foreground",
    navButton: "h-9 w-9 items-center justify-center rounded-full",
    weekdays: "flex-row",
    weekday:
      "flex-1 text-center font-lexend-medium text-[11px] text-foreground-muted",
    grid: "gap-0.5",
    row: "flex-row",
    cell: "flex-1 items-center py-0.5",
    day: "h-10 w-10 items-center justify-center rounded-full",
    dayLabel: "font-lexend-medium text-sm text-foreground",
  },
  variants: {
    selected: {
      true: {
        day: "bg-primary",
        dayLabel: "text-primary-foreground",
      },
    },
    disabled: {
      true: {
        dayLabel: "text-foreground-muted/35",
      },
    },
    today: {
      true: {
        day: "border border-primary",
      },
    },
  },
  defaultVariants: {
    selected: false,
    disabled: false,
    today: false,
  },
});

type CalendarCellProps = {
  date: Date;
  today: Date;
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  disablePast: boolean;
};

function CalendarCell({
  date,
  today,
  selectedDate,
  onSelectDate,
  disablePast,
}: CalendarCellProps) {
  const disabled = disablePast && date.getTime() < today.getTime();
  const selected = selectedDate !== null && isSameDay(date, selectedDate);
  const isToday = isSameDay(date, today);
  const styles = calendarStyles({
    selected,
    disabled,
    today: isToday && !selected,
  });
  const accessibilityLabel = date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <View className={styles.cell()}>
      <Pressable
        onPress={() => onSelectDate(date)}
        disabled={disabled}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected, disabled }}
        className={styles.day()}
      >
        <Text className={styles.dayLabel()}>{date.getDate()}</Text>
      </Pressable>
    </View>
  );
}

export type MonthCalendarProps = {
  selectedDate: Date | null;
  onSelectDate: (date: Date) => void;
  disablePast?: boolean;
};

export function MonthCalendar({
  selectedDate,
  onSelectDate,
  disablePast = true,
}: MonthCalendarProps) {
  const today = startOfDay(new Date());
  const [month, setMonth] = useState(() => startOfMonth(selectedDate ?? today));
  const styles = calendarStyles();
  const [foreground, mutedColor] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
  ]) as [string, string];

  const firstDay = startOfMonth(month);
  const daysInMonth = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth() + 1,
    0,
  ).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const cells = Array.from({ length: CELLS }, (_, index) => {
    const day = index - mondayOffset + 1;

    if (day < 1 || day > daysInMonth) {
      return null;
    }

    return new Date(firstDay.getFullYear(), firstDay.getMonth(), day);
  });
  const rows = Array.from({ length: CELLS / 7 }, (_, rowIndex) =>
    cells.slice(rowIndex * 7, rowIndex * 7 + 7),
  );
  const currentMonth = startOfMonth(today);
  const canGoPrevious =
    !disablePast || month.getTime() > currentMonth.getTime();
  const monthLabel = month.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const goToMonth = (offset: number) => {
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + offset, 1),
    );
  };

  return (
    <EaseView
      className={styles.root()}
      initialAnimate={{ opacity: 0, translateY: -6 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 180, easing: "easeOut" }}
    >
      <View className={styles.header()}>
        <Pressable
          onPress={() => goToMonth(-1)}
          disabled={!canGoPrevious}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          accessibilityState={{ disabled: !canGoPrevious }}
          className={styles.navButton()}
        >
          <CaretLeft
            size={18}
            color={canGoPrevious ? foreground : mutedColor}
            weight="bold"
          />
        </Pressable>
        <Text className={styles.monthLabel()}>{monthLabel}</Text>
        <Pressable
          onPress={() => goToMonth(1)}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Next month"
          className={styles.navButton()}
        >
          <CaretRight size={18} color={foreground} weight="bold" />
        </Pressable>
      </View>

      <View className={styles.weekdays()}>
        {WEEKDAYS.map((weekday) => (
          <Text key={weekday} className={styles.weekday()}>
            {weekday}
          </Text>
        ))}
      </View>

      <View className={styles.grid()}>
        {rows.map((row, rowIndex) => (
          <View key={rowIndex} className={styles.row()}>
            {row.map((date, cellIndex) =>
              date ? (
                <CalendarCell
                  key={date.toISOString()}
                  date={date}
                  today={today}
                  selectedDate={selectedDate}
                  onSelectDate={onSelectDate}
                  disablePast={disablePast}
                />
              ) : (
                <View key={`empty-${cellIndex}`} className={styles.cell()}>
                  <View className="h-10 w-10" />
                </View>
              ),
            )}
          </View>
        ))}
      </View>
    </EaseView>
  );
}
