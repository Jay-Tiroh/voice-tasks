import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import { BlurView } from "expo-blur";
import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import {
  BackHandler,
  Keyboard,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable, useUniwind } from "uniwind";

import { useSheetBlurTarget } from "./SheetBlurTarget";

export type AppBottomSheetRef = {
  present: () => void;
  dismiss: () => void;
};

export type AppBottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  maxDynamicContentSize?: number;
  enablePanDownToClose?: boolean;
  enableContentPanningGesture?: boolean;
  enableHandlePanningGesture?: boolean;
  onChange?: (index: number) => void;
};

const KEYBOARD_GAP = 12;

export const AppBottomSheet = forwardRef<AppBottomSheetRef, AppBottomSheetProps>(
  function AppBottomSheet(
    {
      visible,
      onClose,
      children,
      maxDynamicContentSize,
      enablePanDownToClose = true,
      enableContentPanningGesture = true,
      enableHandlePanningGesture = true,
      onChange,
    },
    ref,
  ) {
    const sheetRef = useRef<ComponentRef<typeof BottomSheetModal>>(null);
    const contentRef = useRef<ComponentRef<typeof View>>(null);
    const presentedRef = useRef(false);
    const [keyboardOverlap, setKeyboardOverlap] = useState(0);
    const insets = useSafeAreaInsets();
    const { theme } = useUniwind();
    const blurTarget = useSheetBlurTarget();
    const [background, border] = useCSSVariable([
      "--color-background",
      "--color-border",
    ]) as [string, string];

    useImperativeHandle(
      ref,
      () => ({
        present: () => sheetRef.current?.present(),
        dismiss: () => sheetRef.current?.dismiss(),
      }),
      [],
    );

    useEffect(() => {
      if (visible) {
        Keyboard.dismiss();

        const frame = requestAnimationFrame(() => {
          presentedRef.current = true;
          sheetRef.current?.present();
        });

        return () => cancelAnimationFrame(frame);
      }

      if (presentedRef.current) {
        presentedRef.current = false;
        sheetRef.current?.dismiss();
      }
    }, [visible]);

    useEffect(() => {
      if (!visible) {
        setKeyboardOverlap(0);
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
        setKeyboardOverlap(0);
        return;
      }

      const measureOverlap = (keyboardTop: number) => {
        const node = contentRef.current;

        if (!node) {
          return;
        }

        node.measureInWindow((_x, y, _width, height) => {
          const overlap = Math.max(0, y + height - keyboardTop);

          setKeyboardOverlap(overlap > 0 ? overlap + KEYBOARD_GAP : 0);
        });
      };

      const showSubscription = Keyboard.addListener(
        "keyboardDidShow",
        (event) => {
          const keyboardTop = event.endCoordinates.screenY;

          requestAnimationFrame(() => measureOverlap(keyboardTop));
        },
      );
      const hideSubscription = Keyboard.addListener("keyboardDidHide", () => {
        setKeyboardOverlap(0);
      });

      return () => {
        showSubscription.remove();
        hideSubscription.remove();
      };
    }, [visible]);

    const handleDismiss = useCallback(() => {
      presentedRef.current = false;
      onClose();
    }, [onClose]);

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={0.16}
          pressBehavior="close"
        >
          <BlurView
            blurTarget={blurTarget ?? undefined}
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={25}
            tint={theme === "dark" ? "dark" : "light"}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </BottomSheetBackdrop>
      ),
      [blurTarget, theme],
    );

    return (
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        maxDynamicContentSize={maxDynamicContentSize}
        enablePanDownToClose={enablePanDownToClose}
        enableContentPanningGesture={enableContentPanningGesture}
        enableHandlePanningGesture={enableHandlePanningGesture}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        backdropComponent={renderBackdrop}
        onDismiss={handleDismiss}
        onChange={onChange}
        backgroundStyle={{
          backgroundColor: background,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
        }}
        handleIndicatorStyle={{ backgroundColor: border }}
      >
        <BottomSheetView>
          <View
            style={{
              paddingBottom: insets.bottom + 20 + keyboardOverlap,
            }}
          >
            <View ref={contentRef}>{children}</View>
          </View>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);
