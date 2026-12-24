import { BlurTargetView } from "expo-blur";
import {
  createContext,
  useContext,
  useRef,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import { View } from "react-native";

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
 * to live outside it, so sheets read this ref from context.
 */
export function SheetBlurTarget({ children }: SheetBlurTargetProps) {
  const targetRef = useRef<ComponentRef<typeof View>>(null);

  return (
    <SheetBlurTargetContext.Provider value={targetRef}>
      <BlurTargetView ref={targetRef} style={{ flex: 1 }}>
        {children}
      </BlurTargetView>
    </SheetBlurTargetContext.Provider>
  );
}
