import { ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { ActionBar } from "~/components/ui/action-bar";
import { BackButton } from "~/components/ui/back-button";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useFoodNav } from "~/features/customer-food/navigation";
import { formatNaira } from "~/lib/utils/format";
import { notifySuccess } from "~/lib/utils/toast";
import { OrderStatusBadge } from "../components/status-badge";
import { useOrder, useReorder } from "../hooks";

function Row({
  label,
  value,
  strong,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: "success";
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text
        className={
          strong ? "font-sans-bold text-[17px]" : "text-label text-foreground"
        }
      >
        {label}
      </Text>
      <Text
        className={
          strong
            ? "font-sans-bold text-[17px]"
            : tone === "success"
              ? "font-sans-bold text-label text-success-text"
              : "font-sans-bold text-label"
        }
      >
        {value}
      </Text>
    </View>
  );
}

// Order detail (board "Order detail"): vendor and status, each line with its
// variation and price, delivery, discount and total, payment and address, and
// the actions that fit the order: Track and Message while it is live, Reorder
// (and Rate) once it is finished.
export function OrderDetailScreen() {
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useOrder(Number(id));
  const reorder = useReorder();
  const order = query.data;
  const finished =
    order?.status === "delivered" || order?.status === "cancelled";

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 bg-transparent"
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: 24,
          paddingHorizontal: 20,
          gap: 14,
        }}
      >
        <View className="flex-row items-center gap-3">
          <BackButton />
          <Text variant="headerTitle" className="flex-1 text-center">
            {order ? `Order #${order.code}` : "Order"}
          </Text>
          <View className="min-w-11 items-end">
            {order ? <OrderStatusBadge status={order.status} /> : null}
          </View>
        </View>

        {query.isLoading ? (
          <View className="gap-3">
            <Skeleton className="h-56 rounded-card" />
            <Skeleton className="h-28 rounded-card" />
          </View>
        ) : query.isError || !order ? (
          <EmptyState
            kind="error"
            icon="cloud-offline-outline"
            title="Couldn't load this order"
            message="Check your connection and try again."
            actionLabel="Retry"
            onAction={() => void query.refetch()}
          />
        ) : (
          <>
            <Card className="gap-2.5 p-3.5">
              <View className="flex-row items-center gap-2.5">
                <ShopLogo
                  uri={order.vendor.logo}
                  name={order.vendor.name}
                  size={40}
                />
                <Text variant="heading">{order.vendor.name}</Text>
              </View>
              {order.items.map((line, i) => (
                <View key={`${line.name}-${i}`} className="gap-0.5">
                  <Row
                    label={`${line.quantity} x ${line.name}`}
                    value={formatNaira(line.lineTotal)}
                  />
                  {line.variation ? (
                    <Text variant="caption">{line.variation}</Text>
                  ) : null}
                </View>
              ))}
              <View className="h-px bg-divider" />
              <Row label="Delivery" value={formatNaira(order.deliveryFee)} />
              {order.discount > 0 ? (
                <Row
                  label="Discount"
                  value={`-${formatNaira(order.discount)}`}
                  tone="success"
                />
              ) : null}
              <Row label="Total" value={formatNaira(order.total)} strong />
            </Card>

            <Card className="gap-1.5 p-3.5">
              <Text className="font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                PAYMENT AND ADDRESS
              </Text>
              <View className="flex-row items-center gap-2">
                <Text className="text-label">
                  {order.paymentType === "cash"
                    ? order.mode === "delivery"
                      ? "Pay on delivery"
                      : "Pay at pickup"
                    : "Online payment"}
                </Text>
                <Badge
                  label={order.paymentStatus === "paid" ? "Paid" : "Unpaid"}
                  variant={
                    order.paymentStatus === "paid" ? "success" : "warning"
                  }
                />
              </View>
              <Text className="text-label">
                {order.mode === "delivery"
                  ? (order.address ?? "No address")
                  : order.mode === "pickup"
                    ? "Pickup at the vendor"
                    : "Dine in"}
              </Text>
            </Card>
          </>
        )}
      </ScrollView>

      {order ? (
        <ActionBar>
          {finished ? (
            <>
              <Button
                loading={reorder.isPending}
                onPress={() =>
                  reorder.mutate(order.id, {
                    onSuccess: () => {
                      notifySuccess({ message: "Items added to your cart" });
                      nav.openCart();
                    },
                  })
                }
              >
                Reorder
              </Button>
              <Button
                variant="outline"
                size="sm"
                onPress={() => nav.openChat(order.id)}
              >
                Help
              </Button>
            </>
          ) : (
            <>
              <Button onPress={() => nav.openTrack(order.id)}>
                Track order
              </Button>
              <Button
                variant="outline"
                size="sm"
                onPress={() => nav.openChat(order.id)}
              >
                Message vendor
              </Button>
            </>
          )}
        </ActionBar>
      ) : null}
    </View>
  );
}
