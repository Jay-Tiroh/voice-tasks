import { BottomSheetTextInput } from "@gorhom/bottom-sheet";
import type { ComponentRef } from "react";
import { forwardRef } from "react";
import type { TextInputProps } from "react-native";
import { Text, View } from "react-native";
import { useCSSVariable } from "uniwind";

export type SheetTextFieldProps = Omit<TextInputProps, "style"> & {
  label?: string;
  helper?: string;
  multiline?: boolean;
  inputClassName?: string;
  containerClassName?: string;
};

export const SheetTextField = forwardRef<
  ComponentRef<typeof BottomSheetTextInput>,
  SheetTextFieldProps
>(function SheetTextField(
  {
    label,
    helper,
    multiline = false,
    inputClassName,
    containerClassName,
    placeholderTextColor,
    accessibilityLabel,
    ...rest
  },
  ref,
) {
  const [foreground, placeholder, primary, border, surface] = useCSSVariable([
    "--color-foreground",
    "--color-placeholder",
    "--color-primary",
    "--color-border",
    "--color-surface",
  ]) as [string, string, string, string, string];

  return (
    <View className={containerClassName ?? "gap-1.5"}>
      {label ? (
        <Text className="font-lexend-medium text-sm leading-snug text-foreground">
          {label}
        </Text>
      ) : null}
      <View
        className="rounded-2xl border bg-surface px-3.5"
        style={{ borderColor: border, backgroundColor: surface }}
      >
        <BottomSheetTextInput
          ref={ref}
          placeholderTextColor={placeholderTextColor ?? placeholder}
          selectionColor={primary}
          cursorColor={primary}
          multiline={multiline}
          accessibilityLabel={accessibilityLabel ?? label}
          style={{
            paddingVertical: 12,
            fontFamily: "Lexend-Regular",
            fontSize: 16,
            color: foreground,
            minHeight: multiline ? 96 : undefined,
            textAlignVertical: multiline ? "top" : "center",
          }}
          className={inputClassName}
          {...rest}
        />
      </View>
      {helper ? (
        <Text className="font-lexend-regular text-xs text-foreground-muted">
          {helper}
        </Text>
      ) : null}
    </View>
  );
});
