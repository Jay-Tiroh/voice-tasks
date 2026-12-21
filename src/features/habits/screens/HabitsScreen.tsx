import { router } from "expo-router";
import { ArrowLeft } from "phosphor-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { Screen } from "@/shared/components/ui";

import { HabitFormSheet } from "../components/HabitFormSheet";
import { HabitsFloorCard } from "../components/HabitsFloorCard";
import { HeatmapCard } from "../components/HeatmapCard";
import { useTodayKey } from "../dates";
import { useHabitsStore } from "../store";
import { MAX_HABITS, type Habit } from "../types";

export function HabitsScreen() {
  const todayKey = useTodayKey();
  const habits = useHabitsStore((state) => state.habits);
  const logs = useHabitsStore((state) => state.logs);
  const startDate = useHabitsStore((state) => state.startDate);
  const addHabit = useHabitsStore((state) => state.addHabit);
  const updateHabit = useHabitsStore((state) => state.updateHabit);
  const removeHabit = useHabitsStore((state) => state.removeHabit);
  const toggle = useHabitsStore((state) => state.toggle);
  const [foreground] = useCSSVariable(["--color-foreground"]) as [string];
  const [sheetVisible, setSheetVisible] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const todayLog = logs[todayKey];
  const doneIds = new Set(todayLog?.done ?? []);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  const openAddSheet = () => {
    if (habits.length >= MAX_HABITS) {
      return;
    }

    setEditingHabit(null);
    setSheetVisible(true);
  };

  const openEditSheet = (habit: Habit) => {
    setEditingHabit(habit);
    setSheetVisible(true);
  };

  const closeSheet = () => {
    setSheetVisible(false);
    setEditingHabit(null);
  };

  const handleSubmit = (title: string) => {
    if (editingHabit) {
      updateHabit(editingHabit.id, title);
    } else {
      addHabit(title, todayKey);
    }
  };

  const handleDelete = (habitId: string) => {
    removeHabit(habitId, todayKey);
  };

  return (
    <View className="flex-1 bg-background">
      <Screen
        scroll
        edges={["top", "left", "right", "bottom"]}
        contentContainerClassName="px-5 pb-32 pt-3"
      >
        <Pressable
          onPress={handleBack}
          hitSlop={12}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Back to Today"
          className="h-6 w-6 items-start justify-center"
        >
          <ArrowLeft size={24} color={foreground} weight="bold" />
        </Pressable>

        <Text className="mt-4 font-lexend-bold text-[28px] leading-tight text-foreground">
          Habits
        </Text>

        <View className="mt-6 gap-5">
          <HeatmapCard
            todayKey={todayKey}
            habitsCount={habits.length}
            logs={logs}
            startDate={startDate}
          />
          <HabitsFloorCard
            habits={habits}
            doneIds={doneIds}
            onToggle={(id) => toggle(id, todayKey)}
            onAdd={openAddSheet}
            onEdit={openEditSheet}
          />
        </View>
      </Screen>

      {sheetVisible ? (
        <HabitFormSheet
          key={editingHabit?.id ?? "new-habit"}
          visible
          habit={editingHabit}
          maxReached={habits.length >= MAX_HABITS}
          onClose={closeSheet}
          onSubmit={handleSubmit}
          onDelete={handleDelete}
        />
      ) : null}
    </View>
  );
}
