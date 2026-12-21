import Toast, { type ToastPosition } from "react-native-toast-message";

export type ToastOptions = {
  title?: string;
  message: string;
  position?: ToastPosition;
  visibilityTime?: number;
};

export type UpdateToastOptions = ToastOptions & {
  actionLabel?: string;
  onActionPress: () => void;
};

const defaultOptions = (options: ToastOptions) => ({
  text1: options.title,
  text2: options.message,
  position: options.position,
  visibilityTime: options.visibilityTime ?? 4000,
  autoHide: true,
});

export const showSuccessToast = (options: ToastOptions) =>
  Toast.show({ type: "success", ...defaultOptions(options) });

export const showErrorToast = (options: ToastOptions) =>
  Toast.show({ type: "error", ...defaultOptions(options) });

export const showWarningToast = (options: ToastOptions) =>
  Toast.show({ type: "warning", ...defaultOptions(options) });

export const showInfoToast = (options: ToastOptions) =>
  Toast.show({ type: "info", ...defaultOptions(options) });

export const showUpdateToast = ({
  actionLabel = "Restart",
  onActionPress,
  ...options
}: UpdateToastOptions) =>
  Toast.show({
    type: "update",
    ...defaultOptions(options),
    autoHide: false,
    props: { actionLabel, onPress: onActionPress },
  });
