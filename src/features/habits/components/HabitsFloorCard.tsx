import { Pressable, Text, View } from "react-native";

import { AppText, Button } from "@/shared/components/ui";

import { MAX_HABITS, type Habit } from "../types";
import { HabitToggleRow } from "./HabitToggleRow";

export type HabitsFloorCardProps = {
  habits: Habit[];
  doneIds: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onAdd: () => void;
  onEdit: (habit: Habit) => void;
};

export function HabitsFloorCard({
  habits,
  doneIds,
  onToggle,
  onAdd,
  onEdit,
}: HabitsFloorCardProps) {
  if (habits.length === 0) {
    return (
      <View className="items-center gap-[14px] rounded-[22px] bg-surface px-4 py-6">
        <AppText className="max-w-[260px] text-center font-lexend-medium text-[15px] text-foreground">
          Pick up to 3 things you&apos;ll do even on a bad day
        </AppText>
        <Button
          size="sm"
          className="h-10 rounded-[20px] px-[18px]"
          onPress={onAdd}
        >
          Add habit
        </Button>
      </View>
    );
  }

  return (
    <View className="gap-1.5 rounded-[22px] bg-surface p-4">
      <View className="flex-row items-center justify-between">
        <AppText className="font-lexend-semibold text-[14px] text-foreground">
          Your floor
        </AppText>
        <AppText className="font-lexend-medium text-[12px] text-foreground-muted">
          {habits.length} of {MAX_HABITS} habits
        </AppText>
      </View>

      <View>
        {habits.map((habit) => (
          <HabitToggleRow
            key={habit.id}
            title={habit.title}
            checked={doneIds.has(habit.id)}
            onToggle={() => onToggle(habit.id)}
            right={
              <Pressable
                onPress={() => onEdit(habit)}
                hitSlop={10}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`Edit ${habit.title}`}
              >
                <Text className="font-lexend-medium text-[12px] text-foreground-muted">
                  Edit
                </Text>
              </Pressable>
            }
          />
        ))}
      </View>

      {habits.length < MAX_HABITS ? (
        <Pressable
          onPress={onAdd}
          hitSlop={6}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Add habit"
          className="mt-1 self-start py-2"
        >
          <Text className="font-lexend-semibold text-[14px] text-primary">
            + Add habit
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
