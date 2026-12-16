import { create } from "zustand";

import { onboardingRepository } from "../data/onboarding.repository";

type OnboardingState = {
  hasOnboarded: boolean;
  completeOnboarding: () => void;
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  hasOnboarded: onboardingRepository.hasCompleted(),
  completeOnboarding: () => {
    onboardingRepository.setCompleted(true);
    set({ hasOnboarded: true });
  },
}));
