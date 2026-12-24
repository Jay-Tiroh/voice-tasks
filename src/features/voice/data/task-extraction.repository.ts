import NetInfo from "@react-native-community/netinfo";
import {
  AppwriteException,
  ExecutionMethod,
  Functions,
} from "react-native-appwrite";

import { appwriteClient } from "@/core/appwrite";
import { ensureSessionAsync } from "@/core/auth";
import { APPWRITE_CONFIG } from "@/core/config/appwrite";

import type { VoiceDraft } from "../types/voice.types";
import {
  organizedNoteResponseSchema,
  type OrganizedTask,
} from "../validation/extraction.validation";

const EXTRACTION_TIMEOUT_MS = 15_000;
const functions = new Functions(appwriteClient);
const TIMEOUT = Symbol("timeout");

export type ExtractionFailureReason =
  "offline" | "timeout" | "rate-limited" | "invalid" | "unavailable";

export const AI_FALLBACK_NOTICES: Record<ExtractionFailureReason, string> = {
  offline: "You're offline, so tasks were parsed on this device.",
  timeout: "AI took too long, so tasks were parsed on this device.",
  "rate-limited": "AI is busy right now, so tasks were parsed on this device.",
  invalid:
    "AI couldn't read that reliably, so tasks were parsed on this device.",
  unavailable: "AI isn't available, so tasks were parsed on this device.",
};

export type OrganizedNoteResult = {
  title: string;
  organizedNote: string;
  tasks: VoiceDraft[];
  questions: string[];
};

export type VoiceTaskExtractionResult =
  | { ok: true; drafts: VoiceDraft[]; questions: string[] }
  | { ok: false; reason: ExtractionFailureReason };

export type OrganizeAiResult =
  | { ok: true; result: OrganizedNoteResult }
  | { ok: false; reason: ExtractionFailureReason };

export type OrganizeAnswer = {
  question: string;
  answer: string;
};

export type OrganizeInput = {
  text: string;
  title?: string;
  answers?: OrganizeAnswer[];
  skippedQuestions?: string[];
};

const pad = (value: number) => String(value).padStart(2, "0");

const formatLocalDateTime = (date: Date): string => {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const offsetHours = Math.floor(Math.abs(offsetMinutes) / 60);
  const offsetRemainder = Math.abs(offsetMinutes) % 60;

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${pad(offsetHours)}:${pad(offsetRemainder)}`;
};

const getTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  new Promise<T | typeof TIMEOUT>((resolve, reject) => {
    const timer = setTimeout(() => resolve(TIMEOUT), ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });

const isRateLimitError = (error: unknown): boolean =>
  error instanceof AppwriteException
    ? error.code === 429
    : typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === 429;

export async function isOnlineAsync(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();

    return state.isConnected !== false && state.isInternetReachable !== false;
  } catch {
    return true;
  }
}

const toVoiceDraft = (task: OrganizedTask): VoiceDraft | null => {
  const title = task.title.trim();

  if (!title) {
    return null;
  }

  let dueAt: string | null = null;

  if (task.date) {
    const [year, month, day] = task.date.split("-").map(Number);
    const dueDate = new Date(year, month - 1, day);

    if (Number.isNaN(dueDate.getTime())) {
      return null;
    }

    dueDate.setHours(0, 0, 0, 0);
    dueAt = dueDate.toISOString();
  }

  return {
    title,
    dueAt,
    hasTime: false,
  };
};

const failureForStatus = (status: number): ExtractionFailureReason => {
  if (status === 429) {
    return "rate-limited";
  }

  if (status === 400 || status === 413 || status === 422 || status === 502) {
    return "invalid";
  }

  return "unavailable";
};

const cleanAnswers = (answers: OrganizeAnswer[] | undefined) =>
  (answers ?? [])
    .map((item) => ({
      question: item.question.trim(),
      answer: item.answer.trim(),
    }))
    .filter((item) => item.question.length > 0 && item.answer.length > 0);

const cleanSkippedQuestions = (questions: string[] | undefined) =>
  (questions ?? [])
    .map((question) => question.trim())
    .filter((question) => question.length > 0);

export async function organizeWithAiAsync(
  input: OrganizeInput,
  now = new Date(),
): Promise<OrganizeAiResult> {
  if (!(await isOnlineAsync())) {
    return { ok: false, reason: "offline" };
  }

  try {
    await ensureSessionAsync();
  } catch (error) {
    return {
      ok: false,
      reason: isRateLimitError(error) ? "rate-limited" : "unavailable",
    };
  }

  let execution;

  try {
    const pending = functions.createExecution({
      functionId: APPWRITE_CONFIG.parseTasksFunctionId,
      body: JSON.stringify({
        text: input.text,
        title: input.title,
        currentDateTime: formatLocalDateTime(now),
        timezone: getTimeZone(),
        answers: cleanAnswers(input.answers),
        skippedQuestions: cleanSkippedQuestions(input.skippedQuestions),
      }),
      async: false,
      method: ExecutionMethod.POST,
    });

    const result = await withTimeout(pending, EXTRACTION_TIMEOUT_MS);

    if (result === TIMEOUT) {
      return { ok: false, reason: "timeout" };
    }

    execution = result;
  } catch (error) {
    return {
      ok: false,
      reason: isRateLimitError(error) ? "rate-limited" : "unavailable",
    };
  }

  if (execution.responseStatusCode !== 200) {
    return {
      ok: false,
      reason: failureForStatus(execution.responseStatusCode),
    };
  }

  if (execution.status !== "completed") {
    return { ok: false, reason: "unavailable" };
  }

  let parsedBody: unknown;

  try {
    parsedBody = JSON.parse(execution.responseBody) as unknown;
  } catch {
    return { ok: false, reason: "invalid" };
  }

  const validated = organizedNoteResponseSchema.safeParse(parsedBody);

  if (!validated.success) {
    return { ok: false, reason: "invalid" };
  }

  const tasks: VoiceDraft[] = [];

  for (const task of validated.data.tasks) {
    const draft = toVoiceDraft(task);

    if (!draft) {
      return { ok: false, reason: "invalid" };
    }

    tasks.push(draft);
  }

  return {
    ok: true,
    result: {
      title: validated.data.title,
      organizedNote: validated.data.organizedNote,
      tasks,
      questions: validated.data.questions,
    },
  };
}

export async function extractTasksWithAiAsync(
  transcript: string,
  now = new Date(),
): Promise<VoiceTaskExtractionResult> {
  const result = await organizeWithAiAsync({ text: transcript }, now);

  if (!result.ok) {
    return result;
  }

  return {
    ok: true,
    drafts: result.result.tasks,
    questions: result.result.questions,
  };
}
