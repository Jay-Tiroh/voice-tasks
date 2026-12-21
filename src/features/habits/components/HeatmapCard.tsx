import { useRef, type ComponentRef } from "react";
import { ScrollView, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText } from "@/shared/components/ui";

import type { DayLog } from "../types";
import {
  buildHeatmapWeeks,
  getCompletionStats,
  type HeatmapLevel,
} from "../utils/heatmap";

const LEVEL_OPACITY: Record<HeatmapLevel, number> = {
  0: 1,
  1: 0.28,
  2: 0.6,
  3: 1,
};

const CELL_SIZE = 13;
const CELL_RADIUS = 3;
const CELL_GAP = 3;

export type HeatmapCardProps = {
  todayKey: string;
  habitsCount: number;
  logs: Record<string, DayLog>;
  startDate: string | null;
};

export function HeatmapCard({
  todayKey,
  habitsCount,
  logs,
  startDate,
}: HeatmapCardProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [success, surfaceMuted] = useCSSVariable([
    "--color-success",
    "--color-surface-muted",
  ]) as [string, string];
  const weeks = buildHeatmapWeeks(todayKey, logs);
  const stats = getCompletionStats(todayKey, startDate, logs);

  return (
    <View className="gap-3 rounded-[22px] bg-surface p-4">
      <AppText className="font-lexend-semibold text-[14px] text-foreground">
        Last 18 weeks
      </AppText>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: false })
        }
        contentContainerStyle={{ gap: CELL_GAP }}
      >
        {weeks.map((week) => (
          <View key={week.key} style={{ gap: CELL_GAP }}>
            {week.days.map((day) => (
              <View
                key={day.key}
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={{
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  borderRadius: CELL_RADIUS,
                  backgroundColor: day.level === 0 ? surfaceMuted : success,
                  opacity: LEVEL_OPACITY[day.level],
                }}
              />
            ))}
          </View>
        ))}
      </ScrollView>

      <AppText className="font-lexend-medium text-[13px] text-foreground-muted">
        {habitsCount === 0
          ? "Your first square appears today"
          : `${stats.complete} of ${stats.tracked} days complete`}
      </AppText>
    </View>
  );
}
