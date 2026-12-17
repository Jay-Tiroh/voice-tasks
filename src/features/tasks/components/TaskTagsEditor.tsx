import { X } from "phosphor-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useCSSVariable } from "uniwind";

import { AppText, Button, TextField } from "@/shared/components/ui";

export type TaskTagsEditorProps = {
  tags: string[];
  onChange: (tags: string[]) => void;
};

function normalizeTag(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function TaskTagsEditor({ tags, onChange }: TaskTagsEditorProps) {
  const [draft, setDraft] = useState("");
  const [muted] = useCSSVariable(["--color-foreground-muted"]) as [string];

  const handleAdd = () => {
    const next = normalizeTag(draft);

    if (!next) {
      return;
    }

    setDraft("");

    if (tags.some((tag) => tag.toLowerCase() === next.toLowerCase())) {
      return;
    }

    onChange([...tags, next]);
  };

  const handleRemove = (tag: string) => {
    onChange(tags.filter((item) => item !== tag));
  };

  return (
    <View className="gap-2">
      <AppText variant="label">Tags</AppText>
      {tags.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {tags.map((tag) => (
            <View
              key={tag}
              className="h-8 flex-row items-center gap-1 rounded-full bg-primary-soft pl-3 pr-1"
            >
              <AppText
                variant="caption"
                className="font-lexend-medium text-foreground"
              >
                {tag}
              </AppText>
              <Pressable
                onPress={() => handleRemove(tag)}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`Remove tag ${tag}`}
                hitSlop={8}
                className="h-6 w-6 items-center justify-center rounded-full"
              >
                <X size={12} color={muted} weight="bold" />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
      <View className="flex-row items-center gap-2">
        <TextField
          className="flex-1"
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={handleAdd}
          placeholder="Add a tag"
          returnKeyType="done"
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="New tag"
        />
        <Button
          size="lg"
          variant="secondary"
          disabled={!normalizeTag(draft)}
          onPress={handleAdd}
        >
          Add
        </Button>
      </View>
    </View>
  );
}
