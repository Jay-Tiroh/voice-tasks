import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export type ExpoBlurModule = typeof import("expo-blur");

let cachedBlurModule: ExpoBlurModule | null | undefined;

export function hasNativeBlurModule(): boolean {
  if (Platform.OS !== "android") {
    return true;
  }

  try {
    return requireOptionalNativeModule("ExpoBlur") !== null;
  } catch {
    return false;
  }
}

/**
 * Loads expo-blur only when the native module is present. This keeps the app
 * usable on builds that predate expo-blur; callers fall back to the dim
 * backdrop when this returns null.
 */
export function getBlurModule(): ExpoBlurModule | null {
  if (cachedBlurModule !== undefined) {
    return cachedBlurModule;
  }

  if (!hasNativeBlurModule()) {
    cachedBlurModule = null;
    return null;
  }

  try {
    // Loaded lazily so builds without the native module can open without it.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedBlurModule = require("expo-blur") as ExpoBlurModule;
  } catch (error) {
    console.warn(
      "[ui] expo-blur is unavailable; using the dim backdrop.",
      error,
    );
    cachedBlurModule = null;
  }

  return cachedBlurModule;
}
