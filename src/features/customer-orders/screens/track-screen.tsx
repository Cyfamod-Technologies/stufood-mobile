import { useState } from "react";
import { Linking, Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { Avatar } from "~/components/ui/avatar";
import { BackButton } from "~/components/ui/back-button";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { Notice } from "~/components/ui/notice";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Skeleton } from "~/components/ui/skeleton";
import { StatusTimeline } from "~/components/ui/status-timeline";
import { Text } from "~/components/ui/text";
import { useFoodNav } from "~/features/customer-food/navigation";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "~/lib/utils/format";
import { TrackMap } from "../components/track-map";
import { ReviewSheet } from "../components/review-sheet";
import { statusLabel } from "../components/status-badge";
import { useOrder, useReorder, useTracking } from "../hooks";
import type { TrackStep } from "../types";

// Timeline steps from the tracking response: the current step is the first one
// that is not done yet (all done = delivered).
function timelineOf(steps: TrackStep[]) {
  const current = steps.findIndex((step) => step.state !== "done");
  return {
    steps: steps.map((step) => ({
      title: step.title,
      subtitle: step.subtitle ?? undefined,
    })),
    current: current === -1 ? steps.length : current,
  };
}

// Track order board: the map on top with Back floating over it and a white
// sheet rising from its bottom edge: the status and time left, the timeline
// (Confirmed, Ready for pickup, Picked up, On the way, Delivered), the rider with a call button,
// "Message <vendor>" and "Order summary" (a sheet). Delivered orders offer
// "Rate your order", cancelled ones show why with "Order again". The tracking
// request repeats every few seconds, so the steps and the rider dot move.
export function TrackScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const { id } = useLocalSearchParams<{ id: string }>();
  const orderId = Number(id);
  const tracking = useTracking(orderId);
  const order = useOrder(orderId);
  const [summary, setSummary] = useState(false);
  const [rating, setRating] = useState(false);
  const reorder = useReorder();

  const data = tracking.data;
  const detail = order.data;

  const cancelled = data?.order.status === "cancelled";
  const delivered = data?.order.status === "delivered";
  const noMap = cancelled || !data?.mapImage;
  const timeline = data ? timelineOf(data.steps) : null;

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 bg-transparent"
        contentContainerStyle={{ flexGrow: 1 }}
      >
        {tracking.isLoading ? (
          <View className="gap-3 px-5" style={{ paddingTop: insets.top + 12 }}>
            <Skeleton className="h-60 rounded-card" />
            <Skeleton className="h-52 rounded-card" />
            <Skeleton className="h-20 rounded-card" />
          </View>
        ) : tracking.isError || !data || !timeline ? (
          <View style={{ paddingTop: insets.top + 12 }} className="gap-3 px-5">
            <BackButton />
            <EmptyState
              kind="error"
              icon="cloud-offline-outline"
              title="Couldn't load this order"
              message="Check your connection and try again."
              actionLabel="Retry"
              onAction={() => void tracking.refetch()}
            />
          </View>
        ) : (
          <>
            <View>
              {/* Paints the pull-down (overscroll) area above the header in
                  the header colour, so no seam shows when the list bounces. */}
              <View
                className="absolute inset-x-0 bg-tint-deep"
                style={{ top: -1000, height: 1000 }}
              />
              {/* No map (cancelled, or the API sends no map image): a plain
                  bar keeps the title below the status bar and leaves room
                  for the back button. It is 28px taller than the visible
                  bar because the sheet below overlaps it by that much
                  (`-mt-7`): the sheet's rounded corners then sit on the
                  bar's colour, and the button stays fully visible. */}
              {noMap ? (
                <View
                  style={{ height: insets.top + 64 + 28 }}
                  className="bg-tint-deep"
                />
              ) : (
                <TrackMap tracking={data} />
              )}
              <View className="absolute left-5" style={{ top: insets.top + 8 }}>
                <BackButton />
              </View>
            </View>

            <View
              style={SHADOWS.sheet}
              className="-mt-7 flex-1 gap-3.5 rounded-t-[28px] bg-background px-5 pb-10 pt-3"
            >
              <View className="h-[5px] w-11 self-center rounded-full bg-border-strong" />
              <View className="flex-row items-center justify-between gap-3">
                <Text variant="title">
                  {delivered
                    ? "Delivered"
                    : cancelled
                      ? "Order cancelled"
                      : statusLabel(data.order.status)}
                </Text>
                {delivered ? (
                  <Badge label="Delivered" variant="success" icon="checkmark" />
                ) : cancelled ? (
                  <Badge label="Cancelled" variant="destructive" />
                ) : data.etaMinutes != null && data.etaMinutes > 0 ? (
                  <Badge
                    label={`${data.etaMinutes} min`}
                    variant="default"
                    icon="time-outline"
                  />
                ) : null}
              </View>
              <View className="flex-row items-center gap-2">
                <ShopLogo
                  uri={data.order.vendor.logo}
                  name={data.order.vendor.name}
                  size={24}
                />
                <Text variant="meta" className="font-sans-semibold">
                  {`#${data.order.code} · ${data.order.vendor.name}`}
                </Text>
              </View>

              {cancelled ? (
                <>
                  <Notice
                    tone="error"
                    title={`Cancelled by ${data.order.vendor.name}`}
                  >
                    {`You were not charged. Any online payment is refunded.`}
                  </Notice>
                  <Button
                    loading={reorder.isPending}
                    onPress={() =>
                      reorder.mutate(orderId, {
                        onSuccess: () => nav.openCart(),
                      })
                    }
                  >
                    Order again
                  </Button>
                  <Button variant="ghost" onPress={() => nav.openChat(orderId)}>
                    Help
                  </Button>
                </>
              ) : (
                <StatusTimeline
                  steps={timeline.steps}
                  current={timeline.current}
                />
              )}

              {data.rider && !cancelled ? (
                <Card className="flex-row items-center gap-3.5 p-3.5">
                  <Avatar
                    src={data.rider.avatar}
                    name={data.rider.name}
                    size="lg"
                  />
                  <View className="min-w-0 flex-1">
                    <Text variant="heading" className="text-[15px] leading-5">
                      {data.rider.name}
                    </Text>
                    <Text variant="meta">{data.rider.vehicle}</Text>
                  </View>
                  <RoundIconButton
                    icon="call-outline"
                    label={`Call ${data.rider.name}`}
                    onPress={() =>
                      void Linking.openURL(
                        `tel:${data.rider?.phone.replace(/\s/g, "")}`,
                      )
                    }
                  />
                </Card>
              ) : null}

              {delivered && data.order.canRate ? (
                <Button onPress={() => setRating(true)}>Rate your order</Button>
              ) : null}

              <Card className="overflow-hidden p-0">
                <Pressable
                  onPress={() => nav.openChat(orderId)}
                  accessibilityRole="button"
                  className="min-h-16 flex-row items-center gap-3.5 border-b border-divider px-4 py-2.5 active:bg-muted"
                >
                  <ShopLogo
                    uri={data.order.vendor.logo}
                    name={data.order.vendor.name}
                    size={40}
                  />
                  <View className="min-w-0 flex-1">
                    <Text
                      variant="heading"
                      numberOfLines={1}
                      className="text-base leading-[22px]"
                    >
                      {`Message ${data.order.vendor.name}`}
                    </Text>
                    <Text variant="meta">Ask about your order</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.subtle}
                  />
                </Pressable>
                <Pressable
                  onPress={() => setSummary(true)}
                  accessibilityRole="button"
                  className="min-h-16 flex-row items-center gap-3.5 px-4 py-2.5 active:bg-muted"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-tile bg-tint">
                    <Ionicons
                      name="bag-handle-outline"
                      size={20}
                      color={colors["brand-text"]}
                    />
                  </View>
                  <View className="min-w-0 flex-1">
                    <Text
                      variant="heading"
                      className="text-base leading-[22px]"
                    >
                      Order summary
                    </Text>
                    <Text variant="meta">{data.itemsLabel}</Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={20}
                    color={colors.subtle}
                  />
                </Pressable>
              </Card>
            </View>
          </>
        )}
      </ScrollView>

      <BottomSheet
        visible={summary}
        onClose={() => setSummary(false)}
        title="Order summary"
        subtitle={
          detail ? `#${detail.code} · ${detail.vendor.name}` : undefined
        }
      >
        {detail ? (
          <View className="gap-3">
            <Card className="gap-0 p-0">
              {detail.items.map((item, index) => (
                <View
                  key={`${item.name}-${index}`}
                  className={cn(
                    "flex-row items-start justify-between gap-3 px-4 py-3",
                    index < detail.items.length - 1 &&
                      "border-b border-divider",
                  )}
                >
                  <View className="min-w-0 flex-1">
                    <Text className="font-sans-bold text-[15px]">
                      {item.name}
                    </Text>
                    <Text variant="meta" numberOfLines={2}>
                      {[item.variation, `Qty ${item.quantity}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </Text>
                  </View>
                  <Text className="font-sans-bold text-[15px]">
                    {formatNaira(item.lineTotal)}
                  </Text>
                </View>
              ))}
            </Card>
            <Card className="gap-2.5">
              <Row label="Subtotal" value={formatNaira(detail.subtotal)} />
              <Row
                label="Delivery fee"
                value={formatNaira(detail.deliveryFee)}
              />
              <Row label="Discount" value={formatNaira(detail.discount)} />
              <View className="flex-row items-center justify-between border-t border-divider pt-2.5">
                <Text variant="heading" className="text-base">
                  Total
                </Text>
                <Text className="font-sans-extrabold text-xl">
                  {formatNaira(detail.total)}
                </Text>
              </View>
            </Card>
            <View className="min-h-12 flex-row items-center justify-between rounded-card border border-border bg-card px-4">
              <Text className="font-sans-semibold text-sm">Payment</Text>
              <Badge
                label={
                  detail.paymentType === "online"
                    ? detail.paymentStatus === "paid"
                      ? "Paid online"
                      : "Pay online"
                    : detail.paymentStatus === "paid"
                      ? "Paid in cash"
                      : detail.mode === "delivery"
                        ? "Pay on delivery"
                        : "Pay at pickup"
                }
                variant={
                  detail.paymentStatus === "paid" ? "success" : "warning"
                }
              />
            </View>
            <Button variant="outline" onPress={() => setSummary(false)}>
              Close
            </Button>
          </View>
        ) : (
          <Skeleton className="h-40 rounded-card" />
        )}
      </BottomSheet>
      <ReviewSheet
        order={rating && data ? data.order : null}
        onClose={() => setRating(false)}
      />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="font-sans-medium text-[15px]">{label}</Text>
      <Text className="font-sans-bold text-[15px]">{value}</Text>
    </View>
  );
}
