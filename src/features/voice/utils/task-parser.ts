import { parse } from "chrono-node";

import type { VoiceDraft } from "../types/voice.types";

type DateRange = {
  index: number;
  length: number;
};

const removeRanges = (text: string, ranges: DateRange[]): string => {
  let next = text;
  const sorted = ranges
    .filter((range) => range.index >= 0 && range.length > 0)
    .sort((a, b) => b.index - a.index);

  for (const range of sorted) {
    const end = range.index + range.length;

    if (range.index >= next.length || end > next.length) {
      continue;
    }

    next = `${next.slice(0, range.index)} ${next.slice(end)}`;
  }

  return next;
};

const cleanTitle = (text: string): string => {
  let next = text.replace(/\s+/g, " ").trim();

  next = next.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, "");
  next = next.replace(/\s+(?:at|on|by|from)$/i, "");
  next = next.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, "");

  return next.trim();
};

export function parseTaskPhrase(
  phrase: string,
  now = new Date(),
): VoiceDraft {
  const trimmed = phrase.trim();

  if (!trimmed) {
    return { title: "New task", dueAt: null, hasTime: false };
  }

  const results = parse(trimmed, now, { forwardDate: true });

  if (results.length === 0) {
    return { title: trimmed, dueAt: null, hasTime: false };
  }

  const [primary] = results;
  const title = cleanTitle(
    removeRanges(
      trimmed,
      results.map((result) => ({
        index: result.index,
        length: result.text.length,
      })),
    ),
  );

  const hasTime = primary.start.isCertain("hour");
  const dueDate = new Date(primary.start.date());

  if (Number.isNaN(dueDate.getTime())) {
    return { title: title || "New task", dueAt: null, hasTime: false };
  }

  if (!hasTime) {
    dueDate.setHours(0, 0, 0, 0);
  } else {
    const hasMeridiem = /\b(a\.?m|p\.?m)\b/i.test(primary.text);
    const hour = dueDate.getHours();

    // "at 5" without am/pm reads as 5:00 PM for typical afternoon/evening tasks.
    if (!hasMeridiem && hour >= 1 && hour <= 6) {
      dueDate.setHours(hour + 12, dueDate.getMinutes(), 0, 0);
    }

    dueDate.setSeconds(0, 0);
  }

  return {
    title: title || "New task",
    dueAt: dueDate.toISOString(),
    hasTime,
  };
}
