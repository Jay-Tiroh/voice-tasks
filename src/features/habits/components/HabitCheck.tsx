import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";
import { useCSSVariable } from "uniwind";

export type HabitCheckProps = {
  checked: boolean;
};

export function HabitCheck({ checked }: HabitCheckProps) {
  const [primaryForeground] = useCSSVariable([
    "--color-primary-foreground",
  ]) as [string];

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={
        checked
          ? "h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-primary bg-primary"
          : "h-[22px] w-[22px] items-center justify-center rounded-full border-2 border-border"
      }
    >
      {checked ? (
        <Ionicons name="checkmark" size={14} color={primaryForeground} />
      ) : null}
    </View>
  );
}
