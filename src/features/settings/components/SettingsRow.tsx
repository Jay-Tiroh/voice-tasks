import { CaretRight } from "phosphor-react-native";
import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

const settingsRowStyles = tv({
  slots: {
    base: "min-h-14 flex-row items-center gap-3 px-4 py-3",
    content: "flex-1 gap-0.5",
    label: "font-lexend-medium text-[15px] leading-snug text-foreground",
    description:
      "font-lexend-regular text-xs leading-normal text-foreground-muted",
    value: "font-lexend-medium text-[13px] leading-snug",
    accessory: "shrink-0",
  },
  variants: {
    valueTone: {
      default: { value: "text-foreground" },
      muted: { value: "text-foreground-muted" },
      primary: { value: "text-primary" },
      danger: { value: "text-priority-high" },
    },
    destructive: {
      true: { label: "text-priority-high" },
    },
    pressed: {
      true: { base: "bg-surface-muted" },
    },
    disabled: {
      true: { base: "opacity-50" },
    },
  },
  defaultVariants: {
    valueTone: "muted",
    destructive: false,
    pressed: false,
    disabled: false,
  },
});

export type SettingsRowProps = {
  label: string;
  description?: string;
  value?: string;
  valueTone?: "default" | "muted" | "primary" | "danger";
  right?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  destructive?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  className?: string;
};

export function SettingsRow({
  label,
  description,
  value,
  valueTone = "muted",
  right,
  onPress,
  showChevron = false,
  destructive = false,
  disabled = false,
  accessibilityLabel,
  className,
}: SettingsRowProps) {
  const [pressed, setPressed] = useState(false);
  const styles = settingsRowStyles({
    valueTone,
    destructive,
    pressed: pressed && !disabled,
    disabled,
  });
  const [mutedColor] = useCSSVariable([
    "--color-foreground-muted",
  ]) as [string];

  const content = (
    <>
      <View className={styles.content()}>
        <Text className={styles.label()}>{label}</Text>
        {description ? (
          <Text className={styles.description()}>{description}</Text>
        ) : null}
      </View>
      {right ? (
        <View className={styles.accessory()}>{right}</View>
      ) : value ? (
        <Text className={styles.value()}>{value}</Text>
      ) : null}
      {onPress && showChevron ? (
        <CaretRight size={18} color={mutedColor} weight="bold" />
      ) : null}
    </>
  );

  if (!onPress) {
    return <View className={styles.base({ className })}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      accessible
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ?? (value ? `${label}, ${value}` : label)
      }
      accessibilityState={{ disabled }}
      className={styles.base({ className })}
    >
      {content}
    </Pressable>
  );
}
