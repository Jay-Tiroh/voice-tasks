// Custom entry so the notification background task is defined at bundle load,
// before Expo Router registers the app. Headless Android tasks load the bundle
// without rendering routes, so the root layout module is not evaluated there.
import "react-native-url-polyfill/auto";
import "react-native-gesture-handler";
import "./src/lib/notifications/handlers";
import "expo-router/entry";
