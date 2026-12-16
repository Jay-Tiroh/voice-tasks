import { Text, type TextProps } from "react-native";
import { tv, type VariantProps } from "tailwind-variants";

const appTextStyles = tv({
  base: "text-foreground",
  variants: {
    variant: {
      display: "font-lexend-bold text-4xl leading-tight tracking-tight",
      hero: "font-lexend-bold text-[32px] leading-tight tracking-tight",
      title: "font-lexend-semibold text-2xl leading-tight tracking-tight",
      heading: "font-lexend-semibold text-lg leading-snug",
      body: "font-lexend-regular text-base leading-relaxed",
      label: "font-lexend-medium text-sm leading-snug",
      caption: "font-lexend-regular text-xs leading-normal",
    },
    tone: {
      default: "text-foreground",
      muted: "text-foreground-muted",
      primary: "text-primary",
      danger: "text-priority-high",
      late: "text-late",
    },
  },
  defaultVariants: {
    variant: "body",
    tone: "default",
  },
});

export type AppTextProps = Omit<TextProps, "className"> &
  VariantProps<typeof appTextStyles> & {
    className?: string;
  };

export function AppText({ variant, tone, className, ...rest }: AppTextProps) {
  return (
    <Text {...rest} className={appTextStyles({ variant, tone, className })} />
  );
}
