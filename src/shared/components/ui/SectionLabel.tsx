import type { ReactNode } from "react";
import { View } from "react-native";
import { tv } from "tailwind-variants";

import { AppText } from "./AppText";

const sectionLabelStyles = tv({
  slots: {
    root: "flex-row items-center gap-3",
    line: "h-px flex-1 bg-border",
  },
});

export type SectionLabelProps = {
  children: ReactNode;
  className?: string;
};

export function SectionLabel({ children, className }: SectionLabelProps) {
  const styles = sectionLabelStyles();

  return (
    <View className={styles.root({ className })}>
      <View className={styles.line()} />
      <AppText variant="label" tone="muted">
        {children}
      </AppText>
      <View className={styles.line()} />
    </View>
  );
}
