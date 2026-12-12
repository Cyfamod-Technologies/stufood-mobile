import { useEffect } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { BackButton } from "~/components/ui/back-button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { useFoodNav } from "~/features/customer-food/navigation";
import { useRoleStore } from "~/lib/stores/role-store";
import { useRiderNotifications } from "~/features/rider-account/hooks";
// DISABLED(plate): "Build your plate" is switched off. To re-enable,
// uncomment these imports and every DISABLED(plate) block below, use the
// commented `plateItems` instead of the empty list, and add `useState`
// (react) and `router` (expo-router) back.
// import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
// import { usePlateRequests } from "~/features/customer-plate/hooks";
// import { plateNotifications } from "~/features/customer-plate/notifications";
import { useMarkNotificationsRead, useNotifications } from "../hooks";
import type { AppNotification } from "../types";

const ICONS: Record<
  AppNotification["kind"],
  React.ComponentProps<typeof Ionicons>["name"]
> = {
  on_the_way: "bicycle-outline",
  confirmed: "checkmark-circle-outline",
  delivered: "checkmark",
  cancelled: "alert-circle-outline",
  message: "chatbubble-outline",
  assigned: "bicycle-outline",
  approved: "checkmark",
  info: "notifications-outline",
  plate_accepted: "checkmark-circle-outline",
  plate_declined: "close-circle-outline",
  plate_expired: "timer-outline",
};

// Tile colours: green for good news, red for a no, amber for a timeout and the
// brand tint for the rest. Icon and title always say the same thing.
const TONES: Record<
  AppNotification["kind"],
  {
    tile: string;
    icon: "brand-text" | "success-text" | "destructive-text" | "warning-text";
  }
> = {
  on_the_way: { tile: "bg-tint", icon: "brand-text" },
  confirmed: { tile: "bg-success-tint", icon: "success-text" },
  delivered: { tile: "bg-success-tint", icon: "success-text" },
  cancelled: { tile: "bg-destructive-tint", icon: "destructive-text" },
  message: { tile: "bg-tint", icon: "brand-text" },
  assigned: { tile: "bg-tint", icon: "brand-text" },
  approved: { tile: "bg-success-tint", icon: "success-text" },
  info: { tile: "bg-tint", icon: "brand-text" },
  plate_accepted: { tile: "bg-success-tint", icon: "success-text" },
  plate_declined: { tile: "bg-destructive-tint", icon: "destructive-text" },
  plate_expired: { tile: "bg-warning-tint", icon: "warning-text" },
};

export function NotificationRows({
  items,
  onOpen,
}: {
  items: AppNotification[];
  onOpen?: (item: AppNotification) => void;
}) {
  const colors = useThemeColors();
  return (
    <View>
      {items.map((item) => {
        const tone = TONES[item.kind];
        return (
          <Pressable
            key={item.id}
            disabled={!onOpen}
            onPress={() => onOpen?.(item)}
            accessibilityRole={onOpen ? "button" : undefined}
            accessibilityLabel={`${item.unread ? "Unread. " : ""}${item.title}. ${item.body}`}
            className="flex-row items-start gap-3 border-b border-divider py-3"
          >
            {item.vendorLogo ? (
              <ShopLogo uri={item.vendorLogo} name={item.title} size={40} />
            ) : (
              <View
                className={cn(
                  "h-10 w-10 items-center justify-center rounded-tile",
                  tone.tile,
                )}
              >
                <Ionicons
                  name={ICONS[item.kind]}
                  size={22}
                  color={colors[tone.icon]}
                />
              </View>
            )}
            <View className="min-w-0 flex-1 gap-0.5">
              <Text className="font-sans-bold text-[15px] leading-5">
                {item.title}
              </Text>
              <Text variant="meta" numberOfLines={3} className="leading-[18px]">
                {item.body}
              </Text>
              <Text variant="caption" className="mt-0.5">
                {item.ago === "now" ? "Just now" : `${item.ago} ago`}
              </Text>
            </View>
            {item.unread ? (
              <View className="mt-1.5 h-2 w-2 rounded-full bg-primary" />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

// Notifications board (customer and rider): back, then the notifications in one
// card, unread ones with an orange dot. Opening the screen marks them read.
export function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const role = useRoleStore((s) => s.role);
  const customer = useNotifications();
  const rider = useRiderNotifications();
  const markRead = useMarkNotificationsRead();
  // DISABLED(plate):
  // const plates = usePlateRequests();
  const query = role === "rider" ? rider : customer;
  const pull = usePullToRefresh([query.refetch]);
  // DISABLED(plate):
  // // Plate events come first: they are the ones with a clock on them.
  // const [now] = useState(() => Date.now());
  // const plateItems =
  //   role === "customer" && isBuildPlateEnabled
  //     ? plateNotifications(plates.data ?? [], now)
  //     : [];
  const plateItems: AppNotification[] = [];
  const items = [...plateItems, ...(query.data ?? [])];
  const hasUnread = items.some((n) => n.unread);

  // Mark everything read shortly after the list has been seen.
  useEffect(() => {
    if (role !== "customer" || !hasUnread) return;
    const timer = setTimeout(() => markRead.mutate(), 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, hasUnread]);

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={() => void pull.onRefresh()}
        />
      }
      className="flex-1 bg-transparent"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: 28,
        paddingHorizontal: 20,
        gap: 14,
      }}
    >
      <View className="flex-row items-center gap-3">
        <BackButton />
        <Text variant="headerTitle" className="flex-1 text-center">
          Notifications
        </Text>
        <View className="w-11" />
      </View>
      {query.isLoading ? (
        <View className="gap-3">
          <Skeleton className="h-16 rounded-card" />
          <Skeleton className="h-16 rounded-card" />
          <Skeleton className="h-16 rounded-card" />
        </View>
      ) : query.isError && plateItems.length === 0 ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Couldn't load notifications"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={() => void query.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="notifications-off-outline"
          title="Nothing new"
          message={
            role === "rider"
              ? "New deliveries and updates show up here."
              : "Order updates and replies from vendors show up here."
          }
        />
      ) : (
        <NotificationRows
          items={items}
          onOpen={
            role === "customer"
              ? (item) => {
                  // DISABLED(plate): plate events never appear while the
                  // feature is off; re-enable by restoring this branch:
                  // if (item.plateId) {
                  //   router.push({
                  //     pathname: "/plate/request",
                  //     params: { id: String(item.plateId) },
                  //   });
                  // } else
                  if (item.orderId) nav.openTrack(item.orderId);
                }
              : undefined
          }
        />
      )}
    </ScrollView>
  );
}
