export type SpeechRecognitionLibrary = typeof import("expo-speech-recognition");

let cachedLibrary: SpeechRecognitionLibrary | null | undefined;

export function loadSpeechRecognition(): SpeechRecognitionLibrary | null {
  if (cachedLibrary !== undefined) {
    return cachedLibrary;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const library: SpeechRecognitionLibrary = require("expo-speech-recognition");

    cachedLibrary = library?.ExpoSpeechRecognitionModule ? library : null;
  } catch {
    cachedLibrary = null;
  }

  return cachedLibrary;
}
