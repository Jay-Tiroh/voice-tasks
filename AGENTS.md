This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## UI rules

- Never use the default stack header. Set `headerShown: false` in the navigator's `screenOptions` and render our own header with safe-area handling.
- There is one shared add button (`CaptureFab`). Never add separate mic and + buttons; extend the shared component when a new capture action is needed.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Git workflow

- Work on the `dev` branch. Before starting a feature, check the current
  branch and switch to `dev` (create it if it doesn't exist).
- A feature isn't done until it is committed. After implementing one:
  1. Run `pnpm exec tsc --noEmit` and the lint/test scripts, if present.
  2. If they pass, stage only the files for this feature. Review
     `git status` first and never commit `.env` files or secrets.
  3. Commit to `dev` using Conventional Commits, e.g.
     `feat(tasks): add task list item`.
- One feature per commit. If checks fail, fix them before committing.
- If there are unrelated uncommitted changes, leave them and tell me.
- Don't push, merge into `main`, amend or force anything unless I ask.

## Publishing

After implementing a feature:

1. Run `npx tsc --noEmit` and `npx expo lint`. Don't publish if either fails.
2. Commit to dev.
3. Publish to the preview build (Android only):
   eas update --branch preview --environment preview --platform android --message "<short description of the feature>"
If the change touches native code (a new native package, a config plugin or native settings in app.json), don't publish. Tell me a new preview build is needed. Don't start an EAS build yourself.
If publishing fails, report the error.

## Platform: Android only

- This app is developed for Android. Ignore iOS unless I explicitly ask for it.
- Don't run or suggest iOS builds, prebuilds, simulators or iOS-specific testing.
- Publish updates for Android only:
  eas update --branch preview --environment preview --platform android --message "<short description>"
  This replaces any earlier publish command in this file.
- Don't add iOS-only code, config or dependencies, and don't spend time on iOS-only bugs or warnings.
- Don't delete existing iOS config or break shared code on purpose. Keep cross-platform code where it costs nothing extra.
- In reports, don't list untested iOS behaviour as an open issue.

## Project structure

```text
src/
  app/                  Expo Router routes and layouts only
    (tabs)/             home, notes, settings
  assets/               runtime animations, fonts, icons, images
  core/                 app-wide infrastructure
    api/                clients (later)
    hooks/              app lifecycle hooks
    providers/          AppProviders.tsx
    services/           notifications and other external services
    storage/            mmkv.ts
    store/              app-wide state
    theme/              theme preference
    types/
    utils/
  features/             tasks, notes, voice, search, settings (auth later)
  shared/               reusable code with no feature knowledge
    components/         (with ui/)
    constants/
    hooks/
    store/
    utils/
  global.css
```

Root `assets/` holds assets referenced by `app.json` (app icons, splash,
notification icon, favicon). `src/assets/` holds runtime assets imported by app
code.

Inside each feature, use only the folders it needs: `api`, `components`,
`constants`, `data`, `hooks`, `screens`, `store`, `types`, `utils`,
`validation`, plus an `index.ts` that exports its public surface.

## Architecture rules

- Route files stay thin: they render a screen from a feature.
- Features import other features only through their `index.ts`.
- `shared/` and `core/` never import from `features/`. `AppProviders` may import
  from a feature only when it must wire one in.
- Screens reach data through repository interfaces in the feature's `data/`
  folder, never through MMKV or Appwrite directly.
- Don't create empty folders or placeholder files beyond what's needed.
- Naming: PascalCase components and screens, `useX` for hooks, `name.api.ts`,
  `name.store.ts`, `name.types.ts`, `name.validation.ts`.
