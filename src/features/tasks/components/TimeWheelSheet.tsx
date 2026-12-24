import { X } from "phosphor-react-native";
import { useRef } from "react";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

import {
  AppBottomSheet,
  AppText,
  IconButton,
  type AppBottomSheetRef,
} from "@/shared/components/ui";

import { formatTimeValue } from "../utils/task-date";
import { TimeWheel } from "./TimeWheel";

export type TimeWheelSheetProps = {
  visible: boolean;
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
  onClose: () => void;
};

export function TimeWheelSheet({
  visible,
  hour,
  minute,
  onChange,
  onClose,
}: TimeWheelSheetProps) {
  const sheetRef = useRef<AppBottomSheetRef>(null);
  const [foreground] = useCSSVariable(["--color-foreground"]) as [string];

  return (
    <AppBottomSheet
      ref={sheetRef}
      visible={visible}
      onClose={onClose}
      enablePanDownToClose={false}
      enableContentPanningGesture={false}
      enableHandlePanningGesture={false}
    >
      <View className="gap-4 px-5 pt-2">
        <View className="flex-row items-center justify-between">
          <View className="gap-0.5">
            <AppText variant="heading">Time</AppText>
            <AppText variant="caption" tone="muted">
              {formatTimeValue(hour, minute)}
            </AppText>
          </View>
          <IconButton
            variant="ghost"
            accessibilityLabel="Close time picker"
            onPress={() => sheetRef.current?.dismiss()}
            icon={<X size={18} color={foreground} weight="bold" />}
          />
        </View>
        <TimeWheel hour={hour} minute={minute} onChange={onChange} />
      </View>
    </AppBottomSheet>
  );
}
