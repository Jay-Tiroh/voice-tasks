import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { X } from "phosphor-react-native";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { AppText, Button, IconButton } from "@/shared/components/ui";

import type { Habit } from "../types";

export type HabitFormSheetProps = {
  visible: boolean;
  habit: Habit | null;
  maxReached: boolean;
  onClose: () => void;
  onSubmit: (title: string) => void;
  onDelete: (habitId: string) => void;
};

export function HabitFormSheet({
  visible,
  habit,
  maxReached,
  onClose,
  onSubmit,
  onDelete,
}: HabitFormSheetProps) {
  const [title, setTitle] = useState(habit?.title ?? "");
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  const inputRef = useRef<{ blur: () => void; focus: () => void } | null>(null);
  const focusOnOpenRef = useRef(false);
  const keyboardVisibleRef = useRef(false);
  const insets = useSafeAreaInsets();
  const [foreground, placeholder, primary, background, border] = useCSSVariable(
    [
      "--color-foreground",
      "--color-placeholder",
      "--color-primary",
      "--color-background",
      "--color-border",
    ],
  ) as [string, string, string, string, string];
  useEffect(() => {
    if (visible) {
      sheetRef.current?.present();
    }
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      keyboardVisibleRef.current = false;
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

  useEffect(() => {
    if (!visible || Platform.OS !== "android") {
      return;
    }

    const measureOverlap = (keyboardTop: number) => {
      const node = contentRef.current;

      if (!node) {
        return;
      }

      node.measureInWindow((_x, y, _width, height) => {
        const overlap = Math.max(0, y + height - keyboardTop);

        setKeyboardOverlap(overlap > 0 ? overlap + 12 : 0);
      });
    };

    const showSubscription = Keyboard.addListener(
      "keyboardDidShow",
      (event) => {
        if (keyboardVisibleRef.current) {
          return;
        }

        keyboardVisibleRef.current = true;
        const keyboardTop = event.endCoordinates.screenY;

        requestAnimationFrame(() => measureOverlap(keyboardTop));
      },
    );
    const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
      keyboardVisibleRef.current = false;
      setKeyboardOverlap(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, [visible]);

  const handleDismiss = () => {
    focusOnOpenRef.current = false;
    setKeyboardOverlap(0);
    onClose();
  };

  const handleSheetChange = (index: number) => {
    if (index === -1) {
      focusOnOpenRef.current = false;
      return;
    }

    if (index === 0 && !focusOnOpenRef.current) {
      focusOnOpenRef.current = true;
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleSubmit = () => {
    const trimmed = title.trim();

    if (!trimmed || (!habit && maxReached)) {
      return;
    }

    onSubmit(trimmed);
    sheetRef.current?.dismiss();
  };

  const handleDelete = () => {
    if (!habit) {
      return;
    }

    sheetRef.current?.dismiss();
    onDelete(habit.id);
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

  return (
    <BottomSheetModal
      ref={sheetRef}
      enableDynamicSizing
      enablePanDownToClose
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      android_keyboardInputMode="adjustResize"
      backdropComponent={renderBackdrop}
      onDismiss={handleDismiss}
      onChange={handleSheetChange}
      backgroundStyle={{
        backgroundColor: background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      handleIndicatorStyle={{ backgroundColor: border }}
    >
      <BottomSheetView>
        <View style={{ paddingBottom: insets.bottom + 32 + keyboardOverlap }}>
          <View ref={contentRef} className="gap-4 px-5 pt-5">
            <View className="flex-row items-center justify-between">
              <AppText className="font-lexend-semibold text-[18px] text-foreground">
                {habit ? "Edit habit" : "New habit"}
              </AppText>
              <IconButton
                variant="ghost"
                accessibilityLabel="Close habit sheet"
                onPress={() => sheetRef.current?.dismiss()}
                icon={<X size={18} color={foreground} weight="bold" />}
              />
            </View>

            <View className="rounded-[14px] border border-border bg-surface">
              <BottomSheetTextInput
                ref={inputRef as never}
                placeholder="e.g. Read 10 pages"
                placeholderTextColor={placeholder}
                selectionColor={primary}
                cursorColor={primary}
                value={title}
                onChangeText={setTitle}
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                accessibilityLabel="Habit title"
                style={{
                  padding: 13,
                  fontFamily: "Lexend-Regular",
                  fontSize: 15,
                  color: foreground,
                }}
              />
            </View>

            <Button
              size="sm"
              fullWidth
              className="h-11"
              disabled={!title.trim() || (!habit && maxReached)}
              onPress={handleSubmit}
            >
              Save habit
            </Button>

            {habit ? (
              <Pressable
                onPress={handleDelete}
                hitSlop={8}
                accessible
                accessibilityRole="button"
                accessibilityLabel="Delete habit"
                className="items-center py-2"
              >
                <Text className="font-lexend-medium text-[13px] text-priority-high">
                  Delete habit
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
