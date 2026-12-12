import { Pressable, View } from "react-native";
import { Text } from "~/components/ui/text";
import { Badge } from "~/components/ui/badge";
import { Skeleton } from "~/components/ui/skeleton";
import { SHADOWS } from "~/lib/colors";
import { DELIVERY_LABELS } from "../constants";
import { formatOrderDate } from "../utils";
import type { OrderSummary } from "../types";
import { DeliveryStatusBadge, PaymentStatusBadge } from "./status-badge";

interface OrderCardProps {
  order: OrderSummary;
  onPress: (order: OrderSummary) => void;
}

// Row of the orders list: code (+ "New" while pending), customer and items,
// date and total, then the delivery and payment badges.
export function OrderCard({ order, onPress }: OrderCardProps) {
  const date = formatOrderDate(order.date);

  return (
    <Pressable
      onPress={() => onPress(order)}
      accessibilityRole="button"
      accessibilityLabel={`Order ${order.code}${order.customer ? ` for ${order.customer}` : ""}, ${order.total}, ${DELIVERY_LABELS[order.deliveryStatus]}, ${order.paymentStatus}. Opens order details`}
      style={SHADOWS.card}
      className="gap-2.5 rounded-card border border-card-border bg-card px-4 py-3.5 active:opacity-90"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="heading" className="flex-1" numberOfLines={1}>
          #{order.code}
        </Text>
        {order.deliveryStatus === "pending" ? <Badge label="New" /> : null}
        <DeliveryStatusBadge status={order.deliveryStatus} />
      </View>
      {order.customer || order.items ? (
        <Text variant="meta" numberOfLines={1}>
          {[order.customer, order.items].filter(Boolean).join(" · ")}
        </Text>
      ) : null}
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="meta">Placed {date}</Text>
        <View className="flex-row items-center gap-2">
          <Text variant="heading">{order.total}</Text>
          <PaymentStatusBadge status={order.paymentStatus} />
        </View>
      </View>
    </Pressable>
  );
}

export function OrderCardSkeleton() {
  return (
    <View className="gap-3 rounded-card border border-card-border bg-card px-4 py-3.5">
      <Skeleton className="h-4 w-40" />
      <View className="flex-row items-end justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-6 w-24" />
      </View>
      <View className="flex-row gap-2">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </View>
    </View>
  );
}
