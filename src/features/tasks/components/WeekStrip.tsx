import { useEffect, useMemo, useState } from "react";
import {
  PanResponder,
  Pressable,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

import { Button } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import {
  addWeeks,
  formatMonthYear,
  formatWeekday,
  getWeekDays,
  getWeekStart,
  isSameDay,
  startOfDay,
} from "../utils/task-date";

const weekStripStyles = tv({
  slots: {
    root: "gap-2",
    header: "h-8 flex-row items-center justify-between",
    monthLabel: "font-lexend-semibold text-sm text-foreground",
    days: "flex-row justify-between gap-1.5",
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
    today: {
      true: {
        day: "border border-primary/50",
      },
      false: {},
    },
  },
  defaultVariants: {
    selected: false,
    today: false,
  },
});

type DayPillProps = {
  date: Date;
  selected: boolean;
  today: boolean;
  onPress: () => void;
};

function DayPill({ date, selected, today, onPress }: DayPillProps) {
  const [pressed, setPressed] = useState(false);
  const styles = weekStripStyles({ selected, today });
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

type SwipePhase = "idle" | "dragging" | "settling" | "reset";

export type WeekStripProps = {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  today?: Date;
  className?: string;
};

export function WeekStrip({
  selectedDate,
  onSelectDate,
  today: todayProp,
  className,
}: WeekStripProps) {
  const styles = weekStripStyles();
  const reducedMotion = useReducedMotion();
  const [visibleWeekStart, setVisibleWeekStart] = useState(() =>
    getWeekStart(selectedDate),
  );
  const [dragX, setDragX] = useState(0);
  const [stripWidth, setStripWidth] = useState(0);
  const [phase, setPhase] = useState<SwipePhase>("idle");
  const [pendingWeekOffset, setPendingWeekOffset] = useState(0);
  const today = startOfDay(todayProp ?? new Date());
  const todayWeekStart = getWeekStart(today);
  const prevDays = getWeekDays(addWeeks(visibleWeekStart, -1));
  const days = getWeekDays(visibleWeekStart);
  const nextDays = getWeekDays(addWeeks(visibleWeekStart, 1));
  const isTodaySelected = isSameDay(selectedDate, today);
  const todayInVisibleWeek = days.some((day) => isSameDay(day, today));
  const showTodayButton = !isTodaySelected || !todayInVisibleWeek;

  useEffect(() => {
    if (phase !== "reset") {
      return;
    }

    const frame = requestAnimationFrame(() => {
      setPhase("idle");
    });

    return () => cancelAnimationFrame(frame);
  }, [phase]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 8 &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.2,
        onPanResponderGrant: () => {
          setPhase("dragging");
        },
        onPanResponderMove: (_event, gesture) => {
          setDragX(gesture.dx);
        },
        onPanResponderRelease: (_event, gesture) => {
          const width = stripWidth || 320;
          const threshold = Math.max(48, width * 0.22);
          let weekOffset = 0;

          if (
            gesture.dx <= -threshold ||
            (gesture.vx < -0.45 && gesture.dx < -12)
          ) {
            weekOffset = 1;
          } else if (
            gesture.dx >= threshold ||
            (gesture.vx > 0.45 && gesture.dx > 12)
          ) {
            weekOffset = -1;
          }

          if (reducedMotion) {
            if (weekOffset !== 0) {
              setVisibleWeekStart((current) => addWeeks(current, weekOffset));
            }

            setDragX(0);
            setPendingWeekOffset(0);
            setPhase("idle");
            return;
          }

          if (weekOffset !== 0) {
            setPendingWeekOffset(weekOffset);
            setPhase("settling");
            setDragX(weekOffset > 0 ? -width : width);
            return;
          }

          setPendingWeekOffset(0);
          setPhase("settling");
          setDragX(0);
        },
        onPanResponderTerminate: () => {
          setDragX(0);
          setPendingWeekOffset(0);
          setPhase("settling");
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [reducedMotion, stripWidth],
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    setStripWidth(event.nativeEvent.layout.width);
  };

  const handleTransitionEnd = ({ finished }: { finished: boolean }) => {
    if (phase !== "settling") {
      return;
    }

    if (finished && pendingWeekOffset !== 0) {
      const weekOffset = pendingWeekOffset;

      setVisibleWeekStart((current) => addWeeks(current, weekOffset));
      setPendingWeekOffset(0);
      setDragX(0);
      setPhase("reset");
      return;
    }

    setDragX(0);
    setPendingWeekOffset(0);
    setPhase("idle");
  };

  const handleTodayPress = () => {
    onSelectDate(today);
    setPendingWeekOffset(0);
    setDragX(0);

    if (isSameDay(visibleWeekStart, todayWeekStart)) {
      setPhase("idle");
      return;
    }

    setVisibleWeekStart(todayWeekStart);
    setPhase("reset");
  };

  const transition =
    reducedMotion || phase === "dragging" || phase === "reset"
      ? ({ type: "none" } as const)
      : ({ type: "timing", duration: 220, easing: "easeOut" } as const);

  const renderDayPills = (weekDays: Date[]) =>
    weekDays.map((day) => {
      const selected = isSameDay(day, selectedDate);
      const isToday = isSameDay(day, today);

      return (
        <DayPill
          key={day.toISOString()}
          date={day}
          selected={selected}
          today={isToday && !selected}
          onPress={() => onSelectDate(day)}
        />
      );
    });

  const renderWeek = (weekDays: Date[]) => (
    <View
      key={weekDays[0]?.toISOString()}
      className={styles.days()}
      style={{ width: stripWidth }}
    >
      {renderDayPills(weekDays)}
    </View>
  );

  return (
    <View className={styles.root({ className })}>
      <View className={styles.header()}>
        <Text className={styles.monthLabel()}>
          {formatMonthYear(visibleWeekStart)}
        </Text>
        {showTodayButton ? (
          <Button
            size="sm"
            variant="secondary"
            accessibilityLabel="Jump to today"
            onPress={handleTodayPress}
          >
            Today
          </Button>
        ) : null}
      </View>

      <View
        className="overflow-hidden"
        onLayout={handleLayout}
        {...panResponder.panHandlers}
      >
        {stripWidth > 0 ? (
          <EaseView
            className="flex-row"
            style={{ width: stripWidth * 3 }}
            animate={{ translateX: -stripWidth + dragX }}
            transition={transition}
            onTransitionEnd={handleTransitionEnd}
          >
            {renderWeek(prevDays)}
            {renderWeek(days)}
            {renderWeek(nextDays)}
          </EaseView>
        ) : (
          <View className={styles.days()}>{renderDayPills(days)}</View>
        )}
      </View>
    </View>
  );
}
