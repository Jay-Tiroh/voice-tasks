export const ONBOARDING_STEPS = ["welcome", "try", "ready"] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export type VoiceTrialStatus =
  | "idle"
  | "listening"
  | "processing"
  | "result";
