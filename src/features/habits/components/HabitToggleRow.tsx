import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { HabitCheck } from "./HabitCheck";

export type HabitToggleRowProps = {
  title: string;
  checked: boolean;
  onToggle: () => void;
  right?: ReactNode;
};

export function HabitToggleRow({
  title,
  checked,
  onToggle,
  right,
}: HabitToggleRowProps) {
  return (
    <View className="flex-row items-center justify-between">
      <Pressable
        onPress={onToggle}
        accessible
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        accessibilityLabel={title}
        className="flex-1 flex-row items-center gap-3 py-[5px]"
      >
        <HabitCheck checked={checked} />
        <Text
          numberOfLines={1}
          className={
            checked
              ? "flex-1 font-lexend-medium text-[15px] text-placeholder line-through"
              : "flex-1 font-lexend-medium text-[15px] text-foreground"
          }
        >
          {title}
        </Text>
      </Pressable>
      {right ? <View className="ml-3 shrink-0">{right}</View> : null}
    </View>
  );
}
