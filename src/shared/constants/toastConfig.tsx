import {
  ArrowClockwise,
  CheckCircle,
  Info,
  Warning,
  WarningCircle,
  type Icon,
} from "phosphor-react-native";
import { Pressable, View } from "react-native";
import type {
  ToastConfig,
  ToastConfigParams,
} from "react-native-toast-message";
import { useCSSVariable } from "uniwind";

import { AppText } from "@/shared/components/ui/AppText";

type ToastTone = "success" | "error" | "warning" | "info";

const TOAST_ICONS: Record<ToastTone, Icon> = {
  success: CheckCircle,
  error: WarningCircle,
  warning: Warning,
  info: Info,
};

const TOAST_COLOR_VARIABLES = [
  "--color-success",
  "--color-priority-high",
  "--color-warning",
  "--color-primary",
] as const;

const TOAST_TONE_COLOR: Record<ToastTone, number> = {
  success: 0,
  error: 1,
  warning: 2,
  info: 3,
};

type ToastCardProps = {
  tone: ToastTone;
  text1?: string;
  text2?: string;
  icon?: Icon;
  actionLabel?: string;
  onActionPress?: () => void;
};

function ToastCard({
  tone,
  text1,
  text2,
  icon,
  actionLabel,
  onActionPress,
}: ToastCardProps) {
  const colors = useCSSVariable([...TOAST_COLOR_VARIABLES]) as string[];
  const iconColor = colors[TOAST_TONE_COLOR[tone]];
  const IconComponent = icon ?? TOAST_ICONS[tone];

  return (
    <View className="max-w-[90%] flex-row items-center gap-3 rounded-2xl border border-border bg-surface px-3.5 py-3 shadow-lg">
      <View className="shrink-0 items-center justify-center">
        <IconComponent size={20} weight="fill" color={iconColor} />
      </View>

      <View className="flex-1 gap-0.5">
        {text1 ? (
          <AppText variant="label" numberOfLines={2}>
            {text1}
          </AppText>
        ) : null}
        {text2 ? (
          <AppText variant="caption" tone="muted" numberOfLines={3}>
            {text2}
          </AppText>
        ) : null}
      </View>

      {actionLabel ? (
        <Pressable
          onPress={onActionPress}
          hitSlop={8}
          accessible
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          className="shrink-0 rounded-full bg-primary px-3 py-1.5"
        >
          <AppText
            variant="label"
            className="text-primary-foreground"
            numberOfLines={1}
          >
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

type UpdateToastProps = {
  actionLabel?: string;
  onPress?: () => void;
};

export const toastConfig: ToastConfig = {
  success: ({ text1, text2 }) => (
    <ToastCard tone="success" text1={text1} text2={text2} />
  ),
  error: ({ text1, text2 }) => (
    <ToastCard tone="error" text1={text1} text2={text2} />
  ),
  warning: ({ text1, text2 }) => (
    <ToastCard tone="warning" text1={text1} text2={text2} />
  ),
  info: ({ text1, text2 }) => (
    <ToastCard tone="info" text1={text1} text2={text2} />
  ),
  update: ({
    text1,
    text2,
    props,
    hide,
  }: ToastConfigParams<UpdateToastProps>) => {
    const updateProps = props as UpdateToastProps | undefined;
    const actionLabel = updateProps?.actionLabel ?? "Restart";

    return (
      <ToastCard
        tone="info"
        icon={ArrowClockwise}
        text1={text1}
        text2={text2}
        actionLabel={actionLabel}
        onActionPress={() => {
          hide();
          updateProps?.onPress?.();
        }}
      />
    );
  },
};
