import * as Updates from "expo-updates";
import { useCallback, useEffect, useRef } from "react";
import { AppState } from "react-native";

import { showUpdateToast } from "@/shared/utils/toast";

export function useUpdateToast() {
  const { isUpdatePending } = Updates.useUpdates();
  const isCheckingRef = useRef(false);
  const hasShownToastRef = useRef(false);

  const checkAndFetchUpdate = useCallback(async () => {
    if (!Updates.isEnabled || isCheckingRef.current) {
      return;
    }

    isCheckingRef.current = true;

    try {
      const { isAvailable } = await Updates.checkForUpdateAsync();

      if (isAvailable) {
        await Updates.fetchUpdateAsync();
      }
    } catch {
      // Offline, rate limits and dev builds are expected; retry on next foreground.
    } finally {
      isCheckingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!Updates.isEnabled) {
      return;
    }

    void checkAndFetchUpdate();

    let previousState = AppState.currentState;
    const subscription = AppState.addEventListener("change", (nextState) => {
      const returningToForeground =
        previousState !== "active" && nextState === "active";

      previousState = nextState;

      if (returningToForeground) {
        void checkAndFetchUpdate();
      }
    });

    return () => subscription.remove();
  }, [checkAndFetchUpdate]);

  useEffect(() => {
    if (!Updates.isEnabled || !isUpdatePending) {
      hasShownToastRef.current = false;
      return;
    }

    if (hasShownToastRef.current) {
      return;
    }

    hasShownToastRef.current = true;

    showUpdateToast({
      title: "Update ready",
      message: "A new version has been downloaded.",
      onActionPress: () => {
        void Updates.reloadAsync().catch(() => {});
      },
    });
  }, [isUpdatePending]);
}
