import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Skeleton } from "~/components/ui/skeleton";
import { StatTile } from "~/components/ui/stat-tile";
import { useOrderCount } from "~/features/seller-orders/hooks";
import type { DeliveryStatus } from "~/features/seller-orders/types";

type IconName = React.ComponentProps<typeof StatTile>["icon"];

interface TileProps {
  label: string;
  icon: IconName;
  value: number | undefined;
  loading?: boolean;
  status: DeliveryStatus;
}

function Tile({ label, icon, value, loading, status }: TileProps) {
  const router = useRouter();

  return (
    <Pressable
      onPress={() =>
        router.navigate({
          pathname: "/orders",
          params: { status, t: String(Date.now()) },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value ?? "loading"}. Opens orders`}
      className="flex-1 active:opacity-90"
    >
      {loading ? (
        <Skeleton className="h-[122px] rounded-card" />
      ) : (
        <StatTile label={label} icon={icon} value={String(value ?? 0)} />
      )}
    </Pressable>
  );
}

function OrderCountTile({
  status,
  label,
  icon,
}: {
  status: DeliveryStatus;
  label: string;
  icon: IconName;
}) {
  const count = useOrderCount(status);
  // A failed count is left out rather than shown as a wrong number.
  if (count.isError) return null;
  return (
    <Tile
      label={label}
      icon={icon}
      status={status}
      loading={count.isPending}
      value={count.data?.count}
    />
  );
}

// Three tiles: new (pending) orders, orders on the way, delivered orders.
// Counts come from the orders list paginator totals; "delivered" is the exact
// figure from shop/info.
export function CounterTiles({ delivered }: { delivered: number }) {
  return (
    <View className="flex-row gap-2.5">
      <OrderCountTile
        status="pending"
        label="New orders"
        icon="notifications-outline"
      />
      <OrderCountTile
        status="on_the_way"
        label="On delivery"
        icon="bicycle-outline"
      />
      <Tile
        status="delivered"
        label="Delivered"
        icon="checkmark"
        value={delivered}
      />
    </View>
  );
}
