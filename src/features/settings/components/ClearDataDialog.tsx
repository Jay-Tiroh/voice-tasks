import { Trash } from "phosphor-react-native";
import { Modal, Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useCSSVariable } from "uniwind";

import { AppText, Button } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

export type ClearDataDialogProps = {
  visible: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ClearDataDialog({
  visible,
  loading = false,
  onCancel,
  onConfirm,
}: ClearDataDialogProps) {
  const reducedMotion = useReducedMotion();
  const [danger] = useCSSVariable(["--color-priority-high"]) as [string];

  const handleCancel = () => {
    if (!loading) {
      onCancel();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <Pressable
          className="absolute inset-0"
          onPress={handleCancel}
          accessible={false}
        />
        <EaseView
          className="w-full gap-4 rounded-[28px] bg-background p-6"
          initialAnimate={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={
            reducedMotion
              ? { type: "none" }
              : { type: "timing", duration: 160, easing: "easeOut" }
          }
        >
          <View className="items-center gap-2">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-priority-high/10">
              <Trash size={24} color={danger} weight="bold" />
            </View>
            <AppText variant="heading">Clear all data?</AppText>
            <AppText tone="muted" className="text-center">
              This permanently removes all tasks, notes, floor habits, reminder
              settings, your name, and your theme choice from this device.
            </AppText>
          </View>
          <View className="flex-row gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              disabled={loading}
              onPress={handleCancel}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              className="flex-1"
              loading={loading}
              onPress={onConfirm}
            >
              Clear all
            </Button>
          </View>
        </EaseView>
      </View>
    </Modal>
  );
}
