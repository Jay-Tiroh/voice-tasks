import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText } from "@/shared/components/ui";

import type { DayLog } from "../types";
import {
  HEATMAP_WEEKS,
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

const CELL_RADIUS = 3;
const CELL_GAP = 3;
const DAYS_PER_WEEK = 7;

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
  const [gridWidth, setGridWidth] = useState(0);
  const [success, surfaceMuted] = useCSSVariable([
    "--color-success",
    "--color-surface-muted",
  ]) as [string, string];
  const weeks = buildHeatmapWeeks(todayKey, logs);
  const stats = getCompletionStats(todayKey, startDate, logs);
  const squareSize =
    gridWidth > 0
      ? (gridWidth - CELL_GAP * (HEATMAP_WEEKS - 1)) / HEATMAP_WEEKS
      : 0;

  const handleGridLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;

    setGridWidth((current) => (current === nextWidth ? current : nextWidth));
  };

  return (
    <View className="gap-3 rounded-[22px] bg-surface p-4">
      <AppText className="font-lexend-semibold text-[14px] text-foreground">
        Last 18 weeks
      </AppText>

      <View className="w-full" onLayout={handleGridLayout}>
        {gridWidth > 0 ? (
          <View className="flex-row" style={{ gap: CELL_GAP }}>
            {weeks.map((week) => (
              <View key={week.key} style={{ gap: CELL_GAP }}>
                {week.days.map((day) => (
                  <View
                    key={day.key}
                    accessible={false}
                    accessibilityElementsHidden
                    importantForAccessibility="no-hide-descendants"
                    style={{
                      width: squareSize,
                      height: squareSize,
                      borderRadius: CELL_RADIUS,
                      backgroundColor: day.level === 0 ? surfaceMuted : success,
                      opacity: LEVEL_OPACITY[day.level],
                    }}
                  />
                ))}
              </View>
            ))}
          </View>
        ) : (
          <View
            className="w-full flex-row"
            style={{ gap: CELL_GAP }}
            pointerEvents="none"
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {Array.from({ length: HEATMAP_WEEKS }).map((_, columnIndex) => (
              <View
                key={columnIndex}
                className="flex-1"
                style={{ gap: CELL_GAP }}
              >
                {Array.from({ length: DAYS_PER_WEEK }).map((__, rowIndex) => (
                  <View
                    key={rowIndex}
                    style={{ width: "100%", aspectRatio: 1, opacity: 0 }}
                  />
                ))}
              </View>
            ))}
          </View>
        )}
      </View>

      <AppText className="font-lexend-medium text-[13px] text-foreground-muted">
        {habitsCount === 0
          ? "Your first square appears today"
          : `${stats.complete} of ${stats.tracked} days complete`}
      </AppText>
    </View>
  );
}
