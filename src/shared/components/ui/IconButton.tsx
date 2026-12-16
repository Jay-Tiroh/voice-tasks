import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  View,
  type PressableProps,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

import type { ButtonSize, ButtonVariant } from "./Button";

const iconButtonStyles = tv({
  slots: {
    base: "relative items-center justify-center overflow-hidden rounded-full border-2",
    icon: "items-center justify-center",
    spinner: "absolute inset-0 items-center justify-center",
  },
  variants: {
    variant: {
      primary: { base: "border-primary bg-primary" },
      secondary: { base: "border-border bg-surface-muted" },
      outline: { base: "border-border bg-transparent" },
      ghost: { base: "border-transparent bg-transparent" },
      danger: { base: "border-priority-high bg-priority-high" },
    },
    size: {
      sm: { base: "h-12 w-12" },
      md: { base: "h-[52px] w-[52px]" },
      lg: { base: "h-14 w-14" },
    },
    active: {
      true: {},
    },
  },
  compoundVariants: [
    {
      variant: "primary",
      active: true,
      class: { base: "border-primary-foreground" },
    },
    {
      variant: "secondary",
      active: true,
      class: { base: "border-primary bg-primary" },
    },
    {
      variant: "outline",
      active: true,
      class: { base: "border-primary bg-primary" },
    },
    {
      variant: "ghost",
      active: true,
      class: { base: "bg-surface-muted" },
    },
    {
      variant: "danger",
      active: true,
      class: { base: "border-primary-foreground" },
    },
  ],
  defaultVariants: {
    variant: "primary",
    size: "md",
    active: false,
  },
});

function getSpinnerColorClassName(variant: ButtonVariant, active: boolean) {
  if (variant === "primary" || variant === "danger") {
    return "accent-primary-foreground";
  }

  if ((variant === "secondary" || variant === "outline") && active) {
    return "accent-primary-foreground";
  }

  return "accent-primary";
}

export type IconButtonProps = Omit<
  PressableProps,
  "children" | "className" | "style" | "disabled" | "accessibilityLabel"
> & {
  icon: ReactNode;
  accessibilityLabel: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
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
  accessibilityState,
  ...rest
}: IconButtonProps) {
  const [pressed, setPressed] = useState(false);
  const isDisabled = disabled || loading;
  const styles = iconButtonStyles({
    variant,
    size,
    active,
  });

  const handlePressIn: NonNullable<PressableProps["onPressIn"]> = (event) => {
    setPressed(true);
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps["onPressOut"]> = (event) => {
    setPressed(false);
    onPressOut?.(event);
  };

  const spinnerColorClassName = getSpinnerColorClassName(variant, active);

  return (
    <EaseView
      className={styles.base({ className })}
      animate={{
        scale: pressed && !isDisabled ? 0.94 : 1,
        opacity: isDisabled ? 0.5 : pressed ? 0.9 : 1,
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
