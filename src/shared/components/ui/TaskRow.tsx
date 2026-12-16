import type { ReactNode } from "react";
import { View } from "react-native";
import { tv } from "tailwind-variants";

import { Checkbox } from "./Checkbox";

const taskRowStyles = tv({
  slots: {
    base: "rounded-3xl p-4 shadow-sm",
    content: "flex-row items-center gap-3",
    accessory: "shrink-0 items-center justify-center",
  },
  variants: {
    done: {
      true: {
        base: "bg-background shadow-none",
      },
      false: {
        base: "bg-surface",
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
  rightIcon?: ReactNode;
  className?: string;
  accessibilityLabel?: string;
};

export function TaskRow({
  title,
  done = false,
  onCheckedChange,
  rightIcon,
  className,
  accessibilityLabel,
}: TaskRowProps) {
  const styles = taskRowStyles({ done });

  return (
    <View className={styles.base({ className })}>
      <View className={styles.content()}>
        <Checkbox
          checked={done}
          onCheckedChange={onCheckedChange}
          label={title}
          accessibilityLabel={accessibilityLabel}
          className="flex-1"
        />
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
      </View>
    </View>
  );
}
