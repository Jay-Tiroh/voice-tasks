import { User } from "phosphor-react-native";
import { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  View,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { useCSSVariable } from "uniwind";

import { normalizeProfileName, PROFILE_NAME_MAX_LENGTH } from "@/core/profile";
import { AppText, Button, TextField } from "@/shared/components/ui";
import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

export type NameEditorDialogProps = {
  visible: boolean;
  initialName: string | null;
  onCancel: () => void;
  onSave: (name: string) => void;
};

export function NameEditorDialog({
  visible,
  initialName,
  onCancel,
  onSave,
}: NameEditorDialogProps) {
  const [value, setValue] = useState(initialName ?? "");
  const reducedMotion = useReducedMotion();
  const [primary] = useCSSVariable(["--color-primary"]) as [string];
  const normalized = normalizeProfileName(value);

  const handleSave = () => {
    if (!normalized) {
      return;
    }

    Keyboard.dismiss();
    onSave(normalized);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View className="flex-1 items-center justify-center bg-black/40 px-6">
          <Pressable
            className="absolute inset-0"
            onPress={onCancel}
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
            <View className="flex-row items-center gap-3">
              <View className="h-10 w-10 items-center justify-center rounded-full bg-primary-soft">
                <User size={18} color={primary} weight="bold" />
              </View>
              <AppText variant="heading">
                {initialName ? "Edit name" : "Add your name"}
              </AppText>
            </View>
            <TextField
              label="Your name"
              value={value}
              onChangeText={setValue}
              placeholder="Your name"
              helper={`Up to ${PROFILE_NAME_MAX_LENGTH} characters.`}
              maxLength={PROFILE_NAME_MAX_LENGTH}
              autoCapitalize="words"
              autoCorrect={false}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSave}
              accessibilityLabel="Your name"
            />
            <View className="flex-row gap-3">
              <Button variant="secondary" className="flex-1" onPress={onCancel}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={!normalized}
                onPress={handleSave}
              >
                Save
              </Button>
            </View>
          </EaseView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
