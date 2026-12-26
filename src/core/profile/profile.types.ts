export const PROFILE_NAME_MAX_LENGTH = 24;

export const normalizeProfileName = (value: string): string | null => {
  const trimmed = value.trim().slice(0, PROFILE_NAME_MAX_LENGTH).trim();

  return trimmed.length > 0 ? trimmed : null;
};
