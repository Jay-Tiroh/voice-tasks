import { useEffect, useState } from "react";
import { AppState } from "react-native";

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function toKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isDateKey(value: string): boolean {
  const match = DATE_KEY_PATTERN.exec(value);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function fromKey(key: string): Date {
  if (!isDateKey(key)) {
    return new Date(Number.NaN);
  }

  const match = DATE_KEY_PATTERN.exec(key);

  if (!match) {
    return new Date(Number.NaN);
  }

  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

const toUtcDay = (date: Date) =>
  Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());

/**
 * Whole local calendar days from `b` to `a`.
 */
export function diffDays(a: Date, b: Date): number {
  return Math.round((toUtcDay(a) - toUtcDay(b)) / DAY_MS);
}

export function useTodayKey(): string {
  const [todayKey, setTodayKey] = useState(() => toKey(new Date()));

  useEffect(() => {
    let midnightTimer: ReturnType<typeof setTimeout> | null = null;

    const refresh = () => {
      const nextKey = toKey(new Date());

      setTodayKey((current) => (current === nextKey ? current : nextKey));
    };

    const clearMidnightTimer = () => {
      if (midnightTimer !== null) {
        clearTimeout(midnightTimer);
        midnightTimer = null;
      }
    };

    const scheduleMidnightRefresh = () => {
      clearMidnightTimer();

      const current = new Date();
      const nextMidnight = new Date(
        current.getFullYear(),
        current.getMonth(),
        current.getDate() + 1,
        0,
        0,
        0,
        0,
      );

      midnightTimer = setTimeout(
        () => {
          refresh();
          scheduleMidnightRefresh();
        },
        Math.max(0, nextMidnight.getTime() - current.getTime()),
      );
    };

    scheduleMidnightRefresh();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
        scheduleMidnightRefresh();
      }
    });

    return () => {
      clearMidnightTimer();
      subscription.remove();
    };
  }, []);

  return todayKey;
}
