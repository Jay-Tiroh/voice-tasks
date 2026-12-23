import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { PushPin, PushPinSlash, Trash, X } from "phosphor-react-native";
import { useCallback, useEffect, useRef, type ComponentRef } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { AppText, IconButton } from "@/shared/components/ui";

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
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const pendingActionRef = useRef<"pin" | "delete" | null>(null);
  const insets = useSafeAreaInsets();
  const [foreground, primary, danger, background, border] = useCSSVariable([
    "--color-foreground",
    "--color-primary",
    "--color-priority-high",
    "--color-background",
    "--color-border",
  ]) as [string, string, string, string, string];

  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
    }
  }, [visible]);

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

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.32}
        pressBehavior="close"
      />
    ),
    [],
  );

  const title = note ? getNoteDisplayTitle(note) : "";

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      backgroundStyle={{
        backgroundColor: background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      handleIndicatorStyle={{ backgroundColor: border }}
    >
      <BottomSheetView>
        <View
          style={{ paddingBottom: insets.bottom + 20 }}
          className="gap-3 px-5 pt-2"
        >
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
      </BottomSheetView>
    </BottomSheetModal>
  );
}
