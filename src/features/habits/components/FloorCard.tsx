import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { CaretRight } from "phosphor-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useCSSVariable } from "uniwind";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

import { useTodayKey } from "../dates";
import { useHabitsStore } from "../store";
import { HabitToggleRow } from "./HabitToggleRow";

export function FloorCard() {
  const todayKey = useTodayKey();
  const habits = useHabitsStore((state) => state.habits);
  const logs = useHabitsStore((state) => state.logs);
  const toggle = useHabitsStore((state) => state.toggle);
  const reducedMotion = useReducedMotion();
  const [muted] = useCSSVariable(["--color-foreground-muted"]) as [string];

  const todayLog = logs[todayKey];
  const doneIds = new Set(todayLog?.done ?? []);
  const doneCount = habits.filter((habit) => doneIds.has(habit.id)).length;
  const allDone = habits.length > 0 && doneCount === habits.length;
  const [expandedOverride, setExpandedOverride] = useState<boolean | null>(
    null,
  );
  const expanded = expandedOverride ?? !allDone;

  const openHabits = () => {
    router.push("/habits");
  };

  const handleToggle = (habitId: string) => {
    const wasDone = doneIds.has(habitId);
    const nextDoneCount = wasDone ? doneCount - 1 : doneCount + 1;
    const wasAllDone = habits.length > 0 && doneCount === habits.length;
    const willAllDone = habits.length > 0 && nextDoneCount === habits.length;

    if (wasAllDone !== willAllDone) {
      setExpandedOverride(null);
    }

    toggle(habitId, todayKey);

    if (!wasDone && willAllDone) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
        () => {},
      );
    }
  };

  if (habits.length === 0) {
    return (
      <View className="rounded-[18px] bg-surface">
        <Pressable
          onPress={openHabits}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Set up your floor"
          className="h-12 flex-row items-center px-[14px]"
        >
          <Text className="flex-1 font-lexend-medium text-[15px] text-foreground">
            Set up your floor
          </Text>
          <CaretRight size={18} color={muted} weight="bold" />
        </Pressable>
      </View>
    );
  }

  return (
    <View className="rounded-[18px] bg-surface">
      <View className="h-12 flex-row items-center px-[14px]">
        <View className="flex-1 flex-row items-center">
          <Text className="font-lexend-semibold text-[14px] text-foreground">
            Floor
          </Text>
          <Text className="ml-2 font-lexend-medium text-[12px] text-foreground-muted">
            {doneCount} of {habits.length}
          </Text>
        </View>

        <Pressable
          onPress={openHabits}
          hitSlop={{ top: 10, bottom: 10, left: 8, right: 4 }}
          accessible
          accessibilityRole="button"
          accessibilityLabel="View habits"
        >
          <Text className="font-lexend-medium text-[12px] text-primary">
            View habits
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setExpandedOverride(!expanded)}
          hitSlop={{ top: 10, bottom: 10, left: 4, right: 10 }}
          accessible
          accessibilityRole="button"
          accessibilityLabel={
            expanded ? "Collapse floor habits" : "Expand floor habits"
          }
          accessibilityState={{ expanded }}
          className="ml-2 h-6 w-6 items-center justify-center"
        >
          <EaseView
            animate={{ rotate: expanded ? 90 : 0 }}
            transition={
              reducedMotion
                ? { type: "none" }
                : { type: "timing", duration: 180, easing: "easeOut" }
            }
          >
            <CaretRight size={18} color={muted} weight="bold" />
          </EaseView>
        </Pressable>
      </View>

      {expanded ? (
        <View className="px-[14px] pb-2">
          {habits.map((habit) => (
            <HabitToggleRow
              key={habit.id}
              title={habit.title}
              checked={doneIds.has(habit.id)}
              onToggle={() => handleToggle(habit.id)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}
