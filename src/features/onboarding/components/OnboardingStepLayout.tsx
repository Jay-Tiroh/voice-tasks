import type { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from "react-native";
import { tv } from "tailwind-variants";

const stepLayoutStyles = tv({
  slots: {
    root: "flex-1",
    scroll: "flex-1",
    content: "grow px-6 pb-6",
    body: "flex-1 items-center justify-center gap-6 py-4",
    footer: "gap-2 pt-4",
  },
});

export type OnboardingStepLayoutProps = {
  children: ReactNode;
  footer?: ReactNode;
  keyboardAvoiding?: boolean;
};

export function OnboardingStepLayout({
  children,
  footer,
  keyboardAvoiding = false,
}: OnboardingStepLayoutProps) {
  const styles = stepLayoutStyles();
  const content = (
    <ScrollView
      className={styles.scroll()}
      contentContainerClassName={styles.content()}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <View className={styles.body()}>{children}</View>
      {footer ? <View className={styles.footer()}>{footer}</View> : null}
    </ScrollView>
  );

  if (!keyboardAvoiding) {
    return content;
  }

  return (
    <KeyboardAvoidingView
      className={styles.root()}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      {content}
    </KeyboardAvoidingView>
  );
}
