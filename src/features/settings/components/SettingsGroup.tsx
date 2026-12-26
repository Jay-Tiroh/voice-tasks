import { Children, type ReactNode } from "react";
import { Text, View } from "react-native";
import { tv } from "tailwind-variants";

const settingsGroupStyles = tv({
  slots: {
    root: "gap-2",
    heading:
      "px-1 font-lexend-semibold text-[12px] leading-snug text-foreground-muted",
    body: "overflow-hidden rounded-[22px] bg-surface",
    item: "",
    separator: "border-t border-border",
    footer: "px-1",
  },
});

export type SettingsGroupProps = {
  heading: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function SettingsGroup({
  heading,
  children,
  footer,
  className,
}: SettingsGroupProps) {
  const styles = settingsGroupStyles();
  const items = Children.toArray(children);

  return (
    <View className={styles.root({ className })}>
      <Text accessibilityRole="header" className={styles.heading()}>
        {heading}
      </Text>
      <View className={styles.body()}>
        {items.map((item, index) => (
          <View
            key={index}
            className={index > 0 ? styles.separator() : undefined}
          >
            {item}
          </View>
        ))}
      </View>
      {footer ? <View className={styles.footer()}>{footer}</View> : null}
    </View>
  );
}
