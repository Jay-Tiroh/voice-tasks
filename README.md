# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## TODO (native rebuild required)

- Update the native asset colors in `app.json` (adaptive icon background,
  splash background, notification color) to the final palette during the next
  dev/EAS build. These were intentionally not changed here to avoid requiring a
  rebuild.
- Revisit native splash dark-mode styling in a future dev build.
- Install `expo-blur` (`pnpm exec expo install expo-blur`) and wire the sheet
  backdrop in the next dev build: wrap the screen and tab bar in
  `BlurTargetView`, pass its ref to `BlurView` as `blurTarget` from outside the
  target, use `blurMethod="dimezisBlurViewSdk31Plus"` on Android, fade it with
  the sheet, and tint it to the active theme.

## Theming

Semantic color tokens live in `src/global.css` as `--color-*` variables with
matching `@variant light` and `@variant dark` blocks. Use them through classes
such as `bg-background`, `text-foreground-muted`, or `border-border`.

The theme preference (`system`, `light`, or `dark`) is stored in MMKV by a
Zustand store in `src/core/theme/`. Use `useThemePreference()` to read or change
it; the saved preference is restored before the first screen renders.

### Adding another palette

1. Add a `@variant <name> { ... }` block inside `@layer theme` in
   `src/global.css` that defines every token from `light`/`dark`.
2. Register the name in `extraThemes` in `metro.config.js` (exclude `light` and
   `dark`, which are built in):

   ```js
   module.exports = withUniwindConfig(config, {
     cssEntryFile: "./src/global.css",
     extraThemes: ["<name>"],
   });
   ```

3. Restart Metro, then apply it with `Uniwind.setTheme("<name>")`.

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
