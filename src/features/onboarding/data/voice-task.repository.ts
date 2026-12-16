import { parse } from "chrono-node";

import type { TaskDraft } from "@/features/tasks";

import {
  MOCK_PROCESSING_DELAY_MS,
  SUGGESTED_PHRASE,
} from "../constants/onboarding.constants";

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

const parseTaskPhrase = (phrase: string): TaskDraft => {
  const trimmed = phrase.trim();
  const now = new Date();
  const [result] = parse(trimmed, now, { forwardDate: true });

  if (!result) {
    return {
      title: trimmed || "New task",
      dueAt: new Date(now.getTime() + 60 * 60 * 1000).toISOString(),
      hasTime: true,
    };
  }

  let dueDate = result.start.date();
  const hasMeridiem = /\b(a\.?m|p\.?m)\b/i.test(result.text);
  const hours = dueDate.getHours();

  // "at 5" without am/pm reads as 5:00 PM for typical evening/afternoon tasks.
  if (!hasMeridiem && hours >= 1 && hours <= 6) {
    dueDate = new Date(dueDate.getTime() + 12 * 60 * 60 * 1000);
  }

  const title = `${trimmed.slice(0, result.index)} ${trimmed.slice(
    result.index + result.text.length,
  )}`
    .replace(/\s+/g, " ")
    .replace(/^[\s,.;:-]+|[\s,.;:-]+$/g, "")
    .trim();

  return {
    title: title || "New task",
    dueAt: dueDate.toISOString(),
    hasTime: true,
  };
};

export type VoiceTaskRepository = {
  recognize: (phrase?: string) => Promise<TaskDraft>;
};

/**
 * Mock transcription and parsing. Swap this implementation for real speech
 * recognition and task parsing without changing the onboarding UI.
 */
export const voiceTaskRepository: VoiceTaskRepository = {
  recognize: async (phrase) => {
    await wait(MOCK_PROCESSING_DELAY_MS);

    const transcript = phrase?.trim() || SUGGESTED_PHRASE;

    return parseTaskPhrase(transcript);
  },
};
