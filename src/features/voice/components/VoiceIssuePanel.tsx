import { Ionicons } from "@expo/vector-icons";
import { Linking, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText, Button, Card } from "@/shared/components/ui";

import type { VoiceCaptureIssue } from "../types/voice.types";
import { describeVoiceIssue } from "../utils/voice-issues";

export type VoiceIssuePanelProps = {
  issue: VoiceCaptureIssue;
  onRetry: () => void;
  onType: () => void;
  className?: string;
};

export function VoiceIssuePanel({
  issue,
  onRetry,
  onType,
  className,
}: VoiceIssuePanelProps) {
  const description = describeVoiceIssue(issue);
  const [muted, primary] = useCSSVariable([
    "--color-foreground-muted",
    "--color-primary",
  ]) as [string, string];

  const handleOpenSettings = () => {
    void Linking.openSettings().catch(() => {});
  };

  return (
    <Card
      variant="muted"
      padding="md"
      className={className ?? "w-full gap-3"}
    >
      <View className="flex-row items-start gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-full bg-surface">
          <Ionicons
            name={
              description.requiresSettings
                ? "settings-outline"
                : "alert-circle-outline"
            }
            size={18}
            color={description.requiresSettings ? primary : muted}
          />
        </View>
        <View className="flex-1 gap-1">
          <AppText variant="label">{description.title}</AppText>
          <AppText variant="caption" tone="muted">
            {description.message}
          </AppText>
        </View>
      </View>

      <View className="gap-2">
        {description.requiresSettings ? (
          <Button fullWidth onPress={handleOpenSettings}>
            Open settings
          </Button>
        ) : (
          <Button fullWidth onPress={onRetry}>
            Try again
          </Button>
        )}
        {description.requiresSettings ? (
          <Button variant="ghost" size="sm" fullWidth onPress={onRetry}>
            Try again
          </Button>
        ) : null}
        <Button variant="secondary" fullWidth onPress={onType}>
          Type instead
        </Button>
      </View>
    </Card>
  );
}
