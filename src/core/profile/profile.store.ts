import { create } from "zustand";

import { profileRepository } from "./profile.repository";

type ProfileState = {
  name: string | null;
  setName: (name: string) => string | null;
  clearName: () => void;
};

export const useProfileStore = create<ProfileState>((set) => ({
  name: profileRepository.getName(),
  setName: (name) => {
    const normalized = profileRepository.setName(name);

    if (!normalized) {
      return null;
    }

    set({ name: normalized });

    return normalized;
  },
  clearName: () => {
    profileRepository.clearName();
    set({ name: null });
  },
}));

export const useProfile = () => {
  const name = useProfileStore((state) => state.name);
  const setName = useProfileStore((state) => state.setName);
  const clearName = useProfileStore((state) => state.clearName);

  return { name, setName, clearName };
};
