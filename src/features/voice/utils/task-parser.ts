import { parse } from "chrono-node";

import type { VoiceDraft } from "../types/voice.types";

type TextRange = {
  index: number;
  length: number;
};

type NormalizedText = {
  text: string;
  ranges: TextRange[];
};

type ParsedSegment = {
  draft: VoiceDraft;
  explicitDate: Date | null;
};

const NEXT_WEEK_WEEKDAY =
  /\bnext\s+week\s+(?:on\s+)?(monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)\b/gi;

const SEQUENCE_CONNECTOR =
  /\b(?:and\s+then|and\s+after\s+that|and\s+also|after\s+that|then|also)\b/gi;

const CONDITIONAL_CONNECTOR = /,\s*and\b|,\s*|\band\b/gi;

const SENTENCE_BREAK = /[!?;]+|\.(?=\s|$)|[\r\n]+/;

const ACTION_VERBS = new Set([
  "add",
  "answer",
  "apply",
  "arrange",
  "ask",
  "attend",
  "backup",
  "bake",
  "begin",
  "book",
  "bring",
  "build",
  "buy",
  "call",
  "cancel",
  "change",
  "charge",
  "check",
  "clean",
  "collect",
  "come",
  "complete",
  "confirm",
  "contact",
  "cook",
  "copy",
  "create",
  "deliver",
  "delete",
  "discuss",
  "do",
  "donate",
  "download",
  "draft",
  "drop",
  "edit",
  "email",
  "empty",
  "exercise",
  "explain",
  "feed",
  "file",
  "finish",
  "fix",
  "fold",
  "follow",
  "get",
  "give",
  "go",
  "grab",
  "help",
  "invite",
  "iron",
  "join",
  "learn",
  "leave",
  "mail",
  "make",
  "meet",
  "merge",
  "message",
  "move",
  "order",
  "organise",
  "organize",
  "pack",
  "pay",
  "phone",
  "pick",
  "plan",
  "post",
  "practice",
  "practise",
  "prepare",
  "print",
  "purchase",
  "push",
  "read",
  "register",
  "remind",
  "remove",
  "renew",
  "repair",
  "reply",
  "reserve",
  "respond",
  "return",
  "review",
  "revise",
  "ring",
  "run",
  "save",
  "scan",
  "schedule",
  "send",
  "share",
  "ship",
  "show",
  "start",
  "stop",
  "study",
  "submit",
  "take",
  "talk",
  "tell",
  "test",
  "text",
  "transfer",
  "type",
  "unpack",
  "update",
  "upload",
  "verify",
  "visit",
  "walk",
  "wash",
  "water",
  "work",
  "write",
  "bought",
  "sent",
  "wrote",
  "made",
  "did",
  "went",
  "took",
  "gave",
  "got",
  "brought",
  "ran",
]);

const LEADING_FILLER_WORDS = new Set([
  "a",
  "afternoon",
  "am",
  "an",
  "and",
  "at",
  "by",
  "can",
  "coming",
  "day",
  "days",
  "evening",
  "for",
  "friday",
  "fri",
  "have",
  "has",
  "i",
  "in",
  "midnight",
  "monday",
  "mon",
  "month",
  "months",
  "morning",
  "must",
  "need",
  "needs",
  "noon",
  "on",
  "pm",
  "please",
  "saturday",
  "sat",
  "shall",
  "should",
  "sunday",
  "sun",
  "thursday",
  "thurs",
  "thur",
  "thu",
  "today",
  "tomorrow",
  "tonight",
  "tuesday",
  "tues",
  "tue",
  "to",
  "want",
  "wants",
  "wednesday",
  "wed",
  "week",
  "weeks",
  "will",
  "yesterday",
  "you",
  "we",
  "year",
  "years",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
]);

const hasActionVerb = (word: string): boolean => {
  if (ACTION_VERBS.has(word)) {
    return true;
  }

  const candidates: string[] = [];

  if (word.endsWith("ing") && word.length > 4) {
    candidates.push(word.slice(0, -3));
  }

  if (word.endsWith("ed") && word.length > 3) {
    candidates.push(word.slice(0, -2));
  }

  if (word.endsWith("es") && word.length > 4) {
    candidates.push(word.slice(0, -2));
  }

  if (word.endsWith("s") && word.length > 3) {
    candidates.push(word.slice(0, -1));
  }

  return candidates.some((candidate) => {
    if (ACTION_VERBS.has(candidate)) {
      return true;
    }

    const last = candidate.at(-1);
    const previous = candidate.at(-2);

    return (
      last !== undefined &&
      last === previous &&
      ACTION_VERBS.has(candidate.slice(0, -1))
    );
  });
};

const mergeRanges = (text: string, ranges: TextRange[]): TextRange[] => {
  const valid = ranges
    .map((range) => ({
      index: Math.max(0, range.index),
      length: Math.max(0, range.length),
    }))
    .filter(
      (range) =>
        range.length > 0 &&
        range.index < text.length &&
        range.index + range.length <= text.length,
    )
    .sort((a, b) => a.index - b.index);

  const merged: TextRange[] = [];

  for (const range of valid) {
    const previous = merged.at(-1);

    if (previous && range.index <= previous.index + previous.length) {
      const end = Math.max(
        previous.index + previous.length,
        range.index + range.length,
      );

      previous.length = end - previous.index;
      continue;
    }

    merged.push({ ...range });
  }

  return merged;
};

const removeRanges = (text: string, ranges: TextRange[]): string => {
  const merged = mergeRanges(text, ranges);

  if (merged.length === 0) {
    return text;
  }

  let next = "";
  let cursor = 0;

  for (const range of merged) {
    next += `${text.slice(cursor, range.index)} `;
    cursor = range.index + range.length;
  }

  next += text.slice(cursor);

  return next;
};

const cleanTitle = (text: string): string => {
  let next = text.replace(/\s+/g, " ").trim();

  next = next.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, "");
  next = next.replace(/\s+(?:at|on|by|from)$/i, "");
  next = next.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, "");

  return next.trim();
};

const normalizeWeekPhrases = (input: string): NormalizedText => {
  const ranges: TextRange[] = [];
  const regex = new RegExp(NEXT_WEEK_WEEKDAY.source, "gi");
  let text = "";
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    const [full, weekday] = match;
    const replacement = `${weekday} next week`;

    // Keep the replacement the same length so chrono indices still map to the
    // original transcript when the date phrase is removed from the title.
    const padded = replacement.padEnd(full.length, " ");

    text += input.slice(cursor, match.index) + padded;
    cursor = match.index + full.length;
    ranges.push({ index: match.index, length: full.length });
  }

  if (cursor === 0) {
    return { text: input, ranges };
  }

  text += input.slice(cursor);

  return { text, ranges };
};

const startsNewAction = (text: string): boolean => {
  const words = text.toLowerCase().match(/[a-z']+/g);

  if (!words) {
    return false;
  }

  let index = 0;

  while (index < words.length && LEADING_FILLER_WORDS.has(words[index])) {
    index += 1;
  }

  const candidate = words[index];

  return candidate !== undefined && hasActionVerb(candidate);
};

const splitSequenceConnectors = (text: string): string[] => {
  const regex = new RegExp(SEQUENCE_CONNECTOR.source, "gi");
  const parts: string[] = [];
  let start = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const before = text.slice(start, match.index).trim();

    if (before) {
      parts.push(before);
    }

    start = match.index + match[0].length;
  }

  const tail = text.slice(start).trim();

  if (tail) {
    parts.push(tail);
  }

  return parts;
};

const splitConditionalConnectors = (text: string): string[] => {
  const regex = new RegExp(CONDITIONAL_CONNECTOR.source, "gi");
  const parts: string[] = [];
  let start = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    const after = text.slice(match.index + match[0].length);

    if (!startsNewAction(after)) {
      continue;
    }

    const before = text.slice(start, match.index).trim();

    if (before) {
      parts.push(before);
    }

    start = match.index + match[0].length;
  }

  const tail = text.slice(start).trim();

  if (tail) {
    parts.push(tail);
  }

  return parts;
};

const splitTaskSegments = (transcript: string): string[] => {
  const sentences = transcript
    .split(SENTENCE_BREAK)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const segments: string[] = [];

  for (const sentence of sentences) {
    for (const chunk of splitSequenceConnectors(sentence)) {
      segments.push(...splitConditionalConnectors(chunk));
    }
  }

  return segments
    .map((segment) =>
      segment.replace(/^[\s,.;:!?-]+|[\s,.;:!?-]+$/g, "").trim(),
    )
    .filter(Boolean);
};

const startOfLocalDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const parseSegment = (
  segment: string,
  now: Date,
  inheritedDate: Date | null,
): ParsedSegment | null => {
  const trimmed = segment.trim();

  if (!trimmed) {
    return null;
  }

  const { text: normalized, ranges: weekRanges } =
    normalizeWeekPhrases(trimmed);
  const results = parse(normalized, now, { forwardDate: true });

  if (results.length === 0) {
    const title = cleanTitle(trimmed) || "New task";

    if (inheritedDate) {
      return {
        draft: {
          title,
          dueAt: startOfLocalDay(inheritedDate).toISOString(),
          hasTime: false,
        },
        explicitDate: null,
      };
    }

    return {
      draft: { title, dueAt: null, hasTime: false },
      explicitDate: null,
    };
  }

  const hasDateCertainty = (result: (typeof results)[number]): boolean =>
    result.start.isCertain("day") ||
    result.start.isCertain("weekday") ||
    result.start.isCertain("month") ||
    result.start.isCertain("year");
  const dateResult = results.find(hasDateCertainty) ?? results[0];
  const timeResult = results.find((result) => result.start.isCertain("hour"));
  const hasTime = timeResult !== undefined;
  const hasExplicitDate = hasDateCertainty(dateResult);
  const title =
    cleanTitle(
      removeRanges(trimmed, [
        ...results.map((result) => ({
          index: result.index,
          length: result.text.length,
        })),
        ...weekRanges,
      ]),
    ) || "New task";
  const rawDate = new Date(dateResult.start.date());

  if (Number.isNaN(rawDate.getTime())) {
    return {
      draft: { title, dueAt: null, hasTime: false },
      explicitDate: null,
    };
  }

  let dueDate = new Date(rawDate.getTime());

  if (!hasTime || !timeResult) {
    dueDate.setHours(0, 0, 0, 0);
  } else {
    const timeDate = new Date(timeResult.start.date());

    dueDate.setHours(timeDate.getHours(), timeDate.getMinutes(), 0, 0);
    const hasMeridiem = /\b(a\.?m|p\.?m)\b/i.test(timeResult.text);
    const hour = dueDate.getHours();

    // "at 5" without am/pm reads as 5:00 PM for typical afternoon/evening tasks.
    if (!hasMeridiem && hour >= 1 && hour <= 6) {
      dueDate.setHours(hour + 12, dueDate.getMinutes(), 0, 0);
    }

    dueDate.setSeconds(0, 0);
  }

  if (!hasExplicitDate && inheritedDate) {
    dueDate = new Date(
      inheritedDate.getFullYear(),
      inheritedDate.getMonth(),
      inheritedDate.getDate(),
      dueDate.getHours(),
      dueDate.getMinutes(),
      0,
      0,
    );
  }

  return {
    draft: {
      title,
      dueAt: dueDate.toISOString(),
      hasTime,
    },
    explicitDate: hasExplicitDate ? startOfLocalDay(dueDate) : null,
  };
};

export function parseTaskPhrases(
  transcript: string,
  now = new Date(),
): VoiceDraft[] {
  const trimmed = transcript.trim();

  if (!trimmed) {
    return [];
  }

  const segments = splitTaskSegments(trimmed);

  if (segments.length === 0) {
    return [
      {
        title: cleanTitle(trimmed) || "New task",
        dueAt: null,
        hasTime: false,
      },
    ];
  }

  const drafts: VoiceDraft[] = [];
  let inheritedDate: Date | null = null;

  for (const segment of segments) {
    const parsed = parseSegment(segment, now, inheritedDate);

    if (!parsed) {
      continue;
    }

    drafts.push(parsed.draft);

    if (parsed.explicitDate) {
      inheritedDate = parsed.explicitDate;
    }
  }

  return drafts;
}

export function parseTaskPhrase(phrase: string, now = new Date()): VoiceDraft {
  const trimmed = phrase.trim();

  if (!trimmed) {
    return { title: "New task", dueAt: null, hasTime: false };
  }

  const [first] = parseTaskPhrases(trimmed, now);

  return first ?? { title: trimmed, dueAt: null, hasTime: false };
}
