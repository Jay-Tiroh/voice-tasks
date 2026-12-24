import { PushPin, PushPinSlash, Trash, X } from "phosphor-react-native";
import { useRef } from "react";
import { Pressable, View } from "react-native";
import { useCSSVariable } from "uniwind";

import {
  AppBottomSheet,
  AppText,
  IconButton,
  type AppBottomSheetRef,
} from "@/shared/components/ui";

import type { Note } from "../types/note.types";
import { getNoteDisplayTitle } from "../utils/note-content";

export type NoteActionsSheetProps = {
  visible: boolean;
  note: Note | null;
  onClose: () => void;
  onTogglePin: (note: Note) => void;
  onDelete: (note: Note) => void;
};

export function NoteActionsSheet({
  visible,
  note,
  onClose,
  onTogglePin,
  onDelete,
}: NoteActionsSheetProps) {
  const sheetRef = useRef<AppBottomSheetRef>(null);
  const pendingActionRef = useRef<"pin" | "delete" | null>(null);
  const [foreground, primary, danger] = useCSSVariable([
    "--color-foreground",
    "--color-primary",
    "--color-priority-high",
  ]) as [string, string, string];

  const handleDismiss = () => {
    const action = pendingActionRef.current;

    pendingActionRef.current = null;
    onClose();

    if (!note) {
      return;
    }

    if (action === "pin") {
      onTogglePin(note);
    } else if (action === "delete") {
      onDelete(note);
    }
  };

  const handleTogglePin = () => {
    if (!note) {
      return;
    }

    pendingActionRef.current = "pin";
    sheetRef.current?.dismiss();
  };

  const handleDelete = () => {
    if (!note) {
      return;
    }

    pendingActionRef.current = "delete";
    sheetRef.current?.dismiss();
  };

  const title = note ? getNoteDisplayTitle(note) : "";

  return (
    <AppBottomSheet ref={sheetRef} visible={visible} onClose={handleDismiss}>
      <View className="gap-3 px-5 pt-2">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1 gap-0.5">
            <AppText variant="heading">Note options</AppText>
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {title}
            </AppText>
          </View>
          <IconButton
            variant="ghost"
            accessibilityLabel="Close note options"
            onPress={() => sheetRef.current?.dismiss()}
            icon={<X size={18} color={foreground} weight="bold" />}
          />
        </View>

        <Pressable
          onPress={handleTogglePin}
          accessible
          accessibilityRole="button"
          accessibilityLabel={note?.pinned ? "Unpin note" : "Pin note"}
          className="h-12 flex-row items-center gap-3 rounded-2xl bg-surface px-4"
        >
          {note?.pinned ? (
            <PushPinSlash size={20} color={primary} weight="bold" />
          ) : (
            <PushPin size={20} color={foreground} weight="bold" />
          )}
          <AppText variant="label">
            {note?.pinned ? "Unpin note" : "Pin note"}
          </AppText>
        </Pressable>

        <Pressable
          onPress={handleDelete}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Delete note"
          className="h-12 flex-row items-center gap-3 rounded-2xl bg-priority-high/10 px-4"
        >
          <Trash size={20} color={danger} weight="bold" />
          <AppText variant="label" className="text-priority-high">
            Delete note
          </AppText>
        </Pressable>
      </View>
    </AppBottomSheet>
  );
}
