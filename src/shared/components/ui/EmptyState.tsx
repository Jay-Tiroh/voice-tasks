import type { ReactNode } from "react";
import { View } from "react-native";
import { tv } from "tailwind-variants";

import { AppText } from "./AppText";

const emptyStateStyles = tv({
  slots: {
    root: "items-center justify-center gap-3 p-6",
    icon: "h-14 w-14 items-center justify-center rounded-full bg-surface-muted",
    content: "items-center gap-1",
    title: "text-center",
    description: "text-center",
    action: "pt-2",
  },
});

export type EmptyStateProps = {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
  titleClassName?: string;
  descriptionClassName?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
  titleClassName,
  descriptionClassName,
}: EmptyStateProps) {
  const styles = emptyStateStyles();

  return (
    <View className={styles.root({ className })} accessible={false}>
      {icon ? (
        <View
          className={styles.icon()}
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {icon}
        </View>
      ) : null}
      <View className={styles.content()}>
        <AppText
          variant="heading"
          className={styles.title({ className: titleClassName })}
        >
          {title}
        </AppText>
        {description ? (
          <AppText
            variant="body"
            tone="muted"
            className={styles.description({ className: descriptionClassName })}
          >
            {description}
          </AppText>
        ) : null}
      </View>
      {action ? <View className={styles.action()}>{action}</View> : null}
    </View>
  );
}
