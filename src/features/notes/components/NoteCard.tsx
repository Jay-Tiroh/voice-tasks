import { PushPin } from "phosphor-react-native";
import { useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { AppText, Card } from "@/shared/components/ui";

import type { Note } from "../types/note.types";
import { getNoteDisplayTitle, getNotePreview } from "../utils/note-content";
import { formatNoteRelativeDate } from "../utils/note-date";

const noteCardStyles = tv({
  slots: {
    card: "justify-between gap-2",
  },
  variants: {
    fullWidth: {
      true: { card: "min-h-[116px]" },
      false: { card: "min-h-[150px]" },
    },
  },
  defaultVariants: {
    fullWidth: false,
  },
});

export type NoteCardProps = {
  note: Note;
  fullWidth?: boolean;
  onPress: () => void;
  onLongPress: () => void;
  className?: string;
};

export function NoteCard({
  note,
  fullWidth = false,
  onPress,
  onLongPress,
  className,
}: NoteCardProps) {
  const [pressed, setPressed] = useState(false);
  const longPressedRef = useRef(false);
  const [primary] = useCSSVariable(["--color-primary"]) as [string];
  const styles = noteCardStyles({ fullWidth });
  const title = getNoteDisplayTitle(note);
  const preview = getNotePreview(note);
  const dateLabel = formatNoteRelativeDate(note.updatedAt);

  const handlePress = () => {
    if (longPressedRef.current) {
      longPressedRef.current = false;
      return;
    }

    onPress();
  };

  const handleLongPress = () => {
    longPressedRef.current = true;
    onLongPress();
  };

  return (
    <EaseView
      className={className}
      animate={{ scale: pressed ? 0.985 : 1 }}
      transition={{ type: "timing", duration: 120, easing: "easeOut" }}
    >
      <Pressable
        onPress={handlePress}
        onLongPress={handleLongPress}
        delayLongPress={350}
        onPressIn={() => {
          longPressedRef.current = false;
          setPressed(true);
        }}
        onPressOut={() => setPressed(false)}
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Open note: ${title}`}
        accessibilityHint="Long press to pin or delete"
        className={fullWidth ? undefined : "flex-1"}
      >
        <Card
          variant="default"
          padding="md"
          className={styles.card({
            className: fullWidth ? undefined : "flex-1",
          })}
        >
          <View className="flex-row items-start justify-between gap-2">
            <AppText
              className="flex-1 font-lexend-semibold text-[15px] leading-snug"
              numberOfLines={2}
            >
              {title}
            </AppText>
            {note.pinned ? (
              <View
                accessible={false}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <PushPin size={16} color={primary} weight="fill" />
              </View>
            ) : null}
          </View>

          {preview ? (
            <AppText
              tone="muted"
              className="text-[13px] leading-5"
              numberOfLines={3}
            >
              {preview}
            </AppText>
          ) : (
            <View className="flex-1" />
          )}

          <AppText
            variant="caption"
            tone="muted"
            className="font-lexend-medium text-[11px]"
          >
            {dateLabel}
          </AppText>
        </Card>
      </Pressable>
    </EaseView>
  );
}
