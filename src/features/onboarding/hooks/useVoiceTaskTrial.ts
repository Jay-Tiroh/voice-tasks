import { requestRecordingPermissionsAsync } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";

import type { TaskDraft } from "@/features/tasks";

import { MOCK_LISTENING_DURATION_MS } from "../constants/onboarding.constants";
import { voiceTaskRepository } from "../data/voice-task.repository";
import type { VoiceTrialStatus } from "../types/onboarding.types";

type TimeoutHandle = ReturnType<typeof setTimeout>;

export function useVoiceTaskTrial() {
  const [status, setStatus] = useState<VoiceTrialStatus>("idle");
  const [task, setTask] = useState<TaskDraft | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const timerRef = useRef<TimeoutHandle | null>(null);
  const runRef = useRef(0);
  const requestingRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      runRef.current += 1;
      clearTimer();
    };
  }, [clearTimer]);

  const recognize = useCallback(async (run: number, phrase?: string) => {
    setStatus("processing");

    try {
      const nextTask = await voiceTaskRepository.recognize(phrase);

      if (run !== runRef.current) {
        return;
      }

      setTask(nextTask);
      setStatus("result");
    } catch {
      if (run !== runRef.current) {
        return;
      }

      setStatus("idle");
    }
  }, []);

  const startListening = useCallback(async () => {
    if (status !== "idle" || requestingRef.current) {
      return;
    }

    requestingRef.current = true;
    const run = ++runRef.current;
    let granted = false;

    try {
      const permission = await requestRecordingPermissionsAsync();
      granted = permission.granted;
    } catch {
      granted = false;
    } finally {
      requestingRef.current = false;
    }

    if (run !== runRef.current) {
      return;
    }

    if (!granted) {
      setPermissionDenied(true);
      return;
    }

    setPermissionDenied(false);
    setTask(null);
    setStatus("listening");
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;

      if (run !== runRef.current) {
        return;
      }

      void recognize(run);
    }, MOCK_LISTENING_DURATION_MS);
  }, [status, clearTimer, recognize]);

  const stopListening = useCallback(() => {
    if (status !== "listening") {
      return;
    }

    clearTimer();
    void recognize(runRef.current);
  }, [status, clearTimer, recognize]);

  const submitTyped = useCallback(
    (phrase: string) => {
      const trimmed = phrase.trim();

      if (!trimmed || status === "processing" || status === "result") {
        return;
      }

      clearTimer();
      const run = ++runRef.current;

      setTask(null);
      void recognize(run, trimmed);
    },
    [status, clearTimer, recognize],
  );

  const reset = useCallback(() => {
    runRef.current += 1;
    clearTimer();
    setTask(null);
    setStatus("idle");
  }, [clearTimer]);

  return {
    status,
    task,
    permissionDenied,
    startListening,
    stopListening,
    submitTyped,
    reset,
  };
}
