import { ResponsiveGrid } from "~/components/content-column";
import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { Chip } from "~/components/ui/chip";
import { EmptyState } from "~/components/ui/empty-state";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { ScreenHeader } from "~/components/ui/screen-header";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useFoodNav } from "~/features/customer-food/navigation";
// DISABLED(plate): "Build your plate" is switched off. To re-enable,
// uncomment these imports and every DISABLED(plate) block below, and use the
// commented `plateRequests` instead of the empty list.
// import { PlateOrderCard } from "~/features/customer-plate/components/plate-order-card";
// import {
//   isBuildPlateEnabled,
//   isPlateApiLive,
// } from "~/features/customer-plate/flag";
// import { usePlateRequests } from "~/features/customer-plate/hooks";
// import type { PlateRequest } from "~/features/customer-plate/types";
// import { resolveStatus } from "~/features/customer-plate/utils";
import {
  formatClock,
  formatDay,
  formatNaira,
  itemsLabel,
} from "~/lib/utils/format";
import { notifySuccess } from "~/lib/utils/toast";
import { OrderStatusBadge } from "../components/status-badge";
import { ReviewSheet } from "../components/review-sheet";
import { useOrders, useReorder } from "../hooks";
import type { OrderSummary } from "../types";

type Filter = "all" | "active" | "delivered" | "cancelled";

const FILTERS: { label: string; value: Filter }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Delivered", value: "delivered" },
  { label: "Cancelled", value: "cancelled" },
];

function placedLabel(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toDateString() === new Date().toDateString()
    ? `Today ${formatClock(date)}`
    : formatDay(date);
}

function OrderCard({
  order,
  onOpen,
  onTrack,
  onRate,
  onReorder,
  reordering,
}: {
  order: OrderSummary;
  onOpen: () => void;
  onTrack: () => void;
  onRate: () => void;
  onReorder: () => void;
  reordering: boolean;
}) {
  const finished = order.status === "delivered" || order.status === "cancelled";
  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.code} from ${order.vendor.name}`}
    >
      <Card className="gap-3 p-3.5">
        <View className="flex-row items-center gap-3">
          <ShopLogo
            uri={order.vendor.logo}
            name={order.vendor.name}
            size={48}
          />
          <View className="min-w-0 flex-1">
            <Text variant="heading" numberOfLines={1}>
              {order.vendor.name}
            </Text>
            <Text variant="meta" numberOfLines={1}>
              {`#${order.code} · ${itemsLabel(order.itemCount)} · ${placedLabel(order.placedAt)}`}
            </Text>
          </View>
          <OrderStatusBadge status={order.status} />
        </View>
        <View className="h-px bg-divider" />
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="heading" className="text-[17px]">
            {formatNaira(order.total)}
          </Text>
          <View className="flex-row gap-2">
            {order.canRate ? (
              <Button size="sm" variant="soft" onPress={onRate}>
                Rate order
              </Button>
            ) : null}
            {finished ? (
              <Button
                size="sm"
                variant={order.canRate ? "outline" : "default"}
                loading={reordering}
                onPress={onReorder}
              >
                Reorder
              </Button>
            ) : (
              <Button size="sm" variant="outline" onPress={onTrack}>
                Track
              </Button>
            )}
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

// DISABLED(plate):
// const plateActive = (status: PlateRequest["status"]) =>
//   status === "awaiting_vendor" ||
//   status === "awaiting_payment" ||
//   (status === "confirmed" && !isPlateApiLive);
// const plateEnded = (status: PlateRequest["status"]) =>
//   status === "declined" ||
//   status === "expired" ||
//   status === "payment_expired" ||
//   status === "cancelled";

// Orders board: filter chips (All, Active, Delivered, Cancelled) and one card
// per order with vendor, code, items, time, status and total, Track for live
// orders and Rate order / Reorder for finished ones. Tapping a card opens the
// order detail. Plate requests (Build your plate) sit among them with their own
// statuses. Rate opens the review sheet; Reorder refills the cart.
export function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const [filter, setFilter] = useState<Filter>("all");
  const [rating, setRating] = useState<OrderSummary | null>(null);
  const active = useOrders("active");
  const past = useOrders("past");
  const pull = usePullToRefresh([active.refetch, past.refetch]);
  // DISABLED(plate):
  // const plates = usePlateRequests();
  const reorder = useReorder();

  const onReorder = (order: OrderSummary) =>
    reorder.mutate(order.id, {
      onSuccess: () => {
        notifySuccess({ message: "Items added to your cart" });
        nav.openCart();
      },
    });

  const loading = active.isLoading || past.isLoading;
  const failed = (active.isError || past.isError) && !loading;
  const activeOrders = active.data ?? [];
  const pastOrders = past.data ?? [];

  const orders: OrderSummary[] =
    filter === "all"
      ? [...activeOrders, ...pastOrders]
      : filter === "active"
        ? activeOrders
        : pastOrders.filter((o) =>
            filter === "delivered"
              ? o.status === "delivered"
              : o.status === "cancelled",
          );
  // DISABLED(plate):
  // const plateRequests = (isBuildPlateEnabled ? (plates.data ?? []) : []).filter(
  //   (p) => {
  //     const status = resolveStatus(p);
  //     return (
  //       filter === "all" ||
  //       (filter === "active" && plateActive(status)) ||
  //       (filter === "cancelled" && plateEnded(status))
  //     );
  //   },
  // );
  const plateRequests: never[] = [];
  const empty = !loading && orders.length === 0 && plateRequests.length === 0;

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
        paddingBottom: 24,
        paddingHorizontal: 20,
        gap: 14,
      }}
    >
      <ScreenHeader
        title="Orders"
        right={
          <RoundIconButton
            icon="notifications-outline"
            label="Notifications"
            onPress={nav.openNotifications}
          />
        }
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8 }}
        className="grow-0"
      >
        {FILTERS.map((f) => (
          <Chip
            key={f.value}
            label={f.label}
            selected={filter === f.value}
            onPress={() => setFilter(f.value)}
          />
        ))}
      </ScrollView>

      {loading ? (
        <View className="gap-3">
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-32 rounded-card" />
        </View>
      ) : failed ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Couldn't load your orders"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={() => {
            void active.refetch();
            void past.refetch();
          }}
        />
      ) : empty ? (
        <EmptyState
          icon="receipt-outline"
          title={
            filter === "all" || filter === "active"
              ? "No orders yet"
              : filter === "delivered"
                ? "No delivered orders yet"
                : "No cancelled orders"
          }
          message="Your orders will show up here."
          actionLabel="Browse food"
          onAction={() => router.replace("/(tabs)/home")}
        />
      ) : (
        <>
          {/* DISABLED(plate): see the imports above.
          {plateRequests.map((request) => (
            <PlateOrderCard
              key={`plate-${request.id}`}
              request={request}
              onPress={() =>
                router.push({
                  pathname: "/plate/request",
                  params: { id: String(request.id) },
                })
              }
            />
          ))}
          */}
          <ResponsiveGrid gap={14}>
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                reordering={reorder.isPending && reorder.variables === order.id}
                onOpen={() => nav.openOrder(order.id)}
                onTrack={() => nav.openTrack(order.id)}
                onRate={() => setRating(order)}
                onReorder={() => onReorder(order)}
              />
            ))}
          </ResponsiveGrid>
        </>
      )}

      <ReviewSheet order={rating} onClose={() => setRating(null)} />
    </ScrollView>
  );
}
