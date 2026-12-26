import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Keyboard, View } from "react-native";
import { useCSSVariable } from "uniwind";

import {
  normalizeProfileName,
  PROFILE_NAME_MAX_LENGTH,
} from "@/core/profile";
import { AppText, Button, TextField } from "@/shared/components/ui";

import { OnboardingStepLayout } from "../components/OnboardingStepLayout";

export type NameStepProps = {
  initialName: string | null;
  onContinue: (name: string) => void;
};

export function NameStep({ initialName, onContinue }: NameStepProps) {
  const [value, setValue] = useState(initialName ?? "");
  const [primaryForeground] = useCSSVariable([
    "--color-primary-foreground",
  ]) as [string];
  const normalized = normalizeProfileName(value);
  const canContinue = normalized !== null;

  const handleSubmit = () => {
    if (!normalized) {
      return;
    }

    Keyboard.dismiss();
    onContinue(normalized);
  };

  return (
    <OnboardingStepLayout
      keyboardAvoiding
      footer={
        <Button
          fullWidth
          disabled={!canContinue}
          rightIcon={
            <Ionicons
              name="arrow-forward"
              size={18}
              color={primaryForeground}
            />
          }
          onPress={handleSubmit}
        >
          Continue
        </Button>
      }
    >
      <View className="items-center gap-2">
        <AppText variant="title" className="text-center">
          What should we call you?
        </AppText>
        <AppText tone="muted" className="max-w-[300px] text-center">
          We&apos;ll use it to greet you. You can change it later in Settings.
        </AppText>
      </View>

      <TextField
        value={value}
        onChangeText={setValue}
        placeholder="Your name"
        helper={`Up to ${PROFILE_NAME_MAX_LENGTH} characters.`}
        maxLength={PROFILE_NAME_MAX_LENGTH}
        autoCapitalize="words"
        autoCorrect={false}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={handleSubmit}
        accessibilityLabel="What should we call you?"
      />
    </OnboardingStepLayout>
  );
}
