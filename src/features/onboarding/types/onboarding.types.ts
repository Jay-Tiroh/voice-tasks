export const ONBOARDING_STEPS = ["welcome", "name", "try", "ready"] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];
