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
  extractedTasksSchema,
  type ExtractedTask,
} from "../validation/extraction.validation";

const EXTRACTION_TIMEOUT_MS = 15_000;
const functions = new Functions(appwriteClient);
const TIMEOUT = Symbol("timeout");

export type ExtractionFailureReason =
  | "offline"
  | "timeout"
  | "rate-limited"
  | "invalid"
  | "unavailable";

export type VoiceTaskExtractionResult =
  | { ok: true; drafts: VoiceDraft[] }
  | { ok: false; reason: ExtractionFailureReason };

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

const toVoiceDraft = (task: ExtractedTask): VoiceDraft | null => {
  const title = task.title.trim();

  if (!title) {
    return null;
  }

  let dueAt: string | null = null;
  let hasTime = false;

  if (task.date) {
    const [year, month, day] = task.date.split("-").map(Number);
    const dueDate = new Date(year, month - 1, day);

    if (Number.isNaN(dueDate.getTime())) {
      return null;
    }

    if (task.time) {
      const [hour, minute] = task.time.split(":").map(Number);

      dueDate.setHours(hour, minute, 0, 0);
      hasTime = true;
    } else {
      dueDate.setHours(0, 0, 0, 0);
    }

    dueAt = dueDate.toISOString();
  }

  return {
    title,
    dueAt,
    hasTime,
    priority: task.priority ?? undefined,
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

export async function extractTasksWithAiAsync(
  transcript: string,
  now = new Date(),
): Promise<VoiceTaskExtractionResult> {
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
        transcript,
        currentDateTime: formatLocalDateTime(now),
        timezone: getTimeZone(),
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

  const validated = extractedTasksSchema.safeParse(parsedBody);

  if (!validated.success) {
    return { ok: false, reason: "invalid" };
  }

  const drafts: VoiceDraft[] = [];

  for (const task of validated.data) {
    const draft = toVoiceDraft(task);

    if (!draft) {
      return { ok: false, reason: "invalid" };
    }

    drafts.push(draft);
  }

  return { ok: true, drafts };
}
