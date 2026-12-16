import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { X } from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { BackHandler, Keyboard, Platform, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { AppText, Button, Chip, IconButton } from "@/shared/components/ui";

import type { TaskDraft } from "../types/task.types";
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

type TimeValue = {
  hour: number;
  minute: number;
};

type OpenPanel = "none" | "calendar" | "time";

const timeChipStyles = tv({
  slots: {
    root: "h-10 flex-row items-center rounded-full bg-primary shadow-sm",
    trigger: "h-full flex-row items-center pl-3.5 pr-1",
    label: "font-lexend-medium text-[13px] text-primary-foreground",
    remove:
      "mr-1 h-7 w-7 items-center justify-center rounded-full bg-primary-foreground/15",
  },
});

export type AddTaskSheetProps = {
  visible: boolean;
  onClose: () => void;
  onSubmit: (draft: TaskDraft) => void;
};

export function AddTaskSheet({
  visible,
  onClose,
  onSubmit,
}: AddTaskSheetProps) {
  const [title, setTitle] = useState("");
  const [selectedDate, setSelectedDate] = useState<Date | null>(() =>
    startOfDay(new Date()),
  );
  const [time, setTime] = useState<TimeValue | null>(null);
  const [dateAuto, setDateAuto] = useState(false);
  const [timeNotice, setTimeNotice] = useState<string | null>(null);
  const [openPanel, setOpenPanel] = useState<OpenPanel>("none");
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  const inputRef = useRef<{ blur: () => void; focus: () => void } | null>(null);
  const focusOnOpenRef = useRef(false);
  const keyboardVisibleRef = useRef(false);
  const insets = useSafeAreaInsets();
  const [
    foreground,
    primaryForeground,
    placeholder,
    primary,
    background,
    border,
  ] = useCSSVariable([
    "--color-foreground",
    "--color-primary-foreground",
    "--color-placeholder",
    "--color-primary",
    "--color-background",
    "--color-border",
  ]) as [string, string, string, string, string, string];
  const timeChipStyle = timeChipStyles();

  const today = startOfDay(new Date());
  const tomorrow = addDays(today, 1);
  const isTodaySelected =
    selectedDate !== null && isSameDay(selectedDate, today);
  const isTomorrowSelected =
    selectedDate !== null && isSameDay(selectedDate, tomorrow);
  const isCustomDateSelected =
    selectedDate !== null && !isTodaySelected && !isTomorrowSelected;

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      keyboardVisibleRef.current = false;
      return;
    }

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        sheetRef.current?.dismiss();
        return true;
      },
    );

    return () => subscription.remove();
  }, [visible]);

  useEffect(() => {
    if (!visible || Platform.OS !== "android") {
      return;
    }

    const measureOverlap = (keyboardTop: number) => {
      const node = contentRef.current;

      if (!node) {
        return;
      }

      node.measureInWindow((_x, y, _width, height) => {
        const overlap = Math.max(0, y + height - keyboardTop);

        setKeyboardOverlap(overlap > 0 ? overlap + 12 : 0);
      });
    };

    const showSubscription = Keyboard.addListener(
      "keyboardDidShow",
      (event) => {
        if (keyboardVisibleRef.current) {
          return;
        }

        keyboardVisibleRef.current = true;
        const keyboardTop = event.endCoordinates.screenY;

        requestAnimationFrame(() => measureOverlap(keyboardTop));
      },
    );
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      keyboardVisibleRef.current = false;
      setKeyboardOverlap(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [visible]);

  const resetForm = () => {
    setTitle("");
    setSelectedDate(startOfDay(new Date()));
    setTime(null);
    setDateAuto(false);
    setTimeNotice(null);
    setOpenPanel("none");
    setKeyboardOverlap(0);
  };

  const handleDismiss = () => {
    focusOnOpenRef.current = false;
    resetForm();
    onClose();
  };

  const handleSheetChange = (index: number) => {
    if (index === -1) {
      focusOnOpenRef.current = false;
      return;
    }

    if (index === 0 && !focusOnOpenRef.current) {
      focusOnOpenRef.current = true;
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const dismissKeyboardAndInput = () => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  };

  const clearDate = () => {
    setSelectedDate(null);
    setTime(null);
    setDateAuto(false);
    setTimeNotice(null);
    setOpenPanel("none");
  };

  const selectDateChoice = (date: Date) => {
    const now = new Date();
    const currentToday = startOfDay(now);
    let nextDate = startOfDay(date);
    let notice: string | null = null;

    if (time && isSameDay(nextDate, currentToday)) {
      const candidate = combineDateAndTime(nextDate, time.hour, time.minute);

      if (candidate.getTime() <= now.getTime()) {
        nextDate = addDays(currentToday, 1);
        notice = "That time has already passed — moved to Tomorrow.";
      }
    }

    setSelectedDate(nextDate);
    setDateAuto(false);
    setTimeNotice(notice);
    setOpenPanel("none");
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

    dismissKeyboardAndInput();
    setOpenPanel((panel) => (panel === "calendar" ? "none" : "calendar"));
  };

  const applyTime = (hour: number, minute: number) => {
    const now = new Date();
    const currentToday = startOfDay(now);
    const explicitDate =
      selectedDate !== null && !dateAuto ? selectedDate : null;
    const baseDate = explicitDate ?? currentToday;
    const candidate = combineDateAndTime(baseDate, hour, minute);
    let nextDate = baseDate;
    let notice: string | null = null;
    let nextDateAuto = explicitDate === null;

    if (candidate.getTime() <= now.getTime()) {
      nextDate = addDays(currentToday, 1);
      notice = "That time has already passed — moved to Tomorrow.";
      nextDateAuto = true;
    }

    setTime({ hour, minute });
    setSelectedDate(nextDate);
    setDateAuto(nextDateAuto);
    setTimeNotice(notice);
  };

  const handleTimeChipPress = () => {
    dismissKeyboardAndInput();

    if (openPanel === "time") {
      setOpenPanel("none");
      return;
    }

    if (!time) {
      const next = getNextFullHour();

      applyTime(next.hour, next.minute);
    }

    setOpenPanel("time");
  };

  const handleTimeChange = (hour: number, minute: number) => {
    applyTime(hour, minute);
  };

  const handleRemoveTime = () => {
    setTime(null);
    setTimeNotice(null);
    setOpenPanel((panel) => (panel === "time" ? "none" : panel));
  };

  const handleSubmit = () => {
    const trimmed = title.trim();

    if (!trimmed) {
      return;
    }

    let dueAt: string | null = null;
    let hasTime = false;

    if (selectedDate) {
      const dueDate = new Date(selectedDate);

      if (time) {
        dueDate.setHours(time.hour, time.minute, 0, 0);
        hasTime = true;
      } else {
        dueDate.setHours(0, 0, 0, 0);
      }

      dueAt = dueDate.toISOString();
    }

    onSubmit({ title: trimmed, dueAt, hasTime });
    sheetRef.current?.dismiss();
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.4}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      enableContentPanningGesture={openPanel !== "time"}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      onChange={handleSheetChange}
      backgroundStyle={{
        backgroundColor: background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      handleIndicatorStyle={{ backgroundColor: border }}
    >
      <BottomSheetView>
        <View style={{ paddingBottom: insets.bottom + 20 + keyboardOverlap }}>
          <View ref={contentRef} className="gap-4 px-5 pt-2">
            <View className="flex-row items-center justify-between">
              <AppText variant="heading">Add task</AppText>
              <IconButton
                variant="ghost"
                accessibilityLabel="Close add task sheet"
                onPress={() => sheetRef.current?.dismiss()}
                icon={<X size={18} color={foreground} weight="bold" />}
              />
            </View>

            <View className="gap-1.5">
              <AppText variant="label">Task title</AppText>
              <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-surface px-3.5">
                <BottomSheetTextInput
                  ref={inputRef as never}
                  placeholder="What needs doing?"
                  placeholderTextColor={placeholder}
                  selectionColor={primary}
                  cursorColor={primary}
                  value={title}
                  onChangeText={setTitle}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  accessibilityLabel="Task title"
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    fontFamily: "Lexend-Regular",
                    fontSize: 16,
                    color: foreground,
                  }}
                />
              </View>
            </View>

            <View className="gap-2">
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
                  {isCustomDateSelected && selectedDate
                    ? formatHeaderDate(selectedDate)
                    : "Pick date"}
                </Chip>

                {time ? (
                  <View className={timeChipStyle.root()}>
                    <Pressable
                      onPress={handleTimeChipPress}
                      accessible
                      accessibilityRole="button"
                      accessibilityLabel={`Time ${formatTimeValue(
                        time.hour,
                        time.minute,
                      )}. Tap to change.`}
                      className={timeChipStyle.trigger()}
                    >
                      <AppText className={timeChipStyle.label()}>
                        {formatTimeValue(time.hour, time.minute)}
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
                    selected={openPanel === "time"}
                    onPress={handleTimeChipPress}
                  >
                    Add time
                  </Chip>
                )}
              </View>

              {timeNotice ? (
                <AppText
                  variant="caption"
                  tone="primary"
                  className="font-lexend-medium"
                >
                  {timeNotice}
                </AppText>
              ) : null}

              {openPanel === "calendar" ? (
                <MonthCalendar
                  selectedDate={selectedDate}
                  onSelectDate={selectDateChoice}
                />
              ) : null}
              {openPanel === "time" && time ? (
                <TimeWheel
                  hour={time.hour}
                  minute={time.minute}
                  onChange={handleTimeChange}
                />
              ) : null}
            </View>

            <View className="flex-row gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onPress={() => sheetRef.current?.dismiss()}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={!title.trim()}
                onPress={handleSubmit}
              >
                Save
              </Button>
            </View>
          </View>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
