import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { tv } from "tailwind-variants";

const headerStyles = tv({
  slots: {
    root: "relative overflow-hidden",
    tint: "absolute inset-0 bg-gradient-to-b from-header-tint to-background",
    glow: "absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-header-glow to-transparent opacity-80",
    content: "relative",
  },
});

export type HeaderBackdropProps = Omit<
  ViewProps,
  "children" | "className"
> & {
  children: ReactNode;
  className?: string;
};

export function HeaderBackdrop({
  children,
  className,
  ...rest
}: HeaderBackdropProps) {
  const styles = headerStyles();

  return (
    <View {...rest} className={styles.root({ className })}>
      <View className={styles.tint()} />
      <View className={styles.glow()} />
      <View className={styles.content()}>{children}</View>
    </View>
  );
}
