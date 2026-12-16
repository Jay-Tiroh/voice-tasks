import { useState, type ReactNode } from "react";
import { Pressable, Text, View, type PressableProps } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv, type VariantProps } from "tailwind-variants";

const chipStyles = tv({
  slots: {
    base: "relative flex-row items-center justify-center rounded-full shadow-sm",
    label: "font-lexend-medium text-sm",
  },
  variants: {
    size: {
      sm: {
        base: "h-10 px-3.5",
        label: "text-[13px]",
      },
      md: {
        base: "min-h-12 px-4",
      },
    },
    selected: {
      true: {
        base: "bg-primary shadow-sm",
        label: "text-primary-foreground",
      },
      false: {
        base: "bg-surface shadow-sm",
        label: "text-foreground",
      },
    },
    disabled: {
      true: {
        base: "bg-surface-muted shadow-none",
        label: "text-foreground-muted",
      },
    },
  },
  defaultVariants: {
    size: "md",
    selected: false,
    disabled: false,
  },
});

export type ChipSize = NonNullable<VariantProps<typeof chipStyles>["size"]>;

export type ChipProps = Omit<
  PressableProps,
  "children" | "className" | "style" | "disabled" | "onPress"
> & {
  children: ReactNode;
  selected?: boolean;
  onPress?: () => void;
  onSelectedChange?: (selected: boolean) => void;
  disabled?: boolean;
  size?: ChipSize;
  className?: string;
  labelClassName?: string;
};

export function Chip({
  children,
  selected = false,
  onPress,
  onSelectedChange,
  disabled = false,
  size = "md",
  className,
  labelClassName,
  onPressIn,
  onPressOut,
  accessibilityLabel,
  accessibilityState,
  ...rest
}: ChipProps) {
  const [pressed, setPressed] = useState(false);
  const styles = chipStyles({ size, selected, disabled });

  const handlePressIn: NonNullable<PressableProps["onPressIn"]> = (event) => {
    setPressed(true);
    onPressIn?.(event);
  };

  const handlePressOut: NonNullable<PressableProps["onPressOut"]> = (event) => {
    setPressed(false);
    onPressOut?.(event);
  };

  const handlePress = () => {
    onPress?.();
    onSelectedChange?.(!selected);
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
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Text
          className={styles.label({ className: labelClassName })}
          numberOfLines={1}
        >
          {children}
        </Text>
      </View>
      <Pressable
        {...rest}
        disabled={disabled}
        onPress={handlePress}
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
          selected,
          disabled,
        }}
        className="absolute inset-0"
      />
    </EaseView>
  );
}
