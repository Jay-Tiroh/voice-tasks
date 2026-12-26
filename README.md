# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## TODO (native rebuild required)

### Completed automatically

- Installed `expo-blur` (`~58.0.6`) and `expo-task-manager` (`~58.0.15`) for
  the next development build.
- Deduplicated Android permissions in `app.json` and switched them to canonical
  `android.permission.*` names. Kept `android.permission.SCHEDULE_EXACT_ALARM`;
  did not add `USE_EXACT_ALARM` or full-screen intent permissions.
- Set `expo-audio` `enableBackgroundPlayback` to `false` so background media
  playback foreground-service declarations are not added. Microphone recording
  and voice capture still work in the foreground.
- Aligned the dark splash screen background with the dark theme (`#101312`).
  The light splash configuration and artwork are unchanged.
- Implemented local task reminders in `src/lib/notifications`: Android channel
  `Task reminders`, permission handling on first scheduled save, task-to-
  notification persistence, scheduling/rescheduling/cancellation, Snooze and
  Dismiss actions, notification navigation, and background action handling on
  Android.
- Added notification permission and exact-alarm controls to the Settings
  screen.

### Manual actions required before the next development build

1. Replace `assets/expo.icon` with the final Voice Tasks iOS icon, or configure
   the final 1024px icon.
2. Confirm the final app name: Voice Tasks.
3. Confirm the Android package name and iOS bundle identifier:
   `com.chizurujethro.voicetasks`.
4. Confirm the development and preview variants (`app.config.js` appends
   `.dev` / `.preview` to the package/bundle identifier, `-dev` / `-preview` to
   the scheme, and `(Dev)` / `(Preview)` to the display name).
5. Review the final launcher icon and adaptive icon artwork.
6. Review the splash artwork and theme colors. The dark splash background is
   aligned to `#101312`; the light splash and notification color (`#0F766E`)
   were preserved.
7. Configure the Appwrite project, endpoint, project ID, and required
   environment variables (`EXPO_PUBLIC_APPWRITE_ENDPOINT`,
   `EXPO_PUBLIC_APPWRITE_PROJECT_ID`) in a local `.env` file and in EAS
   environment variables.
8. Register the correct Android and iOS platforms in Appwrite, including the
   variant identifiers and Android debug/release SHA-256 fingerprints.
9. Configure EAS project access, channels (`dev`, `preview`, `production`), and
   environment variables.
10. Install a new development build after these native changes.
11. Test notifications and speech recognition on a physical Android device.
12. Verify notification permission and exact-alarm settings on supported
    Android versions.

### Existing native TODOs

- Review the native asset colors in `app.json` (adaptive icon background,
  splash background, notification color) against the final palette during the
  next dev/EAS build. The dark splash background is now aligned to the dark
  theme; the remaining colors were intentionally preserved.
- Revisit native splash dark-mode styling in a future dev build.
- `expo-blur` sheet backdrop is wired through `AppBottomSheet`: the app content
  sits inside a `BlurTargetView`, and each sheet renders a `BlurView` backdrop
  outside that target with `blurMethod="dimezisBlurView"` on Android. The blur
  is a sibling of the backdrop dim so the dim's opacity does not attenuate the
  blur. Performance of `dimezisBlurView` on Android 11 and below still needs
  checking on a physical device.

### Local notification notes

- All reminders are scheduled locally on the device. No push notification
  server is required, and `google-services.json` is not required for
  local-only notifications.
- Daily reminders are scheduled 7 days ahead: up to three floor check-ins a day
  (default 9:00, 14:00, 20:00) and one end-of-day task reminder (default
  18:00). Today's messages reflect floor progress and the first undone task;
  future days use neutral wording. Today's remaining reminders are removed
  once the floor or today's tasks are complete, and the schedule reschedules
  when tasks, floor habits, or reminder settings change.
- Reminder settings live in Settings: toggles and times for floor and task
  reminders, notification permission status, theme, floor management, AI
  processing notice, clear all data, and app version.
- The Android channel is named `Task reminders` and uses default importance
  with sound and vibration where supported. A notification has Snooze and
  Dismiss actions; Snooze defaults to 5 minutes and can be changed with
  `setSnoozeDurationMs`.
- `android.permission.SCHEDULE_EXACT_ALARM` is declared, but Android 14+ may
  require the user to grant Alarms & reminders access in system settings.
  Reminders fall back to best-effort/inexact scheduling when exact access is
  unavailable; `USE_EXACT_ALARM` is not used.
- Background notification actions use `expo-task-manager` as a headless task on
  Android. Actions work in the foreground, background, and terminated states
  subject to platform limitations: Android force-stop, Doze mode, and
  device-specific battery optimization can delay or block delivery, and on iOS
  the custom action opens the app briefly so the response listener can run.
- Dismissing a reminder only dismisses the notification; it does not mark the
  task as complete.

## Theming

Semantic color tokens live in `src/global.css` as `--color-*` variables with
matching `@variant light` and `@variant dark` blocks. Use them through classes
such as `bg-background`, `text-foreground-muted`, or `border-border`.

The light/dark preference (`system`, `light`, or `dark`) and the colour theme
(`teal`, `ocean`, `violet`, `rose`, `amber`, `forest`, `coral`, `slate`) are
stored in MMKV by a Zustand store in `src/core/theme/`. Use
`useThemePreference()` and `useColorTheme()` to read or change them; the saved
values are applied before the first screen renders. Colour themes only update
the primary and accent tokens (plus their derived soft, pressed, and foreground
shades) for both light and dark modes via `Uniwind.updateCSSVariables`. Palettes
live in `src/core/theme/theme.palettes.ts`.

## Credits

- Solar icons by 480 Design — [Solar icon set](https://icon-sets.iconify.design/solar/) · [CC BY 4.0 licence](https://creativecommons.org/licenses/by/4.0/)

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.
