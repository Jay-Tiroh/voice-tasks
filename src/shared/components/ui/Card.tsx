import { View, type ViewProps } from "react-native";
import { tv, type VariantProps } from "tailwind-variants";

const cardStyles = tv({
  base: "rounded-2xl border border-border",
  variants: {
    variant: {
      default: "bg-surface",
      muted: "bg-surface-muted",
      outlined: "bg-transparent",
    },
    padding: {
      none: "",
      sm: "p-3",
      md: "p-4",
      lg: "p-6",
    },
  },
  defaultVariants: {
    variant: "default",
    padding: "md",
  },
});

export type CardProps = Omit<ViewProps, "className"> &
  VariantProps<typeof cardStyles> & {
    className?: string;
  };

export function Card({ variant, padding, className, ...rest }: CardProps) {
  return (
    <View
      {...rest}
      className={cardStyles({ variant, padding, className })}
    />
  );
}
