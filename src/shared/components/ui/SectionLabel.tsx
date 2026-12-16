import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { tv, type VariantProps } from "tailwind-variants";

const sectionLabelStyles = tv({
  slots: {
    root: "flex-row items-center gap-3",
    line: "h-px flex-1 bg-border",
    label: "font-lexend-medium text-[13px] leading-snug",
  },
  variants: {
    tone: {
      muted: { label: "text-foreground-muted" },
      default: { label: "text-foreground" },
      primary: { label: "text-primary" },
      late: { label: "text-late" },
    },
  },
  defaultVariants: {
    tone: "muted",
  },
});

export type SectionLabelProps = VariantProps<typeof sectionLabelStyles> & {
  children: ReactNode;
  className?: string;
};

export function SectionLabel({ children, tone, className }: SectionLabelProps) {
  const styles = sectionLabelStyles({ tone });

  return (
    <View className={styles.root({ className })}>
      <View className={styles.line()} />
      <Text className={styles.label()}>{children}</Text>
      <View className={styles.line()} />
    </View>
  );
}
