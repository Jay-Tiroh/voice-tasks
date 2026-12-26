import type { ReactNode } from "react";
import {
  ScrollView,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tv } from "tailwind-variants";

export type ScreenEdge = "top" | "right" | "bottom" | "left";

const screenStyles = tv({
  slots: {
    root: "flex-1 bg-background",
    content: "grow",
  },
});

const DEFAULT_EDGES: ScreenEdge[] = ["top", "right", "bottom", "left"];

export type ScreenProps = Omit<
  ViewProps,
  "children" | "className" | "style"
> & {
  children: ReactNode;
  className?: string;
  contentContainerClassName?: string;
  contentContainerStyle?: StyleProp<ViewStyle>;
  edges?: ScreenEdge[];
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Screen({
  children,
  className,
  contentContainerClassName,
  contentContainerStyle,
  edges = DEFAULT_EDGES,
  scroll = false,
  style,
  ...rest
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const styles = screenStyles();
  const insetStyle: ViewStyle = {
    paddingTop: edges.includes("top") ? insets.top : 0,
    paddingRight: edges.includes("right") ? insets.right : 0,
    paddingBottom: edges.includes("bottom") ? insets.bottom : 0,
    paddingLeft: edges.includes("left") ? insets.left : 0,
  };

  return (
    <View
      {...rest}
      className={styles.root({ className })}
      style={[insetStyle, style]}
    >
      {scroll ? (
        <ScrollView
          className="flex-1"
          contentContainerClassName={styles.content({
            className: contentContainerClassName,
          })}
          contentContainerStyle={contentContainerStyle}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        children
      )}
    </View>
  );
}
