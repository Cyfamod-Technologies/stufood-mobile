import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "~/lib/utils/helpers";
import { useThemeColors } from "~/lib/colors";

type BadgeVariant =
  | "default"
  | "neutral"
  | "success"
  | "destructive"
  | "warning"
  | "outline"
  | "solid"
  | "dark";

type VariantStyle = {
  container: string;
  text: string;
  dot: string;
  icon:
    | "brand-text"
    | "neutral-text"
    | "success-text"
    | "destructive-text"
    | "warning-text"
    | "foreground"
    | "primary-foreground"
    | "inverse-foreground";
};

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  className?: string;
  textClassName?: string;
  dot?: boolean;
  /** Leading 14px icon (clock on "Pre-order", utensils on "Food"...). */
  icon?: React.ComponentProps<typeof Ionicons>["name"];
}

/**
 * Status pills from the boards: 24px tall, 10px padding, 12px bold, 1px
 * border. Tokens switch with the theme, so one map serves light and dark.
 * default = brand tint, neutral = grey (Open, On the way), success = Paid,
 * warning = Pending, destructive = Cancelled / Rejected, outline = white with
 * a hairline, solid = brand fill with white text ("New"), dark = inverse pill.
 */
const variantStyles: Record<BadgeVariant, VariantStyle> = {
  default: {
    container: "border-tint-border bg-tint",
    text: "text-brand-text",
    dot: "bg-primary",
    icon: "brand-text",
  },
  neutral: {
    container: "border-border bg-secondary",
    text: "text-neutral-text",
    dot: "bg-neutral-text",
    icon: "neutral-text",
  },
  success: {
    container: "border-success-border bg-success-tint",
    text: "text-success-text",
    dot: "bg-success",
    icon: "success-text",
  },
  destructive: {
    container: "border-destructive-border bg-destructive-tint",
    text: "text-destructive-text",
    dot: "bg-destructive",
    icon: "destructive-text",
  },
  warning: {
    container: "border-warning-border bg-warning-tint",
    text: "text-warning-text",
    dot: "bg-warning",
    icon: "warning-text",
  },
  outline: {
    container: "border-border-strong bg-field",
    text: "text-foreground",
    dot: "bg-muted-foreground",
    icon: "foreground",
  },
  solid: {
    container: "border-primary bg-primary",
    text: "text-primary-foreground",
    dot: "bg-primary-foreground",
    icon: "primary-foreground",
  },
  dark: {
    container: "border-inverse bg-inverse",
    text: "text-inverse-foreground",
    dot: "bg-inverse-foreground",
    icon: "inverse-foreground",
  },
};

export function Badge({
  label,
  variant = "default",
  className,
  textClassName,
  dot,
  icon,
}: BadgeProps) {
  const colors = useThemeColors();
  const styles = variantStyles[variant];

  return (
    <View
      className={cn(
        "h-6 flex-row items-center gap-1.5 self-start rounded-full border px-2.5",
        styles.container,
        className,
      )}
    >
      {dot && <View className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} />}
      {icon ? (
        <Ionicons name={icon} size={14} color={colors[styles.icon]} />
      ) : null}
      <Text
        className={cn(
          "font-sans-bold text-xs tabular-nums leading-[14px]",
          styles.text,
          textClassName,
        )}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}
