import { create } from "zustand";

import { onboardingRepository } from "../data/onboarding.repository";

type OnboardingState = {
  hasOnboarded: boolean;
  completeOnboarding: () => void;
  resetOnboarding: () => void;
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  hasOnboarded: onboardingRepository.hasCompleted(),
  completeOnboarding: () => {
    onboardingRepository.setCompleted(true);
    set({ hasOnboarded: true });
  },
  resetOnboarding: () => {
    onboardingRepository.setCompleted(false);
    set({ hasOnboarded: false });
  },
}));
