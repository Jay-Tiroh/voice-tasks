import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  View,
  type PressableProps,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

import type { ButtonVariant } from "./Button";

const iconButtonStyles = tv({
  slots: {
    base: "relative items-center justify-center overflow-hidden rounded-full",
    icon: "items-center justify-center",
    spinner: "absolute inset-0 items-center justify-center",
  },
  variants: {
    size: {
      md: { base: "h-9 w-9" },
      touch: { base: "h-11 w-11" },
    },
    variant: {
      primary: { base: "bg-primary shadow-sm" },
      secondary: { base: "bg-primary-soft shadow-sm" },
      ghost: { base: "bg-transparent shadow-none" },
      danger: { base: "bg-priority-high/10 shadow-sm" },
      surface: { base: "bg-surface shadow-sm" },
    },
    active: {
      true: { base: "bg-primary-soft shadow-sm" },
    },
    disabled: {
      true: { base: "bg-surface-muted shadow-none" },
    },
  },
  defaultVariants: {
    size: "md",
    variant: "primary",
    active: false,
    disabled: false,
  },
});

function getSpinnerColorClassName(variant: ButtonVariant, disabled: boolean) {
  if (disabled) {
    return "accent-foreground-muted";
  }

  if (variant === "primary") {
    return "accent-primary-foreground";
  }

  if (variant === "danger") {
    return "accent-priority-high";
  }

  return "accent-foreground";
}

const DEFAULT_HIT_SLOP = { top: 6, right: 6, bottom: 6, left: 6 };

export type IconButtonProps = Omit<
  PressableProps,
  "children" | "className" | "style" | "disabled" | "accessibilityLabel"
> & {
  icon: ReactNode;
  accessibilityLabel: string;
  variant?: ButtonVariant;
  size?: "md" | "touch";
  active?: boolean;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export function IconButton({
  icon,
  accessibilityLabel,
  variant = "primary",
  size = "md",
  active = false,
  loading = false,
  disabled = false,
  className,
  onPress,
  onPressIn,
  onPressOut,
  hitSlop,
  accessibilityState,
  ...rest
}: IconButtonProps) {
  const [pressed, setPressed] = useState(false);
  const isDisabled = disabled || loading;
  const styles = iconButtonStyles({
    size,
    variant,
    active,
    disabled: isDisabled,
  });

  const handlePressIn: NonNullable<PressableProps["onPressIn"]> = (event) => {
    setPressed(true);
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps["onPressOut"]> = (event) => {
    setPressed(false);
    onPressOut?.(event);
  };

  const spinnerColorClassName = getSpinnerColorClassName(variant, disabled);

  return (
    <EaseView
      className={styles.base({ className })}
      animate={{
        scale: pressed && !isDisabled ? 0.97 : 1,
        opacity: pressed && !isDisabled ? 0.92 : 1,
      }}
      transition={{ type: "timing", duration: 120, easing: "easeOut" }}
    >
      <View
        className={styles.icon({
          className: loading ? "opacity-0" : undefined,
        })}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {icon}
      </View>
      {loading ? (
        <View
          className={styles.spinner()}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <ActivityIndicator
            colorClassName={spinnerColorClassName}
            size="small"
          />
        </View>
      ) : null}
      <Pressable
        {...rest}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        hitSlop={hitSlop ?? DEFAULT_HIT_SLOP}
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{
          ...accessibilityState,
          disabled: isDisabled,
          busy: loading,
          selected: active,
        }}
        className="absolute inset-0"
      />
    </EaseView>
  );
}
