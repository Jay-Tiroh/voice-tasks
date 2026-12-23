import {
  Account,
  AppwriteException,
  type Models,
} from "react-native-appwrite";

import { appwriteClient } from "@/core/appwrite/client";

/**
 * The single place that talks to Appwrite's Account service. Future sign-up
 * and sign-in flows belong here so an anonymous user can be upgraded in place
 * while keeping the same user ID.
 */
const account = new Account(appwriteClient);

let pendingSession: Promise<Models.User> | null = null;

const isUnauthorized = (error: unknown): boolean =>
  error instanceof AppwriteException
    ? error.code === 401
    : typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === 401;

async function fetchCurrentUserAsync(): Promise<Models.User | null> {
  try {
    return await account.get();
  } catch (error) {
    if (isUnauthorized(error)) {
      return null;
    }

    throw error;
  }
}

/** Returns the signed-in user, anonymous or otherwise, without creating a session. */
export async function getCurrentUserAsync(): Promise<Models.User | null> {
  return fetchCurrentUserAsync();
}

/**
 * Reuses the existing session when there is one, otherwise creates an
 * anonymous session. Call this only when a feature actually needs Appwrite.
 */
export async function ensureSessionAsync(): Promise<Models.User> {
  if (pendingSession) {
    return pendingSession;
  }

  const session = (async () => {
    const existing = await fetchCurrentUserAsync();

    if (existing) {
      return existing;
    }

    await account.createAnonymousSession();

    return account.get();
  })();

  pendingSession = session;

  try {
    return await session;
  } finally {
    if (pendingSession === session) {
      pendingSession = null;
    }
  }
}

/**
 * Converts the current anonymous account into a full account in place.
 * Appwrite keeps the same user ID, so future sign-up screens can call this
 * from the auth flow without losing the user's history.
 */
export async function upgradeAnonymousAccountAsync(
  email: string,
  password: string,
): Promise<Models.User> {
  return account.updateEmail({ email, password });
}
