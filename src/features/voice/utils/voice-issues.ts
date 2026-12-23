import type { ExpoSpeechRecognitionErrorCode } from "expo-speech-recognition";

import type { VoiceCaptureIssue } from "../types/voice.types";

export type VoiceIssueDescription = {
  title: string;
  message: string;
  requiresSettings: boolean;
};

export type VoiceIssueSubject = "task" | "note";

export function describeVoiceIssue(
  issue: VoiceCaptureIssue,
  subject: VoiceIssueSubject = "task",
): VoiceIssueDescription {
  const fallback = `Try again, or type the ${subject} instead.`;

  switch (issue.kind) {
    case "permission-denied":
      return issue.canAskAgain
        ? {
            title: "Microphone permission needed",
            message: `Voice Tasks needs microphone access to listen. Allow it to record, or type the ${subject} instead.`,
            requiresSettings: false,
          }
        : {
            title: "Microphone access is off",
            message: `Microphone access is turned off for Voice Tasks. Open Settings and allow Microphone, or type the ${subject} instead.`,
            requiresSettings: true,
          };
    case "unavailable":
      return {
        title: "On-device recording unavailable",
        message: issue.reason,
        requiresSettings: false,
      };
    case "no-speech":
      return {
        title: "Didn't catch that",
        message: `No speech was detected. ${fallback}`,
        requiresSettings: false,
      };
    case "background":
      return {
        title: "Recording stopped",
        message: `Listening stopped because the app moved to the background. ${fallback}`,
        requiresSettings: false,
      };
    case "error":
      return {
        title: "Recording didn't work",
        message: issue.message,
        requiresSettings: false,
      };
  }
}

export function mapSpeechError(
  error: ExpoSpeechRecognitionErrorCode,
): VoiceCaptureIssue {
  switch (error) {
    case "no-speech":
    case "speech-timeout":
      return { kind: "no-speech" };
    case "not-allowed":
      return { kind: "permission-denied", canAskAgain: true };
    case "language-not-supported":
      return {
        kind: "unavailable",
        reason:
          "This language is not available for on-device speech recognition on this device. Type instead, or try again with another English model.",
      };
    case "service-not-allowed":
      return {
        kind: "unavailable",
        reason:
          "The on-device speech recognition service is unavailable. Check that Speech Recognition & Synthesis is installed and enabled in system settings, or type instead.",
      };
    case "audio-capture":
      return {
        kind: "error",
        message:
          "Couldn't capture audio from the microphone. Try again, or type instead.",
      };
    case "interrupted":
      return {
        kind: "error",
        message: "Recording was interrupted. Try again, or type instead.",
      };
    case "busy":
    case "too-many-requests":
      return {
        kind: "error",
        message: "Speech recognition is busy. Wait a moment and try again.",
      };
    case "network":
      return {
        kind: "error",
        message:
          "The on-device recognizer reported a network error. Try again, or type instead.",
      };
    default:
      return {
        kind: "error",
        message: "Speech recognition failed. Try again, or type instead.",
      };
  }
}
