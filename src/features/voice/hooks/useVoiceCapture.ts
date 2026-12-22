import type {
  ExpoSpeechRecognitionErrorEvent,
  ExpoSpeechRecognitionResultEvent,
} from "expo-speech-recognition";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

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
  locale: string | null;
  localeFallback: boolean;
};

const INITIAL_STATE: VoiceCaptureState = {
  status: "idle",
  transcript: "",
  drafts: [],
  issue: null,
  notice: null,
  locale: null,
  localeFallback: false,
};

const BACKGROUND_NOTICE =
  "Recording stopped when the app went to the background. Review and save if it looks right.";

export function useVoiceCapture() {
  const [state, setState] = useState<VoiceCaptureState>(INITIAL_STATE);
  const stateRef = useRef<VoiceCaptureState>(INITIAL_STATE);
  const runRef = useRef(0);
  const activeRef = useRef(false);
  const transcriptRef = useRef("");
  const finalTranscriptRef = useRef("");

  const updateState = useCallback(
    (updater: (previous: VoiceCaptureState) => VoiceCaptureState) => {
      const next = updater(stateRef.current);

      stateRef.current = next;
      setState(next);
    },
    [],
  );

  const settleWithIssue = useCallback(
    (issue: VoiceCaptureIssue) => {
      activeRef.current = false;

      updateState(() => ({
        ...INITIAL_STATE,
        status: "idle",
        issue,
      }));
    },
    [updateState],
  );

  const finishWithTranscript = useCallback(
    (transcript: string) => {
      const trimmed = transcript.trim();

      if (!trimmed) {
        return false;
      }

      activeRef.current = false;
      const drafts = parseTaskPhrases(trimmed);

      updateState((previous) => ({
        ...previous,
        status: "draft",
        transcript: trimmed,
        drafts,
        issue: null,
      }));

      return true;
    },
    [updateState],
  );

  useEffect(() => {
    const library = loadSpeechRecognition();

    if (!library) {
      return;
    }

    const speech = library.ExpoSpeechRecognitionModule;

    const handleResult = (event: ExpoSpeechRecognitionResultEvent) => {
      if (!activeRef.current) {
        return;
      }

      const transcript = event.results[0]?.transcript?.trim() ?? "";

      if (!transcript) {
        return;
      }

      transcriptRef.current = transcript;

      if (event.isFinal) {
        finalTranscriptRef.current = transcript;
      }

      updateState((previous) => {
        if (
          previous.status !== "listening" &&
          previous.status !== "processing"
        ) {
          return previous;
        }

        return { ...previous, transcript };
      });
    };

    const handleError = (event: ExpoSpeechRecognitionErrorEvent) => {
      if (!activeRef.current) {
        return;
      }

      activeRef.current = false;

      if (event.error === "aborted") {
        updateState((previous) => ({
          ...previous,
          status: "idle",
          transcript: "",
          issue: null,
        }));
        return;
      }

      if (event.error === "not-allowed") {
        const run = runRef.current;

        updateState(() => ({
          ...INITIAL_STATE,
          status: "idle",
          issue: { kind: "permission-denied", canAskAgain: true },
        }));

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

      settleWithIssue(mapSpeechError(event.error));
    };

    const handleEnd = () => {
      if (!activeRef.current) {
        return;
      }

      activeRef.current = false;
      const transcript = (
        finalTranscriptRef.current || transcriptRef.current
      ).trim();

      if (!transcript) {
        settleWithIssue({ kind: "no-speech" });
        return;
      }

      finishWithTranscript(transcript);
    };

    const subscriptions = [
      speech.addListener("result", handleResult),
      speech.addListener("error", handleError),
      speech.addListener("end", handleEnd),
    ];

    return () => {
      subscriptions.forEach((subscription) => subscription.remove());
      runRef.current += 1;

      if (activeRef.current) {
        activeRef.current = false;

        try {
          speech.abort();
        } catch {
          // The native recognizer may already be inactive.
        }
      }
    };
  }, [finishWithTranscript, settleWithIssue, updateState]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        return;
      }

      const previous = stateRef.current;

      if (
        !activeRef.current &&
        previous.status !== "listening" &&
        previous.status !== "processing"
      ) {
        return;
      }

      runRef.current += 1;
      const library = loadSpeechRecognition();

      if (activeRef.current) {
        activeRef.current = false;

        try {
          library?.ExpoSpeechRecognitionModule.abort();
        } catch {
          // The native recognizer may already be inactive.
        }
      }

      if (previous.status !== "listening" && previous.status !== "processing") {
        return;
      }

      const transcript = (
        finalTranscriptRef.current || transcriptRef.current
      ).trim();

      if (transcript) {
        const drafts = parseTaskPhrases(transcript);

        updateState((current) => ({
          ...current,
          status: "draft",
          transcript,
          drafts,
          issue: null,
          notice: BACKGROUND_NOTICE,
        }));
        return;
      }

      updateState((current) => ({
        ...current,
        status: "idle",
        transcript: "",
        issue: { kind: "background" },
      }));
    });

    return () => subscription.remove();
  }, [updateState]);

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

    activeRef.current = false;
    transcriptRef.current = "";
    finalTranscriptRef.current = "";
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

    activeRef.current = true;
    updateState((previous) => ({
      ...previous,
      status: "listening",
      transcript: "",
      drafts: [],
      issue: null,
      notice: null,
      locale: resolvedLocale.locale,
      localeFallback: resolvedLocale.fallback,
    }));

    try {
      speech.start({
        lang: resolvedLocale.locale,
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: true,
        recordingOptions: { persist: false },
      });
    } catch {
      settleWithIssue({
        kind: "error",
        message:
          "Couldn't start on-device speech recognition. Try again, or type instead.",
      });
    }
  }, [settleWithIssue, updateState]);

  const stopListening = useCallback(() => {
    if (stateRef.current.status !== "listening") {
      return;
    }

    const library = loadSpeechRecognition();

    updateState((previous) => ({ ...previous, status: "processing" }));

    if (!library) {
      const transcript = (
        finalTranscriptRef.current || transcriptRef.current
      ).trim();

      activeRef.current = false;

      if (transcript) {
        finishWithTranscript(transcript);
      } else {
        settleWithIssue({ kind: "no-speech" });
      }
      return;
    }

    try {
      library.ExpoSpeechRecognitionModule.stop();
    } catch {
      const transcript = (
        finalTranscriptRef.current || transcriptRef.current
      ).trim();

      activeRef.current = false;

      if (transcript) {
        finishWithTranscript(transcript);
      } else {
        settleWithIssue({
          kind: "error",
          message:
            "Couldn't stop speech recognition. Try again, or type instead.",
        });
      }
    }
  }, [finishWithTranscript, settleWithIssue, updateState]);

  const abort = useCallback(() => {
    runRef.current += 1;
    transcriptRef.current = "";
    finalTranscriptRef.current = "";

    const wasActive = activeRef.current;

    activeRef.current = false;

    if (wasActive) {
      const library = loadSpeechRecognition();

      try {
        library?.ExpoSpeechRecognitionModule.abort();
      } catch {
        // The native recognizer may already be inactive.
      }
    }
  }, []);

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

      runRef.current += 1;

      const wasActive = activeRef.current;

      activeRef.current = false;
      transcriptRef.current = "";
      finalTranscriptRef.current = "";

      if (wasActive) {
        const library = loadSpeechRecognition();

        try {
          library?.ExpoSpeechRecognitionModule.abort();
        } catch {
          // The native recognizer may already be inactive.
        }
      }

      const drafts = parseTaskPhrases(trimmed);

      updateState(() => ({
        ...INITIAL_STATE,
        status: "draft",
        transcript: trimmed,
        drafts,
      }));
    },
    [updateState],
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
    draft: state.drafts[0] ?? null,
    startListening,
    stopListening,
    abort,
    cancel,
    submitTyped,
    updateDraft,
    updateDraftAt,
    removeDraftAt,
  };
}
