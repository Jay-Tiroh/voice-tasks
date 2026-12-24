import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { X } from "phosphor-react-native";
import { useEffect, useRef, useState } from "react";
import { Keyboard, View } from "react-native";
import { useCSSVariable } from "uniwind";

import {
  AppBottomSheet,
  AppText,
  Button,
  IconButton,
  type AppBottomSheetRef,
} from "@/shared/components/ui";

import type { TaskDraft, TaskScheduleState } from "../types/task.types";
import { startOfDay } from "../utils/task-date";
import { createTaskSchedule, scheduleToDue } from "../utils/task-schedule";
import { TaskSchedulePicker } from "./TaskSchedulePicker";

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
  const [schedule, setSchedule] = useState<TaskScheduleState>(() =>
    createTaskSchedule(startOfDay(new Date())),
  );
  const sheetRef = useRef<AppBottomSheetRef>(null);
  const inputRef = useRef<{ blur: () => void; focus: () => void } | null>(null);
  const focusOnOpenRef = useRef(false);
  const [foreground, placeholder, primary] = useCSSVariable([
    "--color-foreground",
    "--color-placeholder",
    "--color-primary",
  ]) as [string, string, string];

  const resetForm = () => {
    setTitle("");
    setSchedule(createTaskSchedule(startOfDay(new Date())));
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

  const handleSubmit = () => {
    const trimmed = title.trim();

    if (!trimmed) {
      return;
    }

    const { dueAt, hasTime } = scheduleToDue(schedule);

    onSubmit({ title: trimmed, dueAt, hasTime });
    sheetRef.current?.dismiss();
  };

  useEffect(() => {
    if (!visible) {
      focusOnOpenRef.current = false;
    }
  }, [visible]);

  return (
    <AppBottomSheet
      ref={sheetRef}
      visible={visible}
      onClose={handleDismiss}
      onChange={handleSheetChange}
    >
      <View className="gap-4 px-5 pt-2">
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

        <TaskSchedulePicker
          value={schedule}
          onChange={setSchedule}
          onBeforeOpenPanel={dismissKeyboardAndInput}
        />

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
    </AppBottomSheet>
  );
}
