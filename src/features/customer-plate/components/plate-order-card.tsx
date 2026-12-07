import { Pressable, View } from "react-native";
import { ShopLogo } from "~/components/shop-logo";
import { formatCountdown, useCountdown } from "~/components/ui/countdown-timer";
import { Text } from "~/components/ui/text";
import { SHADOWS } from "~/lib/colors";
import { formatClock, formatDay } from "~/lib/utils/format";
import type { PlateRequest } from "../types";
import { plateSummary, resolveStatus } from "../utils";
import { PlateStatusBadge } from "./plate-parts";

// "Pay in 08:12" while the payment window is open; ticks by itself.
function PayIn({ endsAt }: { endsAt: number }) {
  const left = useCountdown(endsAt);
  return <>{` · Pay in ${formatCountdown(left)}`}</>;
}

function when(at: number): string {
  const date = new Date(at);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? `Today ${formatClock(date)}`
    : formatDay(date);
}

// A plate request in the Orders list (board "Orders, plate statuses"): "Plate ·
// Vendor", items and total, the time, the status pill, and for a declined plate
// the vendor's reason in one line. Tapping opens the request screen.
export function PlateOrderCard({
  request,
  onPress,
}: {
  request: PlateRequest;
  onPress: () => void;
}) {
  const status = resolveStatus(request);
  const reason =
    status === "declined" && request.decline
      ? request.decline.itemNames.length > 0
        ? `${request.decline.reason}: ${request.decline.itemNames.join(", ")}`
        : request.decline.reason
      : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Plate from ${request.vendor.name}, ${plateSummary(request)}`}
      style={SHADOWS.card}
      className="gap-2 rounded-card border border-card-border bg-card p-3.5 active:opacity-90"
    >
      <View className="flex-row items-center gap-3">
        <ShopLogo
          uri={request.vendor.logo}
          name={request.vendor.name}
          size={40}
        />
        <View className="min-w-0 flex-1">
          <Text
            variant="heading"
            numberOfLines={1}
            className="text-[15px] leading-5"
          >
            {`Plate · ${request.vendor.name}`}
          </Text>
          <Text variant="meta" numberOfLines={1}>
            {`${plateSummary(request)} · ${when(request.sentAt)}`}
            {status === "awaiting_payment" && request.payBy ? (
              <PayIn endsAt={request.payBy} />
            ) : null}
          </Text>
        </View>
        <PlateStatusBadge status={status} />
      </View>
      {reason ? (
        <Text className="font-sans-semibold text-meta text-destructive-text">
          {reason}
        </Text>
      ) : null}
    </Pressable>
  );
}
