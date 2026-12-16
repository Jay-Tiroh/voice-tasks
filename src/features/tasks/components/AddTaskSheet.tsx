import { X } from "phosphor-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import {
  AppText,
  Button,
  IconButton,
  TextField,
} from "@/shared/components/ui";

export type AddTaskSheetProps = {
  visible: boolean;
  dueLabel: string;
  onClose: () => void;
  onSubmit: (title: string) => void;
};

export function AddTaskSheet({
  visible,
  dueLabel,
  onClose,
  onSubmit,
}: AddTaskSheetProps) {
  const [title, setTitle] = useState("");
  const insets = useSafeAreaInsets();
  const [foreground] = useCSSVariable(["--color-foreground"]) as [string];

  const handleClose = () => {
    setTitle("");
    onClose();
  };

  const handleSubmit = () => {
    const trimmed = title.trim();

    if (!trimmed) {
      return;
    }

    onSubmit(trimmed);
    setTitle("");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View className="flex-1 justify-end bg-black/40">
        <Pressable
          className="absolute inset-0"
          onPress={handleClose}
          accessible={false}
        />
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View
            className="gap-4 rounded-t-[28px] bg-background px-5 pt-5"
            style={{ paddingBottom: insets.bottom + 20 }}
          >
            <View className="flex-row items-center justify-between">
              <AppText variant="heading">Add task</AppText>
              <IconButton
                variant="ghost"
                accessibilityLabel="Close add task sheet"
                onPress={handleClose}
                icon={<X size={18} color={foreground} weight="bold" />}
              />
            </View>

            <TextField
              autoFocus
              label="Task title"
              placeholder="What needs doing?"
              value={title}
              onChangeText={setTitle}
              helper={`Added to ${dueLabel}`}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            <View className="flex-row gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onPress={handleClose}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={!title.trim()}
                onPress={handleSubmit}
              >
                Add task
              </Button>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
