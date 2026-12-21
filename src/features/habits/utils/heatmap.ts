import { addDays, diffDays, fromKey, toKey } from "../dates";
import type { DayLog } from "../types";

export const HEATMAP_WEEKS = 18;

export type HeatmapLevel = 0 | 1 | 2 | 3;

export type HeatmapCell = {
  key: string;
  level: HeatmapLevel;
  isFuture: boolean;
};

export type HeatmapWeek = {
  key: string;
  days: HeatmapCell[];
};

export function getDayLevel(log: DayLog | undefined): HeatmapLevel {
  if (!log || log.total <= 0) {
    return 0;
  }

  const doneCount = log.done.length;

  if (doneCount <= 0) {
    return 0;
  }

  if (doneCount >= log.total) {
    return 3;
  }

  return doneCount / log.total >= 0.5 ? 2 : 1;
}

const getDaysSinceMonday = (date: Date) => (date.getDay() + 6) % 7;

export function getWeekStart(date: Date): Date {
  return addDays(date, -getDaysSinceMonday(date));
}

export function buildHeatmapWeeks(
  todayKey: string,
  logs: Record<string, DayLog>,
  weeks = HEATMAP_WEEKS,
): HeatmapWeek[] {
  const today = fromKey(todayKey);

  if (Number.isNaN(today.getTime())) {
    return [];
  }

  const currentWeekStart = getWeekStart(today);
  const columns: HeatmapWeek[] = [];

  for (let column = 0; column < weeks; column += 1) {
    const weekStart = addDays(currentWeekStart, (column - (weeks - 1)) * 7);
    const days: HeatmapCell[] = [];

    for (let row = 0; row < 7; row += 1) {
      const date = addDays(weekStart, row);
      const key = toKey(date);
      const isFuture = diffDays(date, today) > 0;

      days.push({
        key,
        level: isFuture ? 0 : getDayLevel(logs[key]),
        isFuture,
      });
    }

    columns.push({ key: toKey(weekStart), days });
  }

  return columns;
}

export function getCompletionStats(
  todayKey: string,
  startDate: string | null,
  logs: Record<string, DayLog>,
  weeks = HEATMAP_WEEKS,
): { complete: number; tracked: number } {
  const today = fromKey(todayKey);

  if (Number.isNaN(today.getTime())) {
    return { complete: 0, tracked: 0 };
  }

  const currentWeekStart = getWeekStart(today);
  const windowStart = addDays(currentWeekStart, -(weeks - 1) * 7);
  const parsedStart = startDate ? fromKey(startDate) : null;
  const start =
    parsedStart && !Number.isNaN(parsedStart.getTime()) ? parsedStart : today;
  const rangeStart = diffDays(start, windowStart) > 0 ? start : windowStart;
  const tracked = Math.max(0, diffDays(today, rangeStart) + 1);
  let complete = 0;

  for (let offset = 0; offset < tracked; offset += 1) {
    const key = toKey(addDays(rangeStart, offset));

    if (getDayLevel(logs[key]) === 3) {
      complete += 1;
    }
  }

  return { complete, tracked };
}
