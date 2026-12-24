import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetView,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import type { BlurTint } from "expo-blur";
import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import {
  BackHandler,
  Keyboard,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useCSSVariable, useUniwind } from "uniwind";

import { getBlurModule } from "./blur-support";
import { useSheetBlurTarget } from "./SheetBlurTarget";

export type AppBottomSheetRef = {
  present: () => void;
  dismiss: () => void;
};

type SheetContentPanningContextValue = {
  acquireContentPanningLock: () => () => void;
};

const SheetContentPanningContext =
  createContext<SheetContentPanningContextValue | null>(null);

/**
 * Disables the enclosing sheet's content panning while the calling component is
 * mounted, so nested scrollables and wheels own their drag gestures. The
 * sheet's handle remains draggable.
 */
export function useSheetContentPanningLock() {
  const context = useContext(SheetContentPanningContext);

  useEffect(() => {
    if (!context) {
      return;
    }

    return context.acquireContentPanningLock();
  }, [context]);
}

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
const BLUR_INTENSITY = 50;
const BACKDROP_DIM_OPACITY = 0.16;

type SheetBackdropProps = BottomSheetBackdropProps & {
  blurTarget: RefObject<ComponentRef<typeof View> | null> | null;
  tint: BlurTint;
};

/**
 * Renders the blur outside of `BottomSheetBackdrop` so the backdrop's dim
 * opacity does not also attenuate the blur. The blur fades with the sheet
 * through `animatedIndex`.
 */
function SheetBlurBackdrop({
  blurTarget,
  tint,
  ...backdropProps
}: SheetBackdropProps) {
  const blurStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      backdropProps.animatedIndex.value,
      [-1, 0],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));
  const blurModule = getBlurModule();
  const BlurView = blurModule?.BlurView ?? null;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {BlurView ? (
        <Animated.View
          style={[StyleSheet.absoluteFill, blurStyle]}
          pointerEvents="none"
        >
          <BlurView
            blurTarget={blurTarget ?? undefined}
            // Android 11 and below have no RenderNode blur. `dimezisBlurView`
            // enables the Dimezis blur view there; SDK 31+ uses the same
            // render-node path as `dimezisBlurViewSdk31Plus`.
            blurMethod={
              Platform.OS === "android" ? "dimezisBlurView" : undefined
            }
            intensity={BLUR_INTENSITY}
            tint={tint}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        </Animated.View>
      ) : null}
      <BottomSheetBackdrop
        {...backdropProps}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={BACKDROP_DIM_OPACITY}
        pressBehavior="close"
      />
    </View>
  );
}

export const AppBottomSheet = forwardRef<
  AppBottomSheetRef,
  AppBottomSheetProps
>(function AppBottomSheet(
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
  const panningLocksRef = useRef(new Set<symbol>());
  const [contentPanningLocked, setContentPanningLocked] = useState(false);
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
      const frame = requestAnimationFrame(() => setKeyboardOverlap(0));

      return () => cancelAnimationFrame(frame);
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
      const frame = requestAnimationFrame(() => setKeyboardOverlap(0));

      return () => cancelAnimationFrame(frame);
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

  const acquireContentPanningLock = useCallback(() => {
    const id = Symbol("sheet-content-panning-lock");

    panningLocksRef.current.add(id);
    setContentPanningLocked(true);

    return () => {
      panningLocksRef.current.delete(id);

      if (panningLocksRef.current.size === 0) {
        setContentPanningLocked(false);
      }
    };
  }, []);

  const contentPanningContext = useMemo(
    () => ({ acquireContentPanningLock }),
    [acquireContentPanningLock],
  );

  const handleDismiss = useCallback(() => {
    presentedRef.current = false;
    onClose();
  }, [onClose]);

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <SheetBlurBackdrop
        {...props}
        blurTarget={blurTarget}
        tint={theme === "dark" ? "dark" : "light"}
      />
    ),
    [blurTarget, theme],
  );

  return (
    <SheetContentPanningContext.Provider value={contentPanningContext}>
      <BottomSheetModal
        ref={sheetRef}
        enableDynamicSizing
        maxDynamicContentSize={maxDynamicContentSize}
        enablePanDownToClose={enablePanDownToClose}
        enableContentPanningGesture={
          enableContentPanningGesture && !contentPanningLocked
        }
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
    </SheetContentPanningContext.Provider>
  );
});
