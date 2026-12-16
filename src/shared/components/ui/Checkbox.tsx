import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View, type PressableProps } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv, type VariantProps } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

import { useReducedMotion } from "@/shared/hooks/useReducedMotion";

const checkboxStyles = tv({
  slots: {
    root: "relative",
    content: "flex-row items-center gap-3",
    box: "items-center justify-center rounded-full border",
    label: "",
  },
  variants: {
    size: {
      sm: {
        root: "items-center justify-center",
        box: "h-[22px] w-[22px]",
        label: "font-lexend-medium text-[15px]",
      },
      md: {
        root: "min-h-12 min-w-12 justify-center",
        box: "h-6 w-6",
        label: "font-lexend-regular text-base",
      },
    },
    checked: {
      true: {
        box: "border-primary bg-primary",
        label: "text-foreground-muted line-through",
      },
      false: {
        box: "border-foreground-muted/50 bg-transparent",
        label: "text-foreground",
      },
    },
    disabled: {
      true: {
        box: "border-border bg-surface-muted",
        label: "text-foreground-muted",
      },
    },
  },
  defaultVariants: {
    size: "md",
    checked: false,
    disabled: false,
  },
});

export type CheckboxSize = NonNullable<
  VariantProps<typeof checkboxStyles>["size"]
>;

export type CheckboxProps = Omit<
  PressableProps,
  | "children"
  | "className"
  | "style"
  | "disabled"
  | "onPress"
  | "accessibilityLabel"
> & {
  checked: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  size?: CheckboxSize;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  accessibilityLabel?: string;
};

const COMPACT_HIT_SLOP = { top: 10, right: 10, bottom: 10, left: 10 };

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  size = "md",
  disabled = false,
  className,
  labelClassName,
  accessibilityLabel,
  onPressIn,
  onPressOut,
  accessibilityState,
  ...rest
}: CheckboxProps) {
  const [pressed, setPressed] = useState(false);
  const reducedMotion = useReducedMotion();
  const [checkColor, mutedColor] = useCSSVariable([
    "--color-primary-foreground",
    "--color-foreground-muted",
  ]) as [string, string];
  const styles = checkboxStyles({ size, checked, disabled });

  const handlePressIn: NonNullable<PressableProps["onPressIn"]> = (event) => {
    setPressed(true);
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps["onPressOut"]> = (event) => {
    setPressed(false);
    onPressOut?.(event);
  };

  const iconColor = disabled ? mutedColor : checkColor;
  const checkTransition = reducedMotion
    ? ({ type: "none" } as const)
    : ({ type: "timing", duration: 160, easing: "easeOut" } as const);

  return (
    <EaseView
      className={styles.root({ className })}
      animate={{
        scale: pressed && !disabled ? 0.96 : 1,
      }}
      transition={
        reducedMotion
          ? { type: "none" }
          : { type: "timing", duration: 120, easing: "easeOut" }
      }
    >
      <View
        className={styles.content()}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <View className={styles.box()}>
          <EaseView
            className="items-center justify-center"
            animate={{
              opacity: checked ? 1 : 0,
              scale: checked ? 1 : 0.55,
            }}
            transition={checkTransition}
          >
            <Ionicons
              name="checkmark"
              size={size === "sm" ? 13 : 14}
              color={typeof iconColor === "string" ? iconColor : undefined}
            />
          </EaseView>
        </View>
        {label ? (
          <Text className={styles.label({ className: labelClassName })}>
            {label}
          </Text>
        ) : null}
      </View>
      <Pressable
        {...rest}
        disabled={disabled}
        onPress={() => onCheckedChange?.(!checked)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        hitSlop={
          size === "sm" ? (rest.hitSlop ?? COMPACT_HIT_SLOP) : rest.hitSlop
        }
        accessible
        accessibilityRole="checkbox"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{
          ...accessibilityState,
          checked,
          disabled,
        }}
        className="absolute inset-0"
      />
    </EaseView>
  );
}
