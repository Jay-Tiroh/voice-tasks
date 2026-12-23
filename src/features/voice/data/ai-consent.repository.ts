import { mmkv } from "@/core/storage/mmkv";

const STORAGE_KEY = "voice.ai-processing-notice-shown";

export const aiConsentRepository = {
  hasShownNotice: (): boolean => mmkv.getBoolean(STORAGE_KEY) ?? false,
  markNoticeShown: (): void => {
    mmkv.set(STORAGE_KEY, true);
  },
};
