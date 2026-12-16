import { useState } from "react";
import {
  ScrollView,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { tv } from "tailwind-variants";

const ITEM_HEIGHT = 36;
const VISIBLE_ITEMS = 3;

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);
const MERIDIEMS = ["AM", "PM"] as const;

type Meridiem = (typeof MERIDIEMS)[number];

const timeWheelStyles = tv({
  slots: {
    root: "gap-2 rounded-[22px] bg-surface p-3",
    row: "relative flex-row justify-center gap-2",
    band: "absolute inset-x-0 h-9 rounded-xl bg-primary-soft",
    column: "w-16",
    item: "text-center font-lexend-semibold text-lg text-foreground",
  },
});

function to12Hour(hour: number): number {
  return hour % 12 || 12;
}

function to24Hour(hour12: number, meridiem: Meridiem): number {
  if (meridiem === "AM") {
    return hour12 === 12 ? 0 : hour12;
  }

  return hour12 === 12 ? 12 : hour12 + 12;
}

type WheelColumnProps<T extends string | number> = {
  items: readonly T[];
  selectedIndex: number;
  onIndexChange: (index: number) => void;
  renderLabel: (item: T) => string;
};

function WheelColumn<T extends string | number>({
  items,
  selectedIndex,
  onIndexChange,
  renderLabel,
}: WheelColumnProps<T>) {
  const styles = timeWheelStyles();
  const [initialOffset] = useState(selectedIndex * ITEM_HEIGHT);

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.max(
      0,
      Math.min(
        items.length - 1,
        Math.round(event.nativeEvent.contentOffset.y / ITEM_HEIGHT),
      ),
    );

    if (index !== selectedIndex) {
      onIndexChange(index);
    }
  };

  return (
    <ScrollView
      className={styles.column()}
      style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS }}
      contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
      contentOffset={{ x: 0, y: initialOffset }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM_HEIGHT}
      decelerationRate="fast"
      nestedScrollEnabled
      onMomentumScrollEnd={handleScrollEnd}
      onScrollEndDrag={handleScrollEnd}
    >
      {items.map((item) => (
        <View
          key={String(item)}
          className="items-center justify-center"
          style={{ height: ITEM_HEIGHT }}
        >
          <Text className={styles.item()}>{renderLabel(item)}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

export type TimeWheelProps = {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
};

export function TimeWheel({ hour, minute, onChange }: TimeWheelProps) {
  const styles = timeWheelStyles();
  const hour12 = to12Hour(hour);
  const meridiem: Meridiem = hour < 12 ? "AM" : "PM";

  const handleHourChange = (index: number) => {
    onChange(to24Hour(HOURS[index] ?? 1, meridiem), minute);
  };

  const handleMinuteChange = (index: number) => {
    onChange(hour, MINUTES[index] ?? 0);
  };

  const handleMeridiemChange = (index: number) => {
    const nextMeridiem = MERIDIEMS[index] ?? "AM";

    onChange(to24Hour(hour12, nextMeridiem), minute);
  };

  return (
    <EaseView
      className={styles.root()}
      initialAnimate={{ opacity: 0, translateY: -6 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: "timing", duration: 180, easing: "easeOut" }}
    >
      <View className={styles.row()}>
        <View
          pointerEvents="none"
          className={styles.band()}
          style={{ top: ITEM_HEIGHT }}
        />
        <WheelColumn
          items={HOURS}
          selectedIndex={hour12 - 1}
          onIndexChange={handleHourChange}
          renderLabel={(value) => String(value)}
        />
        <WheelColumn
          items={MINUTES}
          selectedIndex={minute}
          onIndexChange={handleMinuteChange}
          renderLabel={(value) => String(value).padStart(2, "0")}
        />
        <WheelColumn
          items={MERIDIEMS}
          selectedIndex={meridiem === "AM" ? 0 : 1}
          onIndexChange={handleMeridiemChange}
          renderLabel={(value) => value}
        />
      </View>
    </EaseView>
  );
}
