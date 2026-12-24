import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { EaseView } from "react-native-ease/uniwind";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { tv } from "tailwind-variants";

import { useSheetContentPanningLock } from "@/shared/components/ui";

const ITEM_HEIGHT = 36;
const VISIBLE_ITEMS = 3;
const REPEAT_COUNT = 501;
const MIDDLE_COPY = Math.floor(REPEAT_COUNT / 2);
const SETTLE_DELAY = 120;

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 60 }, (_, index) => index);
const MERIDIEMS = ["AM", "PM"] as const;

type Meridiem = (typeof MERIDIEMS)[number];
type WheelItem = string | number;

const timeWheelStyles = tv({
  slots: {
    root: "gap-2 rounded-[22px] bg-surface p-3",
    row: "relative flex-row justify-center gap-2",
    band: "absolute inset-x-0 h-9 rounded-xl bg-primary-soft",
    column: "w-16",
    item: "text-center font-lexend-semibold text-lg text-foreground",
  },
  variants: {
    selected: {
      true: { item: "text-primary" },
      false: {},
    },
  },
  defaultVariants: {
    selected: false,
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

function positiveModulo(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

type WheelColumnProps<T extends WheelItem> = {
  items: readonly T[];
  selectedIndex: number;
  onIndexChange: (index: number) => void;
  renderLabel: (item: T) => string;
  loop?: boolean;
};

function WheelColumn<T extends WheelItem>({
  items,
  selectedIndex,
  onIndexChange,
  renderLabel,
  loop = true,
}: WheelColumnProps<T>) {
  const styles = timeWheelStyles();
  const baseLength = items.length;
  const [initialIndex] = useState(() => {
    const baseIndex = Math.max(0, Math.min(baseLength - 1, selectedIndex));

    return (loop ? MIDDLE_COPY * baseLength : 0) + baseIndex;
  });
  const data = useMemo<T[]>(() => {
    if (!loop) {
      return [...items];
    }

    const total = baseLength * REPEAT_COUNT;

    return Array.from(
      { length: total },
      (_, index) => items[index % baseLength]!,
    );
  }, [baseLength, items, loop]);
  const listRef = useRef<FlatList<T>>(null);
  const offsetRef = useRef(initialIndex * ITEM_HEIGHT);
  const draggingRef = useRef(false);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSelectedRef = useRef(selectedIndex);
  const lastHapticRef = useRef(selectedIndex);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearSettleTimer();
  }, [clearSettleTimer]);

  const triggerHaptic = useCallback((baseIndex: number) => {
    if (baseIndex === lastHapticRef.current) {
      return;
    }

    lastHapticRef.current = baseIndex;
    void Haptics.selectionAsync().catch(() => {});
  }, []);

  const baseIndexOf = useCallback(
    (rawIndex: number) =>
      loop ? positiveModulo(rawIndex, baseLength) : rawIndex,
    [baseLength, loop],
  );

  const settle = useCallback(
    (offset: number) => {
      const rawIndex = Math.round(offset / ITEM_HEIGHT);
      const clampedIndex = Math.max(0, Math.min(data.length - 1, rawIndex));
      const baseIndex = baseIndexOf(clampedIndex);

      if (loop) {
        const targetIndex = MIDDLE_COPY * baseLength + baseIndex;

        if (targetIndex !== clampedIndex) {
          listRef.current?.scrollToOffset({
            offset: targetIndex * ITEM_HEIGHT,
            animated: false,
          });
          offsetRef.current = targetIndex * ITEM_HEIGHT;
        }
      }

      triggerHaptic(baseIndex);

      if (baseIndex !== lastSelectedRef.current) {
        lastSelectedRef.current = baseIndex;
        onIndexChange(baseIndex);
      }
    },
    [baseIndexOf, baseLength, data.length, loop, onIndexChange, triggerHaptic],
  );

  const scheduleSettle = useCallback(() => {
    clearSettleTimer();
    settleTimerRef.current = setTimeout(() => {
      settleTimerRef.current = null;
      settle(offsetRef.current);
    }, SETTLE_DELAY);
  }, [clearSettleTimer, settle]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offset = event.nativeEvent.contentOffset.y;

    offsetRef.current = offset;
    const rawIndex = Math.round(offset / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(data.length - 1, rawIndex));

    triggerHaptic(baseIndexOf(clampedIndex));

    if (!draggingRef.current) {
      scheduleSettle();
    }
  };

  const handleScrollBeginDrag = () => {
    draggingRef.current = true;
    clearSettleTimer();
  };

  const handleScrollEndDrag = () => {
    draggingRef.current = false;
    scheduleSettle();
  };

  const handleMomentumScrollBegin = () => {
    clearSettleTimer();
  };

  const handleMomentumScrollEnd = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    clearSettleTimer();
    settle(event.nativeEvent.contentOffset.y);
  };

  const getItemLayout = useCallback(
    (_data: ArrayLike<T> | null | undefined, index: number) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    [],
  );

  const renderItem = ({ item, index }: { item: T; index: number }) => {
    const selected = baseIndexOf(index) === selectedIndex;

    return (
      <View
        className="items-center justify-center"
        style={{ height: ITEM_HEIGHT }}
      >
        <Text className={styles.item({ selected })}>{renderLabel(item)}</Text>
      </View>
    );
  };

  const nativeGesture = useMemo(
    () => Gesture.Native().shouldCancelWhenOutside(false),
    [],
  );

  return (
    <GestureDetector gesture={nativeGesture}>
      <FlatList
        ref={listRef}
        className={styles.column()}
        style={{ height: ITEM_HEIGHT * VISIBLE_ITEMS }}
        contentContainerStyle={{ paddingVertical: ITEM_HEIGHT }}
        data={data}
        keyExtractor={(item, index) => `${String(item)}-${index}`}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        initialScrollIndex={initialIndex}
        initialNumToRender={VISIBLE_ITEMS + 2}
        maxToRenderPerBatch={VISIBLE_ITEMS + 2}
        windowSize={5}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        nestedScrollEnabled
        scrollEventThrottle={16}
        onScroll={handleScroll}
        onScrollBeginDrag={handleScrollBeginDrag}
        onScrollEndDrag={handleScrollEndDrag}
        onMomentumScrollBegin={handleMomentumScrollBegin}
        onMomentumScrollEnd={handleMomentumScrollEnd}
      />
    </GestureDetector>
  );
}

export type TimeWheelProps = {
  hour: number;
  minute: number;
  onChange: (hour: number, minute: number) => void;
};

export function TimeWheel({ hour, minute, onChange }: TimeWheelProps) {
  useSheetContentPanningLock();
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
          loop={false}
        />
      </View>
    </EaseView>
  );
}
