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
  "primary" | "secondary" | "ghost" | "danger" | "surface";

export type ButtonSize = "sm" | "md" | "lg";

const buttonStyles = tv({
  slots: {
    base: "relative flex-row items-center justify-center overflow-hidden rounded-full",
    content: "flex-row items-center justify-center gap-2",
    label: "font-lexend-semibold",
    icon: "shrink-0 items-center justify-center",
    spinner: "absolute inset-0 items-center justify-center",
  },
  variants: {
    variant: {
      primary: {
        base: "bg-primary shadow-sm",
        label: "text-primary-foreground",
      },
      secondary: {
        base: "bg-primary-soft shadow-sm",
        label: "text-foreground",
      },
      ghost: {
        base: "bg-transparent shadow-none",
        label: "text-foreground",
      },
      danger: {
        base: "bg-priority-high/10 shadow-sm",
        label: "text-priority-high",
      },
      surface: {
        base: "bg-surface shadow-sm",
        label: "text-foreground",
      },
    },
    size: {
      sm: {
        base: "h-8 px-3",
        content: "gap-1.5",
        label: "text-sm",
      },
      md: {
        base: "h-10 px-4",
        label: "text-base",
      },
      lg: {
        base: "h-12 px-5",
        label: "text-base",
      },
    },
    active: {
      true: {
        base: "bg-primary-soft shadow-sm",
        label: "text-foreground",
      },
    },
    disabled: {
      true: {
        base: "bg-surface-muted shadow-none",
        label: "text-foreground-muted",
      },
    },
    fullWidth: {
      true: {
        base: "w-full",
      },
    },
  },
  defaultVariants: {
    variant: "primary",
    size: "md",
    active: false,
    disabled: false,
    fullWidth: false,
  },
});

const buttonHitSlop: Record<
  ButtonSize,
  { top: number; right: number; bottom: number; left: number }
> = {
  sm: { top: 8, right: 4, bottom: 8, left: 4 },
  md: { top: 4, right: 4, bottom: 4, left: 4 },
  lg: { top: 0, right: 0, bottom: 0, left: 0 },
};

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
  hitSlop,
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
    disabled: isDisabled,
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
        hitSlop={hitSlop ?? buttonHitSlop[size]}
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
