/**
 * Public Appwrite identifiers. These are safe to ship in the app bundle and
 * live in one place so EAS updates pick them up without a native rebuild.
 */
export const APPWRITE_CONFIG = {
  endpoint: "https://fra.cloud.appwrite.io/v1",
  projectId: "6b2bcd6b0010e6715ed8",
  projectName: "voice-tasks",
  androidPackageName: "com.chizurujethro.voicetasks",
  parseTasksFunctionId: "6b2bd935003407516d33",
} as const;
