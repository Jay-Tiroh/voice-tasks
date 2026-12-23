import type {
  ExpoSpeechRecognitionErrorCode,
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionResultEvent,
} from "expo-speech-recognition";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { aiConsentRepository } from "../data/ai-consent.repository";
import {
  extractTasksWithAiAsync,
  isOnlineAsync,
  type ExtractionFailureReason,
} from "../data/task-extraction.repository";
import type {
  VoiceCaptureIssue,
  VoiceCaptureStatus,
  VoiceDraft,
} from "../types/voice.types";
import { loadSpeechRecognition } from "../utils/speech-recognition";
import { parseTaskPhrases } from "../utils/task-parser";
import { mapSpeechError } from "../utils/voice-issues";
import { pickOnDeviceEnglishLocale } from "../utils/voice-locale";

type VoiceCaptureState = {
  status: VoiceCaptureStatus;
  transcript: string;
  drafts: VoiceDraft[];
  issue: VoiceCaptureIssue | null;
  notice: string | null;
  aiNotice: boolean;
  locale: string | null;
  localeFallback: boolean;
  restartPaused: boolean;
};

const INITIAL_STATE: VoiceCaptureState = {
  status: "idle",
  transcript: "",
  drafts: [],
  issue: null,
  notice: null,
  aiNotice: false,
  locale: null,
  localeFallback: false,
  restartPaused: false,
};

const RESTART_DELAY_MS = 250;
const STOP_FINAL_TIMEOUT_MS = 1500;
const MAX_SILENT_RESTARTS = 3;
const MAX_TOTAL_RESTARTS = 8;
const ANDROID_COMPLETE_SILENCE_MS = 60_000;
const ANDROID_POSSIBLE_COMPLETE_SILENCE_MS = 10_000;

const GAVE_UP_NOTICE =
  "Speech recognition stopped. Tap the mic to resume, or Stop to use what you've said.";

const AI_TRANSCRIPT_NOTICE =
  "Transcripts are sent to Google Gemini for AI task extraction. Audio stays on this device.";

const FALLBACK_NOTICES: Record<ExtractionFailureReason, string> = {
  offline: "You're offline, so tasks were parsed on this device.",
  timeout: "AI extraction took too long, so tasks were parsed on this device.",
  "rate-limited":
    "AI extraction is busy right now, so tasks were parsed on this device.",
  invalid:
    "AI couldn't read that reliably, so tasks were parsed on this device.",
  unavailable:
    "AI extraction isn't available, so tasks were parsed on this device.",
};

const NON_RETRYABLE_ERRORS = new Set<ExpoSpeechRecognitionErrorCode>([
  "not-allowed",
  "service-not-allowed",
  "language-not-supported",
]);

const normalizeSpeechText = (text: string): string =>
  text.replace(/\s+/g, " ").trim();

const combineTranscript = (base: string, next: string): string => {
  const previous = normalizeSpeechText(base);
  const addition = normalizeSpeechText(next);

  if (!previous) {
    return addition;
  }

  if (!addition) {
    return previous;
  }

  // Some platforms return the full transcript on every result instead of just
  // the latest segment. Avoid duplicating that already accumulated prefix.
  if (addition.toLowerCase().startsWith(previous.toLowerCase())) {
    return addition;
  }

  return `${previous} ${addition}`;
};

const supportsContinuousRecognition = (): boolean => {
  if (Platform.OS !== "android") {
    return true;
  }

  return typeof Platform.Version === "number" && Platform.Version >= 33;
};

export type UseVoiceCaptureOptions = {
  transcribeOnly?: boolean;
  onTranscript?: (transcript: string) => void;
};

export function useVoiceCapture(options: UseVoiceCaptureOptions = {}) {
  const transcribeOnly = options.transcribeOnly ?? false;
  const onTranscriptRef = useRef(options.onTranscript);
  const [state, setState] = useState<VoiceCaptureState>(INITIAL_STATE);
  const stateRef = useRef<VoiceCaptureState>(INITIAL_STATE);
  const runRef = useRef(0);
  const sessionActiveRef = useRef(false);
  const userStoppingRef = useRef(false);
  const nativeActiveRef = useRef(false);
  const restartPausedRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedTranscriptRef = useRef("");
  const interimTranscriptRef = useRef("");
  const transcriptRef = useRef("");
  const extractionTokenRef = useRef(0);
  const restartCountRef = useRef(0);
  const silentRestartCountRef = useRef(0);
  const speechSinceRestartRef = useRef(false);
  const localeRef = useRef<string | null>(null);
  const scheduleRestartRef = useRef<(failureIssue?: VoiceCaptureIssue) => void>(
    () => {},
  );
  const finalizeSessionRef = useRef<() => void>(() => {});

  useEffect(() => {
    onTranscriptRef.current = options.onTranscript;
  }, [options.onTranscript]);

  const updateState = useCallback(
    (updater: (previous: VoiceCaptureState) => VoiceCaptureState) => {
      const next = updater(stateRef.current);

      stateRef.current = next;
      setState(next);
    },
    [],
  );

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const clearStopTimer = useCallback(() => {
    if (stopTimerRef.current !== null) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    clearRestartTimer();
    clearStopTimer();
  }, [clearRestartTimer, clearStopTimer]);

  const abortNative = useCallback(() => {
    const wasActive = nativeActiveRef.current;

    nativeActiveRef.current = false;

    if (!wasActive) {
      return;
    }

    const library = loadSpeechRecognition();

    try {
      library?.ExpoSpeechRecognitionModule.abort();
    } catch {
      // The native recognizer may already be inactive.
    }
  }, []);

  const commitInterim = useCallback((): string => {
    const interim = interimTranscriptRef.current;

    if (!interim) {
      return finishedTranscriptRef.current;
    }

    finishedTranscriptRef.current = combineTranscript(
      finishedTranscriptRef.current,
      interim,
    );
    interimTranscriptRef.current = "";

    return finishedTranscriptRef.current;
  }, []);

  const commitInterimToState = useCallback((): string => {
    const displayed = normalizeSpeechText(commitInterim());

    if (displayed !== transcriptRef.current) {
      transcriptRef.current = displayed;
      updateState((previous) =>
        previous.status === "listening" || previous.status === "processing"
          ? { ...previous, transcript: displayed }
          : previous,
      );
    }

    return displayed;
  }, [commitInterim, updateState]);

  const settleWithIssue = useCallback(
    (issue: VoiceCaptureIssue) => {
      clearTimers();
      extractionTokenRef.current += 1;
      sessionActiveRef.current = false;
      userStoppingRef.current = false;
      restartPausedRef.current = false;
      abortNative();
      updateState(() => ({
        ...INITIAL_STATE,
        status: "idle",
        issue,
      }));
    },
    [abortNative, clearTimers, updateState],
  );

  const finalizeSession = useCallback(async () => {
    clearTimers();
    sessionActiveRef.current = false;
    userStoppingRef.current = false;
    restartPausedRef.current = false;
    const displayed = commitInterimToState();

    abortNative();

    if (!displayed) {
      settleWithIssue({ kind: "no-speech" });
      return;
    }

    const run = runRef.current;
    const extractionId = ++extractionTokenRef.current;

    transcriptRef.current = displayed;
    updateState((previous) => ({
      ...previous,
      status: "processing",
      transcript: displayed,
      drafts: [],
      issue: null,
      notice: null,
      restartPaused: false,
    }));

    if (transcribeOnly) {
      const onTranscript = onTranscriptRef.current;

      updateState(() => ({ ...INITIAL_STATE, transcript: displayed }));
      onTranscript?.(displayed);
      return;
    }

    const isCurrent = () =>
      run === runRef.current && extractionId === extractionTokenRef.current;
    const finishWithLocalDrafts = (reason: ExtractionFailureReason) => {
      if (!isCurrent()) {
        return;
      }

      updateState((previous) => ({
        ...previous,
        status: "draft",
        transcript: displayed,
        drafts: parseTaskPhrases(displayed),
        issue: null,
        notice: FALLBACK_NOTICES[reason],
        restartPaused: false,
      }));
    };

    if (!(await isOnlineAsync())) {
      finishWithLocalDrafts("offline");
      return;
    }

    if (!isCurrent()) {
      return;
    }

    if (!aiConsentRepository.hasShownNotice()) {
      aiConsentRepository.markNoticeShown();
      updateState((previous) => ({
        ...previous,
        aiNotice: true,
      }));
    }

    const result = await extractTasksWithAiAsync(displayed, new Date());

    if (!isCurrent()) {
      return;
    }

    if (!result.ok) {
      finishWithLocalDrafts(result.reason);
      return;
    }

    updateState((previous) => ({
      ...previous,
      status: "draft",
      transcript: displayed,
      drafts: result.drafts,
      issue: null,
      notice: null,
      restartPaused: false,
    }));
  }, [
    abortNative,
    clearTimers,
    commitInterimToState,
    settleWithIssue,
    transcribeOnly,
    updateState,
  ]);

  const giveUp = useCallback(
    (failureIssue?: VoiceCaptureIssue) => {
      clearTimers();
      const displayed = commitInterimToState();

      abortNative();

      if (!displayed) {
        settleWithIssue(failureIssue ?? { kind: "no-speech" });
        return;
      }

      restartPausedRef.current = true;
      transcriptRef.current = displayed;
      updateState((previous) => ({
        ...previous,
        status: "listening",
        transcript: displayed,
        issue: null,
        notice: GAVE_UP_NOTICE,
        restartPaused: true,
      }));
    },
    [
      abortNative,
      clearTimers,
      commitInterimToState,
      settleWithIssue,
      updateState,
    ],
  );

  const attemptStart = useCallback((locale: string): boolean => {
    const library = loadSpeechRecognition();

    if (!library) {
      return false;
    }

    const speech = library.ExpoSpeechRecognitionModule;

    nativeActiveRef.current = true;

    try {
      speech.start({
        lang: locale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: supportsContinuousRecognition(),
        requiresOnDeviceRecognition: true,
        androidIntentOptions:
          Platform.OS === "android"
            ? {
                EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS:
                  ANDROID_COMPLETE_SILENCE_MS,
                EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS:
                  ANDROID_POSSIBLE_COMPLETE_SILENCE_MS,
              }
            : undefined,
        recordingOptions: { persist: false },
      });

      return true;
    } catch {
      nativeActiveRef.current = false;
      return false;
    }
  }, []);

  const scheduleRestart = useCallback(
    (failureIssue?: VoiceCaptureIssue) => {
      if (
        !sessionActiveRef.current ||
        userStoppingRef.current ||
        restartPausedRef.current ||
        restartTimerRef.current !== null
      ) {
        return;
      }

      commitInterimToState();

      restartCountRef.current += 1;

      if (speechSinceRestartRef.current) {
        silentRestartCountRef.current = 0;
      } else {
        silentRestartCountRef.current += 1;
      }

      speechSinceRestartRef.current = false;

      if (
        restartCountRef.current > MAX_TOTAL_RESTARTS ||
        silentRestartCountRef.current > MAX_SILENT_RESTARTS
      ) {
        giveUp(failureIssue);
        return;
      }

      const run = runRef.current;
      const locale = localeRef.current;

      if (!locale) {
        giveUp(failureIssue);
        return;
      }

      restartTimerRef.current = setTimeout(() => {
        restartTimerRef.current = null;

        if (
          run !== runRef.current ||
          !sessionActiveRef.current ||
          userStoppingRef.current ||
          restartPausedRef.current
        ) {
          return;
        }

        if (!attemptStart(locale)) {
          scheduleRestartRef.current({
            kind: "error",
            message:
              "Couldn't restart speech recognition. Try again, or type instead.",
          });
        }
      }, RESTART_DELAY_MS);
    },
    [attemptStart, commitInterimToState, giveUp],
  );

  useEffect(() => {
    scheduleRestartRef.current = scheduleRestart;
    finalizeSessionRef.current = () => {
      void finalizeSession();
    };
  }, [finalizeSession, scheduleRestart]);

  const resumeListening = useCallback(() => {
    const locale = localeRef.current;

    if (
      stateRef.current.status !== "listening" ||
      !sessionActiveRef.current ||
      !restartPausedRef.current ||
      !locale
    ) {
      return;
    }

    restartPausedRef.current = false;
    restartCountRef.current = 0;
    silentRestartCountRef.current = 0;
    speechSinceRestartRef.current = false;

    updateState((previous) => ({
      ...previous,
      notice: null,
      restartPaused: false,
    }));

    if (!attemptStart(locale)) {
      scheduleRestartRef.current({
        kind: "error",
        message:
          "Couldn't restart speech recognition. Try again, or type instead.",
      });
    }
  }, [attemptStart, updateState]);

  useEffect(() => {
    const library = loadSpeechRecognition();

    if (!library) {
      return;
    }

    const speech = library.ExpoSpeechRecognitionModule;

    const handleResult = (event: ExpoSpeechRecognitionResultEvent) => {
      if (!sessionActiveRef.current) {
        return;
      }

      const result = normalizeSpeechText(event.results[0]?.transcript ?? "");

      if (!result) {
        return;
      }

      speechSinceRestartRef.current = true;
      silentRestartCountRef.current = 0;

      if (event.isFinal) {
        finishedTranscriptRef.current = combineTranscript(
          finishedTranscriptRef.current,
          result,
        );
        interimTranscriptRef.current = "";

        const displayed = finishedTranscriptRef.current;

        transcriptRef.current = displayed;
        updateState((previous) =>
          previous.status === "listening" || previous.status === "processing"
            ? { ...previous, transcript: displayed }
            : previous,
        );

        if (userStoppingRef.current) {
          finalizeSessionRef.current();
        }

        return;
      }

      interimTranscriptRef.current = result;

      const displayed = combineTranscript(
        finishedTranscriptRef.current,
        result,
      );

      transcriptRef.current = displayed;
      updateState((previous) =>
        previous.status === "listening" || previous.status === "processing"
          ? { ...previous, transcript: displayed }
          : previous,
      );
    };

    const handleError = (event: ExpoSpeechRecognitionErrorEvent) => {
      if (!sessionActiveRef.current || restartPausedRef.current) {
        return;
      }

      nativeActiveRef.current = false;

      if (userStoppingRef.current) {
        finalizeSessionRef.current();
        return;
      }

      const hasTranscript = () =>
        normalizeSpeechText(commitInterim()).length > 0;

      if (event.error === "not-allowed") {
        const issue: VoiceCaptureIssue = {
          kind: "permission-denied",
          canAskAgain: true,
        };

        if (hasTranscript()) {
          giveUp(issue);
          return;
        }

        const run = runRef.current;

        settleWithIssue(issue);

        void speech
          .getMicrophonePermissionsAsync()
          .then((permission) => {
            if (run !== runRef.current) {
              return;
            }

            if (!permission.granted && permission.canAskAgain === false) {
              updateState((previous) =>
                previous.status === "idle" &&
                previous.issue?.kind === "permission-denied"
                  ? {
                      ...previous,
                      issue: { kind: "permission-denied", canAskAgain: false },
                    }
                  : previous,
              );
            }
          })
          .catch(() => {});
        return;
      }

      if (NON_RETRYABLE_ERRORS.has(event.error)) {
        const issue = mapSpeechError(event.error);

        if (hasTranscript()) {
          giveUp(issue);
          return;
        }

        settleWithIssue(issue);
        return;
      }

      // Errors such as aborted/no-speech/speech-timeout/busy are retried, but
      // the silent and total restart limits prevent an infinite loop.
      scheduleRestartRef.current(mapSpeechError(event.error));
    };

    const handleEnd = () => {
      const wasNativeActive = nativeActiveRef.current;

      nativeActiveRef.current = false;

      if (!sessionActiveRef.current) {
        return;
      }

      if (userStoppingRef.current) {
        finalizeSessionRef.current();
        return;
      }

      if (!wasNativeActive || restartPausedRef.current) {
        return;
      }

      scheduleRestartRef.current();
    };

    const subscriptions = [
      speech.addListener("result", handleResult),
      speech.addListener("error", handleError),
      speech.addListener("end", handleEnd),
    ];

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
      runRef.current += 1;
      clearTimers();
      sessionActiveRef.current = false;
      userStoppingRef.current = false;
      restartPausedRef.current = false;

      if (nativeActiveRef.current) {
        nativeActiveRef.current = false;

        try {
          speech.abort();
        } catch {
          // The native recognizer may already be inactive.
        }
      }
    };
  }, [clearTimers, commitInterim, giveUp, settleWithIssue, updateState]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        return;
      }

      const previous = stateRef.current;

      if (
        !sessionActiveRef.current &&
        previous.status !== "preparing" &&
        previous.status !== "listening" &&
        previous.status !== "processing"
      ) {
        return;
      }

      runRef.current += 1;
      extractionTokenRef.current += 1;
      clearTimers();
      sessionActiveRef.current = false;
      userStoppingRef.current = false;
      restartPausedRef.current = false;
      abortNative();

      updateState(() => ({
        ...INITIAL_STATE,
        status: "idle",
        issue: { kind: "background" },
      }));
    });

    return () => subscription.remove();
  }, [abortNative, clearTimers, updateState]);

  const startListening = useCallback(async () => {
    const current = stateRef.current;

    if (
      current.status === "preparing" ||
      current.status === "listening" ||
      current.status === "processing"
    ) {
      return;
    }

    const run = ++runRef.current;

    clearTimers();
    sessionActiveRef.current = false;
    userStoppingRef.current = false;
    nativeActiveRef.current = false;
    restartPausedRef.current = false;
    finishedTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    transcriptRef.current = "";
    restartCountRef.current = 0;
    silentRestartCountRef.current = 0;
    speechSinceRestartRef.current = false;
    localeRef.current = null;
    updateState(() => ({ ...INITIAL_STATE, status: "preparing" }));

    const library = loadSpeechRecognition();

    if (!library) {
      settleWithIssue({
        kind: "unavailable",
        reason:
          "Speech recognition isn't available in this build. Install a preview build that includes the native speech module, or type instead.",
      });
      return;
    }

    const speech = library.ExpoSpeechRecognitionModule;
    let recognitionAvailable = false;
    let onDeviceSupported = false;

    try {
      recognitionAvailable = speech.isRecognitionAvailable();
      onDeviceSupported = speech.supportsOnDeviceRecognition();
    } catch {
      recognitionAvailable = false;
      onDeviceSupported = false;
    }

    if (run !== runRef.current) {
      return;
    }

    if (!recognitionAvailable) {
      settleWithIssue({
        kind: "unavailable",
        reason:
          "No speech recognition service is available on this device. Enable Speech Recognition & Synthesis in system settings, or type instead.",
      });
      return;
    }

    if (!onDeviceSupported) {
      settleWithIssue({
        kind: "unavailable",
        reason:
          "This device doesn't support on-device speech recognition. Audio won't be sent to a server, so voice capture is unavailable here. Type instead.",
      });
      return;
    }

    let installedLocales: string[] = [];

    try {
      const supported = await speech.getSupportedLocales({});

      if (run !== runRef.current) {
        return;
      }

      installedLocales = supported.installedLocales;
    } catch {
      if (run !== runRef.current) {
        return;
      }

      settleWithIssue({
        kind: "unavailable",
        reason:
          "Couldn't check which on-device speech languages are installed. Try again, or type instead.",
      });
      return;
    }

    const resolvedLocale = pickOnDeviceEnglishLocale(installedLocales);

    if (!resolvedLocale) {
      settleWithIssue({
        kind: "unavailable",
        reason:
          "No on-device English speech model is installed, so en-NG and other English locales are unavailable. Download an English model in Android settings (Android System Intelligence → On-device speech recognition), or type instead.",
      });
      return;
    }

    let permissionGranted = false;
    let canAskAgain = true;

    try {
      let permission = await speech.getMicrophonePermissionsAsync();

      if (run !== runRef.current) {
        return;
      }

      if (!permission.granted) {
        canAskAgain = permission.canAskAgain;

        if (permission.canAskAgain) {
          permission = await speech.requestMicrophonePermissionsAsync();

          if (run !== runRef.current) {
            return;
          }

          canAskAgain = permission.canAskAgain;
        }
      }

      permissionGranted = permission.granted;
    } catch {
      if (run !== runRef.current) {
        return;
      }

      settleWithIssue({
        kind: "error",
        message:
          "Couldn't check microphone permission. Try again, or type instead.",
      });
      return;
    }

    if (!permissionGranted) {
      settleWithIssue({ kind: "permission-denied", canAskAgain });
      return;
    }

    if (AppState.currentState !== "active") {
      settleWithIssue({ kind: "background" });
      return;
    }

    if (run !== runRef.current) {
      return;
    }

    localeRef.current = resolvedLocale.locale;
    sessionActiveRef.current = true;
    restartPausedRef.current = false;
    restartCountRef.current = 0;
    silentRestartCountRef.current = 0;
    speechSinceRestartRef.current = false;

    updateState((previous) => ({
      ...previous,
      status: "listening",
      transcript: "",
      drafts: [],
      issue: null,
      notice: null,
      aiNotice: false,
      locale: resolvedLocale.locale,
      localeFallback: resolvedLocale.fallback,
      restartPaused: false,
    }));

    if (!attemptStart(resolvedLocale.locale)) {
      settleWithIssue({
        kind: "error",
        message:
          "Couldn't start on-device speech recognition. Try again, or type instead.",
      });
    }
  }, [attemptStart, clearTimers, settleWithIssue, updateState]);

  const stopListening = useCallback(() => {
    const current = stateRef.current;

    if (current.status !== "listening") {
      return;
    }

    userStoppingRef.current = true;
    restartPausedRef.current = false;
    clearRestartTimer();

    updateState((previous) => ({
      ...previous,
      status: "processing",
      notice: null,
      restartPaused: false,
    }));

    if (!nativeActiveRef.current) {
      void finalizeSession();
      return;
    }

    const run = runRef.current;
    const library = loadSpeechRecognition();

    if (!library) {
      void finalizeSession();
      return;
    }

    stopTimerRef.current = setTimeout(() => {
      stopTimerRef.current = null;

      if (
        run !== runRef.current ||
        !sessionActiveRef.current ||
        !userStoppingRef.current
      ) {
        return;
      }

      void finalizeSession();
    }, STOP_FINAL_TIMEOUT_MS);

    try {
      library.ExpoSpeechRecognitionModule.stop();
    } catch {
      void finalizeSession();
    }
  }, [clearRestartTimer, finalizeSession, updateState]);

  const abort = useCallback(() => {
    runRef.current += 1;
    extractionTokenRef.current += 1;
    clearTimers();
    sessionActiveRef.current = false;
    userStoppingRef.current = false;
    restartPausedRef.current = false;
    finishedTranscriptRef.current = "";
    interimTranscriptRef.current = "";
    transcriptRef.current = "";
    restartCountRef.current = 0;
    silentRestartCountRef.current = 0;
    speechSinceRestartRef.current = false;
    localeRef.current = null;
    abortNative();
  }, [abortNative, clearTimers]);

  const cancel = useCallback(() => {
    abort();
    updateState(() => INITIAL_STATE);
  }, [abort, updateState]);

  const submitTyped = useCallback(
    (text: string) => {
      const trimmed = text.trim();

      if (!trimmed) {
        return;
      }

      abort();

      const drafts = parseTaskPhrases(trimmed);

      updateState(() => ({
        ...INITIAL_STATE,
        status: "draft",
        transcript: trimmed,
        drafts,
      }));
    },
    [abort, updateState],
  );

  const updateDraft = useCallback(
    (changes: Partial<VoiceDraft>) => {
      updateState((previous) => {
        if (previous.drafts.length === 0) {
          return previous;
        }

        return {
          ...previous,
          drafts: previous.drafts.map((draft, index) =>
            index === 0 ? { ...draft, ...changes } : draft,
          ),
        };
      });
    },
    [updateState],
  );

  const updateDraftAt = useCallback(
    (index: number, changes: Partial<VoiceDraft>) => {
      updateState((previous) => {
        if (index < 0 || index >= previous.drafts.length) {
          return previous;
        }

        return {
          ...previous,
          drafts: previous.drafts.map((draft, draftIndex) =>
            draftIndex === index ? { ...draft, ...changes } : draft,
          ),
        };
      });
    },
    [updateState],
  );

  const removeDraftAt = useCallback(
    (index: number) => {
      updateState((previous) => {
        if (index < 0 || index >= previous.drafts.length) {
          return previous;
        }

        return {
          ...previous,
          drafts: previous.drafts.filter(
            (_draft, draftIndex) => draftIndex !== index,
          ),
        };
      });
    },
    [updateState],
  );

  return {
    ...state,
    aiNoticeText: state.aiNotice ? AI_TRANSCRIPT_NOTICE : null,
    draft: state.drafts[0] ?? null,
    startListening,
    stopListening,
    resumeListening,
    abort,
    cancel,
    submitTyped,
    updateDraft,
    updateDraftAt,
    removeDraftAt,
  };
}
