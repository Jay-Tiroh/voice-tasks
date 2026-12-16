import { useState, type ReactNode } from "react";
import { Pressable, View, type PressableProps } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

const fabStyles = tv({
  slots: {
    base: "relative items-center justify-center overflow-hidden rounded-full",
    icon: "items-center justify-center",
  },
  variants: {
    tone: {
      surface: {
        base: "bg-background shadow-md dark:bg-surface-muted",
      },
      primary: {
        base: "bg-primary shadow-lg",
      },
    },
    size: {
      sm: { base: "h-10 w-10" },
      md: { base: "h-[52px] w-[52px]" },
      lg: { base: "h-14 w-14" },
    },
    disabled: {
      true: { base: "bg-surface-muted shadow-none" },
    },
  },
  defaultVariants: {
    tone: "surface",
    size: "md",
    disabled: false,
  },
});

export type FabProps = Omit<
  PressableProps,
  "children" | "className" | "style" | "disabled" | "accessibilityLabel"
> & {
  icon: ReactNode;
  accessibilityLabel: string;
  tone?: "surface" | "primary";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
};

export function Fab({
  icon,
  accessibilityLabel,
  tone = "surface",
  size = "md",
  disabled = false,
  className,
  onPress,
  onPressIn,
  onPressOut,
  accessibilityState,
  ...rest
}: FabProps) {
  const [pressed, setPressed] = useState(false);
  const styles = fabStyles({ tone, size, disabled });

  const handlePressIn: NonNullable<PressableProps["onPressIn"]> = (event) => {
    setPressed(true);
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps["onPressOut"]> = (event) => {
    setPressed(false);
    onPressOut?.(event);
  };

  return (
    <EaseView
      className={styles.base({ className })}
      animate={{
        scale: pressed && !disabled ? 0.96 : 1,
        opacity: pressed && !disabled ? 0.94 : 1,
      }}
      transition={{ type: "timing", duration: 120, easing: "easeOut" }}
    >
      <View
        className={styles.icon()}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      <Pressable
        {...rest}
        disabled={disabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{
          ...accessibilityState,
          disabled,
        }}
        className="absolute inset-0"
      />
    </EaseView>
  );
}
