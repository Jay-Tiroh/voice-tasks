import { Switch, Text, View } from "react-native";
import { tv } from "tailwind-variants";
import { useCSSVariable } from "uniwind";

const settingsToggleRowStyles = tv({
  slots: {
    root: "min-h-14 flex-row items-center justify-between gap-3 px-4 py-3",
    content: "flex-1 gap-0.5",
    label: "font-lexend-medium text-[15px] leading-snug text-foreground",
    description:
      "font-lexend-regular text-xs leading-normal text-foreground-muted",
  },
});

export type SettingsToggleRowProps = {
  label: string;
  description?: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
  className?: string;
};

export function SettingsToggleRow({
  label,
  description,
  value,
  onValueChange,
  accessibilityLabel,
  className,
}: SettingsToggleRowProps) {
  const styles = settingsToggleRowStyles();
  const [primary, border, foreground, primaryForeground] = useCSSVariable([
    "--color-primary",
    "--color-border",
    "--color-foreground",
    "--color-primary-foreground",
  ]) as [string, string, string, string];

  return (
    <View className={styles.root({ className })}>
      <View className={styles.content()}>
        <Text className={styles.label()}>{label}</Text>
        {description ? (
          <Text className={styles.description()}>{description}</Text>
        ) : null}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: border, true: primary }}
        thumbColor={value ? primaryForeground : foreground}
        accessible
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityHint={description}
      />
    </View>
  );
}
