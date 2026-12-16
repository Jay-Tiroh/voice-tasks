import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View, type PressableProps } from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

const checkboxStyles = tv({
  slots: {
    root: "relative min-h-12 min-w-12 justify-center self-start",
    content: "flex-row items-center gap-3",
    box: "h-6 w-6 items-center justify-center rounded-md border-2",
    label: "font-lexend-regular text-base text-foreground",
  },
  variants: {
    checked: {
      true: { box: "border-primary bg-primary" },
      false: { box: "border-border bg-surface" },
    },
    disabled: {
      true: { root: "opacity-60" },
    },
  },
  defaultVariants: {
    checked: false,
    disabled: false,
  },
});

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
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  accessibilityLabel?: string;
};

export function Checkbox({
  checked,
  onCheckedChange,
  label,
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
  const checkColor = useCSSVariable("--color-primary-foreground");
  const styles = checkboxStyles({ checked, disabled });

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
      className={styles.root({ className })}
      animate={{
        scale: pressed && !disabled ? 0.98 : 1,
      }}
      transition={{ type: "timing", duration: 120, easing: "easeOut" }}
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
              scale: checked ? 1 : 0.6,
            }}
            transition={{ type: "timing", duration: 150, easing: "easeOut" }}
          >
            <Ionicons
              name="checkmark"
              size={16}
              color={typeof checkColor === "string" ? checkColor : undefined}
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
