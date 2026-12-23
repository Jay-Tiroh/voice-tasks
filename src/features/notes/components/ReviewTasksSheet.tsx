import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { ListChecks, X } from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import { BackHandler, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import {
  formatTaskDate,
  formatTaskTime,
  useTasksStore,
} from "@/features/tasks";
import { parseTaskPhrases, type VoiceDraft } from "@/features/voice";
import { AppText, Button, Checkbox, IconButton } from "@/shared/components/ui";
import { showSuccessToast } from "@/shared/utils/toast";

import {
  filterNewDrafts,
  getExistingTaskSignatures,
} from "../utils/note-tasks";

export type ReviewTasksSheetProps = {
  visible: boolean;
  noteId: string | null;
  body: string;
  onClose: () => void;
};

function formatDraftDate(draft: VoiceDraft): string {
  if (!draft.dueAt) {
    return "Inbox";
  }

  const date = formatTaskDate(draft.dueAt);

  if (!date) {
    return "Inbox";
  }

  if (draft.hasTime) {
    const time = formatTaskTime(draft.dueAt);

    return time ? `${date} · ${time}` : date;
  }

  return date;
}

export function ReviewTasksSheet({
  visible,
  noteId,
  body,
  onClose,
}: ReviewTasksSheetProps) {
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const addTask = useTasksStore((state) => state.addTask);
  const insets = useSafeAreaInsets();
  const [excluded, setExcluded] = useState<Set<number>>(() => new Set());
  const [foreground, muted, background, border] = useCSSVariable([
    "--color-foreground",
    "--color-foreground-muted",
    "--color-background",
    "--color-border",
  ]) as [string, string, string, string];

  const snapshot = useMemo(() => {
    if (!visible) {
      return {
        parsedCount: 0,
        duplicateCount: 0,
        found: [] as VoiceDraft[],
      };
    }

    const parsed = parseTaskPhrases(body);
    const existingSignatures = getExistingTaskSignatures(
      useTasksStore.getState().tasks,
      noteId,
    );
    const fresh = filterNewDrafts(parsed, existingSignatures);

    return {
      parsedCount: parsed.length,
      duplicateCount: parsed.length - fresh.length,
      found: fresh,
    };
  }, [body, noteId, visible]);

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
    setExcluded(new Set());
    onClose();
  };

  const selectedCount = snapshot.found.reduce(
    (count, _draft, index) => count + (excluded.has(index) ? 0 : 1),
    0,
  );

  const handleToggle = (index: number, checked: boolean) => {
    setExcluded((current) => {
      const next = new Set(current);

      if (checked) {
        next.delete(index);
      } else {
        next.add(index);
      }

      return next;
    });
  };

  const handleAdd = () => {
    const picked = snapshot.found.filter(
      (_draft, index) => !excluded.has(index),
    );

    if (picked.length === 0) {
      return;
    }

    picked.forEach((draft) => {
      addTask({
        title: draft.title,
        dueAt: draft.dueAt,
        hasTime: draft.dueAt !== null && draft.hasTime,
        priority: draft.priority,
        noteId: noteId ?? undefined,
      });
    });

    showSuccessToast({
      title: "Tasks added",
      message: `${picked.length} ${
        picked.length === 1 ? "task" : "tasks"
      } added from this note.`,
    });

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

  const heading =
    snapshot.parsedCount === 0
      ? "No tasks found"
      : snapshot.found.length === 0
        ? "No new tasks found"
        : `${snapshot.found.length} ${
            snapshot.found.length === 1 ? "task" : "tasks"
          } found`;

  const subtitle =
    snapshot.parsedCount === 0
      ? "Try writing clear actions in the note."
      : snapshot.found.length === 0
        ? "Every task from this note is already added."
        : "Untick any you don't want.";

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      maxDynamicContentSize={640}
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
          className="gap-4 px-5 pt-2"
          style={{ paddingBottom: insets.bottom + 20 }}
        >
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1 gap-1">
              <AppText variant="heading">{heading}</AppText>
              <AppText variant="caption" tone="muted">
                {subtitle}
              </AppText>
            </View>
            <IconButton
              variant="ghost"
              accessibilityLabel="Close task review"
              onPress={() => sheetRef.current?.dismiss()}
              icon={<X size={18} color={foreground} weight="bold" />}
            />
          </View>

          {snapshot.duplicateCount > 0 && snapshot.found.length > 0 ? (
            <AppText variant="caption" tone="muted">
              {snapshot.duplicateCount} already added from this note.
            </AppText>
          ) : null}

          {snapshot.found.length > 0 ? (
            <View className="gap-2">
              {snapshot.found.map((draft, index) => (
                <View
                  key={`${draft.title}-${draft.dueAt ?? "inbox"}-${index}`}
                  className="min-h-[60px] flex-row items-center gap-3 rounded-[22px] bg-surface px-4 py-2"
                >
                  <Checkbox
                    size="sm"
                    checked={!excluded.has(index)}
                    onCheckedChange={(checked) => handleToggle(index, checked)}
                    accessibilityLabel={`Include task ${draft.title}`}
                  />
                  <AppText
                    variant="label"
                    className="flex-1 text-[15px]"
                    numberOfLines={2}
                  >
                    {draft.title}
                  </AppText>
                  <AppText
                    variant="caption"
                    tone="muted"
                    className="shrink-0 font-lexend-medium text-[12px]"
                  >
                    {formatDraftDate(draft)}
                  </AppText>
                </View>
              ))}
            </View>
          ) : (
            <View className="items-center py-4">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-surface-muted">
                <ListChecks size={24} color={muted} weight="bold" />
              </View>
            </View>
          )}

          <Button fullWidth disabled={selectedCount === 0} onPress={handleAdd}>
            {selectedCount === 1 ? "Add 1 task" : `Add ${selectedCount} tasks`}
          </Button>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
