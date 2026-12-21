import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

import { toastConfig } from "@/shared/constants/toastConfig";
import { useUpdateToast } from "@/shared/hooks/useUpdateToast";

export function AppToast() {
  useUpdateToast();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[StyleSheet.absoluteFill, styles.container]}
    >
      <Toast
        config={toastConfig}
        position="top"
        topOffset={insets.top + 12}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    zIndex: 1000,
    elevation: 1000,
  },
});
