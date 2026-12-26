import { mmkv } from "@/core/storage/mmkv";

import { normalizeProfileName } from "./profile.types";

const STORAGE_KEY = "profile.name";

export type ProfileRepository = {
  getName: () => string | null;
  setName: (name: string) => string | null;
  clearName: () => void;
};

export const profileRepository: ProfileRepository = {
  getName: () => {
    const raw = mmkv.getString(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    return normalizeProfileName(raw);
  },
  setName: (name) => {
    const normalized = normalizeProfileName(name);

    if (!normalized) {
      return null;
    }

    mmkv.set(STORAGE_KEY, normalized);

    return normalized;
  },
  clearName: () => {
    mmkv.remove(STORAGE_KEY);
  },
};
