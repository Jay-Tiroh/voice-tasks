import { Microphone } from "phosphor-react-native";
import { Modal, Pressable, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText, Button } from "@/shared/components/ui";

export type RecordTaskModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function RecordTaskModal({ visible, onClose }: RecordTaskModalProps) {
  const [primary] = useCSSVariable(["--color-primary"]) as [string];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center bg-black/40 px-6">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessible={false}
        />
        <View className="w-full gap-4 rounded-[28px] bg-background p-6">
          <View className="items-center gap-2">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-primary-soft">
              <Microphone size={28} color={primary} weight="fill" />
            </View>
            <AppText variant="heading">Voice task</AppText>
            <AppText tone="muted" className="text-center">
              Hold the mic to dictate. Voice capture is coming soon.
            </AppText>
          </View>
          <Button fullWidth onPress={onClose}>
            Got it
          </Button>
        </View>
      </View>
    </Modal>
  );
}
