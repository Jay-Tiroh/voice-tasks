import { useState, type ReactNode } from "react";
import { Pressable, View, type PressableProps } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

const fabStyles = tv({
  slots: {
    base: "relative h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-full bg-background shadow-float dark:bg-surface-muted",
    icon: "items-center justify-center",
  },
  variants: {
    disabled: {
      true: { base: "bg-surface-muted" },
    },
  },
  defaultVariants: {
    disabled: false,
  },
});

export type FabProps = Omit<
  PressableProps,
  "children" | "className" | "style" | "disabled" | "accessibilityLabel"
> & {
  icon: ReactNode;
  accessibilityLabel: string;
  disabled?: boolean;
  className?: string;
};

export function Fab({
  icon,
  accessibilityLabel,
  disabled = false,
  className,
  onPress,
  onPressIn,
  onPressOut,
  accessibilityState,
  ...rest
}: FabProps) {
  const [pressed, setPressed] = useState(false);
  const styles = fabStyles({ disabled });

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
        scale: pressed && !disabled ? 0.97 : 1,
        opacity: pressed && !disabled ? 0.92 : 1,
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
