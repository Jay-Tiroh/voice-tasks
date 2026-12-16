import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { tv } from "tailwind-variants";

const headerStyles = tv({
  slots: {
    root: "relative overflow-hidden",
    tint: "absolute inset-0 bg-gradient-to-b from-header-tint to-background",
    glow: "absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-header-glow to-transparent opacity-80",
    leftGlow:
      "absolute -left-20 -top-36 h-[300px] w-[330px] rounded-full bg-gradient-to-br from-header-glow via-header-glow/40 to-transparent",
    rightGlow:
      "absolute -right-24 -top-32 h-[290px] w-[310px] rounded-full bg-gradient-to-bl from-header-tint via-header-tint/40 to-transparent",
    content: "relative",
  },
  variants: {
    variant: {
      default: {},
      corners: {},
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export type HeaderBackdropProps = Omit<ViewProps, "children" | "className"> & {
  children: ReactNode;
  className?: string;
  variant?: "default" | "corners";
};

export function HeaderBackdrop({
  children,
  className,
  variant = "default",
  ...rest
}: HeaderBackdropProps) {
  const styles = headerStyles({ variant });

  return (
    <View {...rest} className={styles.root({ className })}>
      {variant === "corners" ? (
        <>
          <View className={styles.leftGlow()} />
          <View className={styles.rightGlow()} />
        </>
      ) : (
        <>
          <View className={styles.tint()} />
          <View className={styles.glow()} />
        </>
      )}
      <View className={styles.content()}>{children}</View>
    </View>
  );
}
