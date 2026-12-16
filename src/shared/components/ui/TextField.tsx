import { forwardRef, useState, type ReactNode } from "react";
import {
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from "react-native";
import { tv } from "tailwind-variants";

const textFieldStyles = tv({
  slots: {
    root: "gap-1.5",
    label: "font-lexend-medium text-sm text-foreground",
    field:
      "flex-row items-center gap-2 rounded-xl border-2 border-border bg-surface px-3.5",
    input:
      "flex-1 py-3 font-lexend-regular text-base text-foreground",
    icon: "shrink-0",
    helper: "font-lexend-regular text-xs text-foreground-muted",
    error: "font-lexend-regular text-xs text-priority-high",
  },
  variants: {
    focused: {
      true: {
        field: "border-primary",
      },
    },
    error: {
      true: {
        field: "border-priority-high",
      },
    },
    disabled: {
      true: {
        root: "opacity-60",
        field: "bg-surface-muted",
        input: "text-foreground-muted",
      },
    },
    multiline: {
      true: {
        field: "items-start",
        input: "min-h-24 py-3",
      },
    },
  },
  defaultVariants: {
    focused: false,
    error: false,
    disabled: false,
    multiline: false,
  },
});

export type TextFieldProps = Omit<
  TextInputProps,
  "className" | "editable" | "multiline"
> & {
  label?: string;
  helper?: string;
  error?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  disabled?: boolean;
  multiline?: boolean;
  className?: string;
  inputClassName?: string;
};

function HiddenIcon({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <View
      className={className}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </View>
  );
}

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(
  function TextField(
    {
      label,
      helper,
      error,
      leftIcon,
      rightIcon,
      disabled = false,
      multiline = false,
      className,
      inputClassName,
      onFocus,
      onBlur,
      style,
      accessibilityLabel,
      accessibilityState,
      ...rest
    },
    ref,
  ) {
    const [focused, setFocused] = useState(false);
    const hasError = Boolean(error);
    const styles = textFieldStyles({
      focused: focused && !hasError,
      error: hasError,
      disabled,
      multiline,
    });

    const handleFocus: NonNullable<TextInputProps["onFocus"]> = (event) => {
      setFocused(true);
      onFocus?.(event);
    };

    const handleBlur: NonNullable<TextInputProps["onBlur"]> = (event) => {
      setFocused(false);
      onBlur?.(event);
    };

    return (
      <View className={styles.root({ className })}>
        {label ? (
          <Text className={styles.label()}>{label}</Text>
        ) : null}
        <View className={styles.field()}>
          {leftIcon ? (
            <HiddenIcon className={styles.icon()}>{leftIcon}</HiddenIcon>
          ) : null}
          <TextInput
            ref={ref}
            placeholderTextColorClassName="accent-foreground-muted"
            selectionColorClassName="accent-primary"
            cursorColorClassName="accent-primary"
            selectionHandleColorClassName="accent-primary"
            {...rest}
            editable={!disabled}
            multiline={multiline}
            onFocus={handleFocus}
            onBlur={handleBlur}
            className={styles.input({ className: inputClassName })}
            style={
              multiline
                ? [style, { textAlignVertical: "top" as const }]
                : style
            }
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={error ?? helper}
            accessibilityState={{ ...accessibilityState, disabled }}
          />
          {rightIcon ? (
            <HiddenIcon className={styles.icon()}>{rightIcon}</HiddenIcon>
          ) : null}
        </View>
        {error ? (
          <Text
            className={styles.error()}
            accessibilityRole="alert"
            accessibilityLiveRegion="assertive"
          >
            {error}
          </Text>
        ) : helper ? (
          <Text
            className={styles.helper()}
            accessibilityLiveRegion="polite"
          >
            {helper}
          </Text>
        ) : null}
      </View>
    );
  },
);
