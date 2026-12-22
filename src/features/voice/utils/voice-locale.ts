export type ResolvedVoiceLocale = {
  locale: string;
  fallback: boolean;
};

const PREFERRED_ENGLISH_FALLBACKS = [
  "en-gb",
  "en-us",
  "en-au",
  "en-ca",
  "en-in",
  "en-za",
];

const normalizeLocale = (locale: string) =>
  locale.trim().replace(/_/g, "-");

export function pickOnDeviceEnglishLocale(
  installedLocales: readonly string[],
): ResolvedVoiceLocale | null {
  const byKey = new Map<string, string>();

  for (const locale of installedLocales) {
    const normalized = normalizeLocale(locale);

    if (!normalized) {
      continue;
    }

    byKey.set(normalized.toLowerCase(), normalized);
  }

  const enNg = byKey.get("en-ng");

  if (enNg) {
    return { locale: enNg, fallback: false };
  }

  for (const preferred of PREFERRED_ENGLISH_FALLBACKS) {
    const hit = byKey.get(preferred);

    if (hit) {
      return { locale: hit, fallback: true };
    }
  }

  for (const [key, value] of byKey) {
    if (/^en(?:-|$)/i.test(key)) {
      return { locale: value, fallback: true };
    }
  }

  return null;
}

export function formatVoiceLocale(
  locale: string | null,
  fallback: boolean,
): string {
  if (!locale) {
    return "On-device";
  }

  return fallback
    ? `On-device · ${locale} (en-NG unavailable)`
    : `On-device · ${locale}`;
}
