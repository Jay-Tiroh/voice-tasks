import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  View,
  type PressableProps,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "danger";

export type ButtonSize = "sm" | "md" | "lg";

const buttonStyles = tv({
  slots: {
    base: "relative flex-row items-center justify-center overflow-hidden rounded-xl border-2",
    content: "flex-row items-center justify-center gap-2",
    label: "font-lexend-semibold",
    icon: "shrink-0 items-center justify-center",
    spinner: "absolute inset-0 items-center justify-center",
  },
  variants: {
    variant: {
      primary: {
        base: "border-primary bg-primary",
        label: "text-primary-foreground",
      },
      secondary: {
        base: "border-border bg-surface-muted",
        label: "text-foreground",
      },
      outline: {
        base: "border-border bg-transparent",
        label: "text-foreground",
      },
      ghost: {
        base: "border-transparent bg-transparent",
        label: "text-foreground",
      },
      danger: {
        base: "border-priority-high bg-priority-high",
        label: "text-primary-foreground",
      },
    },
    size: {
      sm: {
        base: "min-h-12 px-4 py-2",
        content: "gap-1.5",
        label: "text-sm",
      },
      md: {
        base: "min-h-[52px] px-5 py-3",
        label: "text-base",
      },
      lg: {
        base: "min-h-14 px-6 py-3",
        label: "text-lg",
      },
    },
    active: {
      true: {},
    },
    fullWidth: {
      true: {
        base: "w-full",
      },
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
      class: {
        base: "border-primary bg-primary",
        label: "text-primary-foreground",
      },
    },
    {
      variant: "outline",
      active: true,
      class: {
        base: "border-primary bg-primary",
        label: "text-primary-foreground",
      },
    },
    {
      variant: "ghost",
      active: true,
      class: {
        base: "bg-surface-muted",
        label: "text-primary",
      },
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
    fullWidth: false,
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

export type ButtonProps = Omit<
  PressableProps,
  "children" | "className" | "style" | "disabled"
> & {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  fullWidth?: boolean;
  active?: boolean;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  leftIcon,
  rightIcon,
  fullWidth = false,
  active = false,
  loading = false,
  disabled = false,
  className,
  onPress,
  onPressIn,
  onPressOut,
  accessibilityLabel,
  accessibilityState,
  ...rest
}: ButtonProps) {
  const [pressed, setPressed] = useState(false);
  const isDisabled = disabled || loading;
  const styles = buttonStyles({
    variant,
    size,
    active,
    fullWidth,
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
        scale: pressed && !isDisabled ? 0.97 : 1,
        opacity: isDisabled ? 0.5 : pressed ? 0.9 : 1,
      }}
      transition={{ type: "timing", duration: 120, easing: "easeOut" }}
    >
      <View
        className={styles.content({
          className: loading ? "opacity-0" : undefined,
        })}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {leftIcon ? (
          <View
            className={styles.icon()}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {leftIcon}
          </View>
        ) : null}
        <Text className={styles.label()} numberOfLines={1}>
          {children}
        </Text>
        {rightIcon ? (
          <View
            className={styles.icon()}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {rightIcon}
          </View>
        ) : null}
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
        accessibilityLabel={
          accessibilityLabel ??
          (typeof children === "string" ? children : undefined)
        }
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
