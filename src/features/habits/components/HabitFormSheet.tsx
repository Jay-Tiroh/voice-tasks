import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import { X } from "phosphor-react-native";
import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

import {
  AppBottomSheet,
  AppText,
  Button,
  IconButton,
  type AppBottomSheetRef,
} from "@/shared/components/ui";

import type { Habit } from "../types";

export type HabitFormSheetProps = {
  visible: boolean;
  habit: Habit | null;
  maxReached: boolean;
  onClose: () => void;
  onSubmit: (title: string) => void;
  onDelete: (habitId: string) => void;
};

export function HabitFormSheet({
  visible,
  habit,
  maxReached,
  onClose,
  onSubmit,
  onDelete,
}: HabitFormSheetProps) {
  const [title, setTitle] = useState(habit?.title ?? "");
  const sheetRef = useRef<AppBottomSheetRef>(null);
  const inputRef = useRef<{ blur: () => void; focus: () => void } | null>(null);
  const focusOnOpenRef = useRef(false);
  const [foreground, placeholder, primary] = useCSSVariable([
    "--color-foreground",
    "--color-placeholder",
    "--color-primary",
  ]) as [string, string, string];

  const handleDismiss = () => {
    focusOnOpenRef.current = false;
    onClose();
  };

  const handleSheetChange = (index: number) => {
    if (index === -1) {
      focusOnOpenRef.current = false;
      return;
    }

    if (index === 0 && !focusOnOpenRef.current) {
      focusOnOpenRef.current = true;
      setTitle(habit?.title ?? "");
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleSubmit = () => {
    const trimmed = title.trim();

    if (!trimmed || (!habit && maxReached)) {
      return;
    }

    onSubmit(trimmed);
    sheetRef.current?.dismiss();
  };

  const handleDelete = () => {
    if (!habit) {
      return;
    }

    sheetRef.current?.dismiss();
    onDelete(habit.id);
  };

  return (
    <AppBottomSheet
      ref={sheetRef}
      visible={visible}
      onClose={handleDismiss}
      onChange={handleSheetChange}
    >
      <View className="gap-4 px-5 pt-5">
        <View className="flex-row items-center justify-between">
          <AppText className="font-lexend-semibold text-[18px] text-foreground">
            {habit ? "Edit habit" : "New habit"}
          </AppText>
          <IconButton
            variant="ghost"
            accessibilityLabel="Close habit sheet"
            onPress={() => sheetRef.current?.dismiss()}
            icon={<X size={18} color={foreground} weight="bold" />}
          />
        </View>

        <View className="rounded-[14px] border border-border bg-surface">
          <BottomSheetTextInput
            ref={inputRef as never}
            placeholder="e.g. Read 10 pages"
            placeholderTextColor={placeholder}
            selectionColor={primary}
            cursorColor={primary}
            value={title}
            onChangeText={setTitle}
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
            accessibilityLabel="Habit title"
            style={{
              padding: 13,
              fontFamily: "Lexend-Regular",
              fontSize: 15,
              color: foreground,
            }}
          />
        </View>

        <Button
          size="sm"
          fullWidth
          className="h-11"
          disabled={!title.trim() || (!habit && maxReached)}
          onPress={handleSubmit}
        >
          Save habit
        </Button>

        {habit ? (
          <Pressable
            onPress={handleDelete}
            hitSlop={8}
            accessible
            accessibilityRole="button"
            accessibilityLabel="Delete habit"
            className="items-center py-2"
          >
            <Text className="font-lexend-medium text-[13px] text-priority-high">
              Delete habit
            </Text>
          </Pressable>
        ) : null}
      </View>
    </AppBottomSheet>
  );
}
