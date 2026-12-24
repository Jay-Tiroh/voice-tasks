import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useEffect, useRef } from "react";

import { handleNotificationResponseAsync } from "./handlers";

const createResponseKey = (response: Notifications.NotificationResponse) =>
  `${response.notification.request.identifier}:${
    response.actionIdentifier
  }:${response.notification.date}`;

export function useNotificationNavigation(): void {
  const handledResponsesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const handledResponses = handledResponsesRef.current;

    const processResponse = async (
      response: Notifications.NotificationResponse | null,
    ) => {
      if (!response) {
        return;
      }

      const key = createResponseKey(response);

      if (handledResponses.has(key)) {
        return;
      }

      handledResponses.add(key);

      try {
        const outcome = await handleNotificationResponseAsync(response, {
          allowOpenTask: true,
        });

        if (outcome.type === "open") {
          router.push({
            pathname: "/task/[id]",
            params: { id: outcome.taskId },
          });
        } else if (outcome.type === "openToday") {
          router.navigate("/");
        }
      } catch (error) {
        console.warn(
          "[notifications] Failed to handle notification response.",
          error,
        );
      } finally {
        try {
          Notifications.clearLastNotificationResponse();
        } catch {
          // No stored response to clear.
        }
      }
    };

    try {
      const initialResponse = Notifications.getLastNotificationResponse();

      if (initialResponse) {
        void processResponse(initialResponse);
      }
    } catch {
      // Initial notification response is unavailable.
    }

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        void processResponse(response);
      },
    );

    return () => {
      subscription.remove();
    };
  }, []);
}
