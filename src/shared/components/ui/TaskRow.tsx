import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { tv } from "tailwind-variants";

import { Checkbox } from "./Checkbox";

const taskRowStyles = tv({
  slots: {
    base: "h-[60px] flex-row items-center gap-3 rounded-[22px] px-4",
    content: "-mr-4 flex-1 flex-row items-center gap-3 self-stretch pr-4",
    title: "flex-1 font-lexend-medium text-[15px] leading-snug",
    accessory: "shrink-0 items-center justify-center",
  },
  variants: {
    done: {
      true: {
        base: "bg-surface/60",
        title: "text-foreground-muted line-through",
      },
      false: {
        base: "bg-surface",
        title: "text-foreground",
      },
    },
  },
  defaultVariants: {
    done: false,
  },
});

export type TaskRowProps = {
  title: string;
  done?: boolean;
  onCheckedChange?: (done: boolean) => void;
  onPress?: () => void;
  rightIcon?: ReactNode;
  className?: string;
  accessibilityLabel?: string;
};

export function TaskRow({
  title,
  done = false,
  onCheckedChange,
  onPress,
  rightIcon,
  className,
  accessibilityLabel,
}: TaskRowProps) {
  const styles = taskRowStyles({ done });

  return (
    <View className={styles.base({ className })}>
      <Checkbox
        size="sm"
        checked={done}
        onCheckedChange={onCheckedChange}
        accessibilityLabel={accessibilityLabel ?? title}
      />
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        accessible={Boolean(onPress)}
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={onPress ? `Open details for ${title}` : undefined}
        className={styles.content()}
      >
        <Text
          className={styles.title()}
          numberOfLines={1}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {title}
        </Text>
        {rightIcon ? (
          <View
            className={styles.accessory()}
            accessible={false}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {rightIcon}
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
