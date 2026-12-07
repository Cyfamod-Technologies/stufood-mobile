import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

type NoticeTone = "info" | "success" | "warning" | "error";

const TONES: Record<
  NoticeTone,
  {
    box: string;
    text: string;
    icon: React.ComponentProps<typeof Ionicons>["name"];
    color: "brand-text" | "success-text" | "warning-text" | "destructive-text";
  }
> = {
  info: {
    box: "border-tint-border bg-tint",
    text: "text-brand-text",
    icon: "information-circle",
    color: "brand-text",
  },
  success: {
    box: "border-success-border bg-success-tint",
    text: "text-success-text",
    icon: "checkmark-circle",
    color: "success-text",
  },
  warning: {
    box: "border-warning-border bg-warning-tint",
    text: "text-warning-text",
    icon: "warning",
    color: "warning-text",
  },
  error: {
    box: "border-destructive-border bg-destructive-tint",
    text: "text-destructive-text",
    icon: "alert-circle",
    color: "destructive-text",
  },
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: string;
  children?: ReactNode;
  /** Trailing text action ("Retry", "Restart"). */
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

// Inline banner for form-level and screen-level feedback (wrong password,
// "closed right now", payment failed, offline, update ready…): 14px radius,
// 1px tinted border, 12/14px padding, 14/18 bold title over 13/18 text, and an
// optional trailing action.
export function Notice({
  tone = "info",
  title,
  children,
  actionLabel,
  onAction,
  className,
}: NoticeProps) {
  const colors = useThemeColors();
  const t = TONES[tone];

  return (
    <View
      accessibilityRole="alert"
      className={cn(
        "flex-row items-start gap-3 rounded-field border px-3.5 py-3",
        t.box,
        className,
      )}
    >
      <Ionicons name={t.icon} size={22} color={colors[t.color]} />
      <View className="flex-1 gap-0.5">
        {title ? (
          <Text variant="label" className={cn("font-sans-bold", t.text)}>
            {title}
          </Text>
        ) : null}
        {children ? (
          <Text
            variant="caption"
            className={cn(
              title
                ? "font-sans-medium text-meta"
                : "font-sans-semibold text-label",
              t.text,
            )}
          >
            {children}
          </Text>
        ) : null}
      </View>
      {actionLabel ? (
        <Pressable
          onPress={onAction}
          accessibilityRole="button"
          hitSlop={10}
          className="min-h-[22px] justify-center"
        >
          <Text className={cn("font-sans-bold text-meta", t.text)}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}
