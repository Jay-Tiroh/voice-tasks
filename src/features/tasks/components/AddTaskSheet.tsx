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
import { BackHandler, Keyboard, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable } from "uniwind";

import { AppText, Button, IconButton } from "@/shared/components/ui";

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
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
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
    setTitle("");
    setKeyboardOverlap(0);
    onClose();
  };

  const handleSubmit = () => {
    const trimmed = title.trim();

    if (!trimmed) {
      return;
    }

    onSubmit(trimmed);
    setTitle("");
    sheetRef.current?.dismiss();
  };

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.4}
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
      backgroundStyle={{
        backgroundColor: background,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
      }}
      handleIndicatorStyle={{ backgroundColor: border }}
    >
      <BottomSheetView>
        <View style={{ paddingBottom: insets.bottom + 20 + keyboardOverlap }}>
          <View ref={contentRef} className="gap-4 px-5 pt-2">
            <View className="flex-row items-center justify-between">
              <AppText variant="heading">Add task</AppText>
              <IconButton
                variant="ghost"
                accessibilityLabel="Close add task sheet"
                onPress={() => sheetRef.current?.dismiss()}
                icon={<X size={18} color={foreground} weight="bold" />}
              />
            </View>

            <View className="gap-1.5">
              <AppText variant="label">Task title</AppText>
              <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-surface px-3.5">
                <BottomSheetTextInput
                  autoFocus
                  placeholder="What needs doing?"
                  placeholderTextColor={placeholder}
                  selectionColor={primary}
                  cursorColor={primary}
                  value={title}
                  onChangeText={setTitle}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit}
                  accessibilityLabel="Task title"
                  style={{
                    flex: 1,
                    paddingVertical: 12,
                    fontFamily: "Lexend-Regular",
                    fontSize: 16,
                    color: foreground,
                  }}
                />
              </View>
              <AppText variant="caption" tone="muted">
                Added to {dueLabel}
              </AppText>
            </View>

            <View className="flex-row gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onPress={() => sheetRef.current?.dismiss()}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={!title.trim()}
                onPress={handleSubmit}
              >
                Save
              </Button>
            </View>
          </View>
        </View>
      </BottomSheetView>
    </BottomSheetModal>
  );
}
