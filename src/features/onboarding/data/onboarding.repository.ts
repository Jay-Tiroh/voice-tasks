import { mmkv } from "@/core/storage/mmkv";

const STORAGE_KEY = "has-onboarded";

export type OnboardingRepository = {
  hasCompleted: () => boolean;
  setCompleted: (completed: boolean) => void;
};

export const onboardingRepository: OnboardingRepository = {
  hasCompleted: () => mmkv.getBoolean(STORAGE_KEY) ?? false,
  setCompleted: (completed) => {
    mmkv.set(STORAGE_KEY, completed);
  },
};
