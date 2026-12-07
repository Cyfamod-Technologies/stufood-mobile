import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "~/components/ui/button";
import { HeroBadge } from "~/components/ui/hero-badge";
import { Text } from "~/components/ui/text";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

type EmptyStateKind = "empty" | "error" | "offline";

interface EmptyStateProps {
  /** Picks the default icon and tone: nothing here yet, failed to load, or no connection. */
  kind?: EmptyStateKind;
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Quieter second action under the first (e.g. "Go home"). */
  secondaryLabel?: string;
  onSecondary?: () => void;
}

const KINDS: Record<
  EmptyStateKind,
  { icon: IconName; tone: "brand" | "error" }
> = {
  empty: { icon: "file-tray-outline", tone: "brand" },
  error: { icon: "alert-circle-outline", tone: "brand" },
  offline: { icon: "cloud-offline-outline", tone: "brand" },
};

// Empty, error and offline placeholder for lists and screens (no results,
// failed to load + retry, no connection): a 96px hero badge, a 20px title, a
// muted message and one action (the primary one is a small orange button for
// an empty state to act on, an outline "Retry" for errors).
export function EmptyState({
  kind = "empty",
  icon,
  title,
  message,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: EmptyStateProps) {
  const k = KINDS[kind];

  return (
    <View className="items-center gap-2.5 px-6 py-12">
      <HeroBadge
        icon={icon ?? k.icon}
        tone={k.tone}
        size={96}
        animated={false}
      />
      <Text variant="heading" className="mt-1.5 text-center text-xl leading-7">
        {title}
      </Text>
      {message ? (
        <Text
          tone="muted"
          className="max-w-[280px] text-center text-sm leading-5"
        >
          {message}
        </Text>
      ) : null}
      {actionLabel ? (
        <View className="mt-2">
          <Button
            variant={kind === "empty" ? "default" : "outline"}
            size="sm"
            onPress={onAction}
          >
            {actionLabel}
          </Button>
        </View>
      ) : null}
      {secondaryLabel ? (
        <Button variant="ghost" size="sm" onPress={onSecondary}>
          {secondaryLabel}
        </Button>
      ) : null}
    </View>
  );
}
