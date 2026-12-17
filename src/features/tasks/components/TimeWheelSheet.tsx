import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { X } from "phosphor-react-native";
import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { BackHandler, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { AppText, IconButton } from "@/shared/components/ui";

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
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const presentedRef = useRef(false);
  const insets = useSafeAreaInsets();
  const [foreground, background, border] = useCSSVariable([
    "--color-foreground",
    "--color-background",
    "--color-border",
  ]) as [string, string, string];

  useEffect(() => {
    if (visible) {
      presentedRef.current = true;
      sheetRef.current?.present();
      return;
    }

    if (presentedRef.current) {
      presentedRef.current = false;
      sheetRef.current?.dismiss();
    }
  }, [visible]);

  const handleDismissed = useCallback(() => {
    presentedRef.current = false;
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!visible) {
      return;
    }

    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      () => {
        sheetRef.current?.dismiss();
        return true;
      },
    );

    return () => subscription.remove();
  }, [visible]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.4}
        pressBehavior="close"
      />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose={false}
      enableContentPanningGesture={false}
      enableHandlePanningGesture={false}
      backdropComponent={renderBackdrop}
      onDismiss={handleDismissed}
      backgroundStyle={{
        backgroundColor: background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      handleIndicatorStyle={{ backgroundColor: border }}
    >
      <BottomSheetView>
        <View
          className="gap-4 px-5 pt-2"
          style={{ paddingBottom: insets.bottom + 20 }}
        >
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
      </BottomSheetView>
    </BottomSheetModal>
  );
}
