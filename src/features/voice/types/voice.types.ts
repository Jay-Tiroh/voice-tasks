export type VoiceTaskPriority = "low" | "medium" | "high";

export type VoiceDraft = {
  title: string;
  dueAt: string | null;
  hasTime: boolean;
  priority?: VoiceTaskPriority;
};

export type VoiceCaptureStatus =
  "idle" | "preparing" | "listening" | "processing" | "draft";

export type VoiceCaptureIssue =
  | { kind: "permission-denied"; canAskAgain: boolean }
  | { kind: "unavailable"; reason: string }
  | { kind: "no-speech" }
  | { kind: "background" }
  | { kind: "error"; message: string };

export type VoiceSchedule = {
  dueAt: string | null;
  hasTime: boolean;
};

export type VoiceScheduleEditorProps = {
  dueAt: string | null;
  hasTime: boolean;
  onChange: (value: VoiceSchedule) => void;
};
