import { X } from "phosphor-react-native";
import { Pressable, View } from "react-native";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { AppText, Chip } from "@/shared/components/ui";

import type { TaskScheduleState } from "../types/task.types";
import {
  addDays,
  combineDateAndTime,
  formatHeaderDate,
  formatTimeValue,
  getNextFullHour,
  isSameDay,
  startOfDay,
} from "../utils/task-date";
import { MonthCalendar } from "./MonthCalendar";
import { TimeWheel } from "./TimeWheel";

const timeChipStyles = tv({
  slots: {
    root: "h-10 flex-row items-center rounded-full bg-primary shadow-sm",
    trigger: "h-full flex-row items-center pl-3.5 pr-1",
    label: "font-lexend-medium text-[13px] text-primary-foreground",
    remove:
      "mr-1 h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/15",
  },
});

export type TaskSchedulePickerProps = {
  value: TaskScheduleState;
  onChange: (value: TaskScheduleState) => void;
  onBeforeOpenPanel?: () => void;
  allowPast?: boolean;
  className?: string;
};

export function TaskSchedulePicker({
  value,
  onChange,
  onBeforeOpenPanel,
  allowPast = false,
  className,
}: TaskSchedulePickerProps) {
  const [primaryForeground] = useCSSVariable([
    "--color-primary-foreground",
  ]) as [string];
  const timeChipStyle = timeChipStyles();

  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const isTodaySelected = value.date !== null && isSameDay(value.date, today);
  const isTomorrowSelected =
    value.date !== null && isSameDay(value.date, tomorrow);
  const isCustomDateSelected =
    value.date !== null && !isTodaySelected && !isTomorrowSelected;

  const clearDate = () => {
    onChange({
      ...value,
      date: null,
      time: null,
      dateAuto: false,
      notice: null,
      openPanel: "none",
    });
  };

  const selectDateChoice = (date: Date) => {
    const now = new Date();
    const currentToday = startOfDay(now);
    let nextDate = startOfDay(date);
    let notice: string | null = null;

    if (
      !allowPast &&
      value.time &&
      isSameDay(nextDate, currentToday)
    ) {
      const candidate = combineDateAndTime(
        nextDate,
        value.time.hour,
        value.time.minute,
      );

      if (candidate.getTime() <= now.getTime()) {
        nextDate = addDays(currentToday, 1);
        notice = "That time has already passed — moved to Tomorrow.";
      }
    }

    onChange({
      ...value,
      date: nextDate,
      dateAuto: false,
      notice,
      openPanel: "none",
    });
  };

  const handleTodayPress = () => {
    if (isTodaySelected) {
      clearDate();
      return;
    }

    selectDateChoice(today);
  };

  const handleTomorrowPress = () => {
    if (isTomorrowSelected) {
      clearDate();
      return;
    }

    selectDateChoice(tomorrow);
  };

  const handlePickDatePress = () => {
    if (isCustomDateSelected) {
      clearDate();
      return;
    }

    onBeforeOpenPanel?.();
    onChange({
      ...value,
      openPanel: value.openPanel === "calendar" ? "none" : "calendar",
    });
  };

  const getTimeUpdate = (hour: number, minute: number) => {
    const now = new Date();
    const currentToday = startOfDay(now);
    const explicitDate = value.date !== null && !value.dateAuto ? value.date : null;
    const baseDate = explicitDate ?? currentToday;
    const candidate = combineDateAndTime(baseDate, hour, minute);
    let nextDate = baseDate;
    let notice: string | null = null;
    let nextDateAuto = explicitDate === null;

    if (!allowPast && candidate.getTime() <= now.getTime()) {
      nextDate = addDays(currentToday, 1);
      notice = "That time has already passed — moved to Tomorrow.";
      nextDateAuto = true;
    }

    return {
      time: { hour, minute },
      date: nextDate,
      dateAuto: nextDateAuto,
      notice,
    };
  };

  const applyTime = (hour: number, minute: number) => {
    onChange({
      ...value,
      ...getTimeUpdate(hour, minute),
    });
  };

  const handleTimeChipPress = () => {
    onBeforeOpenPanel?.();

    if (value.openPanel === "time") {
      onChange({ ...value, openPanel: "none" });
      return;
    }

    if (!value.time) {
      const next = getNextFullHour();

      onChange({
        ...value,
        ...getTimeUpdate(next.hour, next.minute),
        openPanel: "time",
      });
      return;
    }

    onChange({ ...value, openPanel: "time" });
  };

  const handleTimeChange = (hour: number, minute: number) => {
    applyTime(hour, minute);
  };

  const handleRemoveTime = () => {
    onChange({
      ...value,
      time: null,
      notice: null,
      openPanel: value.openPanel === "time" ? "none" : value.openPanel,
    });
  };

  return (
    <View className={className ?? "gap-2"}>
      <View className="flex-row flex-wrap items-center gap-2">
        <Chip
          size="sm"
          selected={isTodaySelected}
          onPress={handleTodayPress}
        >
          Today
        </Chip>
        <Chip
          size="sm"
          selected={isTomorrowSelected}
          onPress={handleTomorrowPress}
        >
          Tomorrow
        </Chip>
        <Chip
          size="sm"
          selected={isCustomDateSelected}
          onPress={handlePickDatePress}
        >
          {isCustomDateSelected && value.date
            ? formatHeaderDate(value.date)
            : "Pick date"}
        </Chip>

        {value.time ? (
          <View className={timeChipStyle.root()}>
            <Pressable
              onPress={handleTimeChipPress}
              accessible
              accessibilityRole="button"
              accessibilityLabel={`Time ${formatTimeValue(
                value.time.hour,
                value.time.minute,
              )}. Tap to change.`}
              className={timeChipStyle.trigger()}
            >
              <AppText className={timeChipStyle.label()}>
                {formatTimeValue(value.time.hour, value.time.minute)}
              </AppText>
            </Pressable>
            <Pressable
              onPress={handleRemoveTime}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Remove time"
              hitSlop={6}
              className={timeChipStyle.remove()}
            >
              <X size={14} color={primaryForeground} weight="bold" />
            </Pressable>
          </View>
        ) : (
          <Chip
            size="sm"
            selected={value.openPanel === "time"}
            onPress={handleTimeChipPress}
          >
            Add time
          </Chip>
        )}
      </View>

      {value.notice ? (
        <AppText
          variant="caption"
          tone="primary"
          className="font-lexend-medium"
        >
          {value.notice}
        </AppText>
      ) : null}

      {value.openPanel === "calendar" ? (
        <MonthCalendar
          selectedDate={value.date}
          onSelectDate={selectDateChoice}
          disablePast={!allowPast}
        />
      ) : null}
      {value.openPanel === "time" && value.time ? (
        <TimeWheel
          hour={value.time.hour}
          minute={value.time.minute}
          onChange={handleTimeChange}
        />
      ) : null}
    </View>
  );
}
