import {
  createContext,
  useContext,
  useRef,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import { View } from "react-native";

import { getBlurModule } from "./blur-support";

type BlurTargetRef = RefObject<ComponentRef<typeof View> | null>;

const SheetBlurTargetContext = createContext<BlurTargetRef | null>(null);

export function useSheetBlurTarget(): BlurTargetRef | null {
  return useContext(SheetBlurTargetContext);
}

export type SheetBlurTargetProps = {
  children: ReactNode;
};

/**
 * Wraps the app content that sits behind bottom sheets. On Android, expo-blur
 * needs the blurred content to live inside a BlurTargetView and the BlurView
 * to live outside it, so sheets read this ref from context. If expo-blur is
 * not present in the installed build, this falls back to a plain View and the
 * sheets dim instead of blur.
 */
export function SheetBlurTarget({ children }: SheetBlurTargetProps) {
  const targetRef = useRef<ComponentRef<typeof View>>(null);
  const BlurTargetView = getBlurModule()?.BlurTargetView ?? null;

  return (
    <SheetBlurTargetContext.Provider value={targetRef}>
      {BlurTargetView ? (
        <BlurTargetView ref={targetRef} style={{ flex: 1 }}>
          {children}
        </BlurTargetView>
      ) : (
        <View ref={targetRef} style={{ flex: 1 }}>
          {children}
        </View>
      )}
    </SheetBlurTargetContext.Provider>
  );
}
