import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { ActionBar } from "~/components/ui/action-bar";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { useCountdown } from "~/components/ui/countdown-timer";
import { EmptyState } from "~/components/ui/empty-state";
import { HeroBadge } from "~/components/ui/hero-badge";
import { Notice } from "~/components/ui/notice";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useFoodNav } from "~/features/customer-food/navigation";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "~/lib/utils/format";
import {
  BigCountdown,
  EndState,
  PlateSummaryCard,
} from "../components/plate-parts";
import { useDraftStore } from "../draft-store";
import { isPlateApiLive } from "../flag";
import { useCancelPlate, usePayPlate, usePlateRequest } from "../hooks";
import type { PlatePayment, PlateRequest } from "../types";
import { resolveStatus } from "../utils";

function Header({
  title,
  subtitle,
  onClose,
}: {
  title: string;
  subtitle: string;
  onClose: () => void;
}) {
  return (
    <View className="flex-row items-center gap-3">
      <RoundIconButton icon="close" label="Close" onPress={onClose} />
      <View className="min-w-0 flex-1">
        <Text variant="heading" className="text-lg leading-[22px]">
          {title}
        </Text>
        <Text variant="caption">{subtitle}</Text>
      </View>
    </View>
  );
}

// Shown in the last minute of the vendor's window; ticks on its own.
function LastMinuteNotice({ endsAt }: { endsAt: number }) {
  const left = useCountdown(endsAt);
  if (left > 60 || left === 0) return null;
  return (
    <Notice tone="warning" title="Less than a minute left">
      If there is no answer you can try again.
    </Notice>
  );
}

const goHome = () => router.replace("/(tabs)/home");
const goOrders = () => router.replace("/(tabs)/orders");

function PayOption({
  icon,
  title,
  subtitle,
  selected,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      className={cn(
        "flex-1 gap-1 rounded-[16px] border-[1.5px] p-3 active:opacity-90",
        selected ? "border-primary bg-tint" : "border-card-border bg-card",
      )}
    >
      <Ionicons
        name={icon}
        size={22}
        color={selected ? colors["brand-text"] : colors["muted-foreground"]}
      />
      <Text className="font-sans-bold text-label">{title}</Text>
      <Text variant="caption">{subtitle}</Text>
    </Pressable>
  );
}

// One plate request, whatever its state (boards "Waiting for vendor",
// "Accepted, pay now", "Declined", "Expired", "Payment expired", "Cancelled by
// you"). Polls while it is open; the status a countdown reaches (expired,
// payment expired) is applied on screen straight away.
export function RequestScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const request = usePlateRequest(Number(id));
  const cancel = useCancelPlate();
  const pay = usePayPlate();
  const [cancelling, setCancelling] = useState(false);
  const [payment, setPayment] = useState<PlatePayment>("online");
  const replaceDraft = useDraftStore((s) => s.replace);
  const setFlagged = useDraftStore((s) => s.setFlagged);
  const nav = useFoodNav();
  // A countdown that reaches 0:00 re-renders the screen, so `resolveStatus`
  // moves it to Expired / Payment expired without waiting for the next poll.
  const [, setTick] = useState(0);
  const expired = () => {
    setTick((n) => n + 1);
    void request.refetch();
  };

  const data = request.data;
  const status = data ? resolveStatus(data) : null;
  const close = () => (router.canGoBack() ? router.back() : goHome());

  // "Edit plate": the same picks in the builder, the unavailable items flagged.
  const edit = (r: PlateRequest) => {
    replaceDraft(
      r.vendor.id,
      Object.fromEntries(r.lines.map((l) => [l.itemId, l.quantity])),
    );
    setFlagged(
      r.vendor.id,
      r.lines
        .filter((l) => r.decline?.itemNames.includes(l.name))
        .map((l) => l.itemId),
    );
    router.replace({
      pathname: "/plate/builder",
      params: { vendorId: String(r.vendor.id) },
    });
  };
  const buildAgain = (r: PlateRequest) => {
    replaceDraft(
      r.vendor.id,
      Object.fromEntries(r.lines.map((l) => [l.itemId, l.quantity])),
    );
    setFlagged(r.vendor.id, []);
    router.replace({
      pathname: "/plate/builder",
      params: { vendorId: String(r.vendor.id) },
    });
  };
  const toRestaurant = (r: PlateRequest) => {
    if (router.canGoBack()) router.back();
    else nav.openRestaurant(r.vendor.id);
  };

  if (request.isLoading) {
    return (
      <View
        className="flex-1 gap-4 px-5"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Skeleton className="h-12 rounded-field" />
        <Skeleton className="h-40 w-40 self-center rounded-full" />
        <Skeleton className="h-40 rounded-card" />
      </View>
    );
  }

  if (request.isError || !data || !status) {
    return (
      <View className="flex-1" style={{ paddingTop: insets.top + 12 }}>
        <View className="px-5">
          <RoundIconButton icon="close" label="Close" onPress={close} />
        </View>
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Could not load this plate"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={() => void request.refetch()}
        />
      </View>
    );
  }

  const vendorName = data.vendor.name;
  const total = data.subtotal + data.deliveryFee;

  // ---- Dead ends -----------------------------------------------------------
  if (
    status === "declined" ||
    status === "expired" ||
    status === "payment_expired" ||
    status === "cancelled" ||
    status === "confirmed"
  ) {
    const content = {
      declined: (
        <EndState
          tone="error"
          icon="close"
          title={`${vendorName} couldn't make your plate`}
          message="Nothing was charged."
        >
          {data.decline ? (
            <View className="mt-3 w-full gap-1 rounded-[16px] border border-destructive-border bg-destructive-tint px-4 py-3.5">
              <Text className="font-sans-bold text-caption tracking-[0.7px] text-destructive-text">
                REASON
              </Text>
              <Text className="font-sans-bold text-[17px] text-destructive-text">
                {data.decline.itemNames.length > 0
                  ? `${data.decline.reason}: ${data.decline.itemNames.join(", ")}`
                  : data.decline.reason}
              </Text>
              {data.decline.note ? (
                <Text variant="meta">{`Vendor note: "${data.decline.note}"`}</Text>
              ) : null}
            </View>
          ) : null}
        </EndState>
      ),
      expired: (
        <EndState
          tone="warning"
          icon="timer-outline"
          title={`${vendorName} didn't respond`}
          message="No answer in 10 minutes. Nothing was charged."
        />
      ),
      payment_expired: (
        <EndState
          tone="warning"
          icon="timer-outline"
          title="Payment time ran out"
          message="Your plate was cancelled. Build it again when you are ready."
        />
      ),
      cancelled: (
        <EndState
          tone="success"
          icon="checkmark"
          title="Request cancelled"
          message="The vendor will not see your plate."
        />
      ),
      confirmed: (
        <View className="flex-1 items-center justify-center gap-2.5">
          <HeroBadge icon="checkmark" tone="success" size={128} />
          <Text className="mt-3 text-center font-sans-bold text-[26px] leading-8">
            Plate confirmed
          </Text>
          <Text
            tone="muted"
            className="max-w-[300px] text-center text-[15px] leading-[22px]"
          >
            {data.payment === "cash"
              ? `${vendorName} is making your plate. Pay the rider ${formatNaira(total)} on delivery.`
              : `${vendorName} is making your plate. Paid ${formatNaira(total)}.`}
          </Text>
        </View>
      ),
    }[status];

    const actions = {
      declined: (
        <>
          <Button onPress={() => edit(data)}>Edit plate</Button>
          <Button variant="outline" onPress={goHome}>
            Order something else
          </Button>
        </>
      ),
      expired: (
        <>
          <Button onPress={() => buildAgain(data)}>Try again</Button>
          <Button variant="outline" onPress={goHome}>
            Order something else
          </Button>
        </>
      ),
      payment_expired: (
        <>
          <Button onPress={() => buildAgain(data)}>Build again</Button>
          <Button variant="ghost" onPress={() => toRestaurant(data)}>
            Back to restaurant
          </Button>
        </>
      ),
      cancelled: (
        <Button onPress={() => toRestaurant(data)}>Back to restaurant</Button>
      ),
      confirmed: (
        <>
          {isPlateApiLive && data.orderId ? (
            <Button
              onPress={() => nav.replaceWithTrack(data.orderId as number)}
            >
              Track order
            </Button>
          ) : (
            <Button onPress={goOrders}>View my orders</Button>
          )}
          <Button variant="ghost" onPress={goHome}>
            Back to home
          </Button>
        </>
      ),
    }[status];

    return (
      <View className="flex-1">
        <View className="flex-1 px-5" style={{ paddingTop: insets.top + 12 }}>
          <View className="flex-row">
            <RoundIconButton icon="close" label="Close" onPress={close} />
          </View>
          {content}
        </View>
        <ActionBar>{actions}</ActionBar>
      </View>
    );
  }

  // ---- Accepted: pay within 10 minutes ------------------------------------
  if (status === "awaiting_payment") {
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
          <Header
            title="Pay for your plate"
            subtitle="Accepted"
            onClose={close}
          />
          <Notice tone="success" title={`${vendorName} accepted your plate`}>
            Pay or choose cash within 10 minutes. Price is locked.
          </Notice>
          <View className="flex-row items-center gap-4">
            <BigCountdown
              size={84}
              endsAt={data.payBy ?? 0}
              caption="to pay"
              onExpire={expired}
            />
            <View className="flex-1">
              <Text className="font-sans-bold text-[15px]">Time to pay</Text>
              <Text variant="meta">Plate expires if not confirmed</Text>
            </View>
          </View>
          <PlateSummaryCard request={data} />
          <View className="flex-row gap-2.5">
            <PayOption
              icon="wallet-outline"
              title="Pay online"
              subtitle="Card or transfer"
              selected={payment === "online"}
              onPress={() => setPayment("online")}
            />
            <PayOption
              icon="cash-outline"
              title="Cash on delivery"
              subtitle="Pay the rider"
              selected={payment === "cash"}
              onPress={() => setPayment("cash")}
            />
          </View>
          {data.deliveryFee > 0 ? (
            <View className="flex-row items-center justify-between">
              <Text variant="meta">Delivery</Text>
              <Text className="font-sans-bold text-label">
                {formatNaira(data.deliveryFee)}
              </Text>
            </View>
          ) : null}
        </ScrollView>
        <ActionBar>
          <Button
            loading={pay.isPending}
            onPress={() => pay.mutate({ id: data.id, payment })}
          >
            {payment === "online"
              ? `Pay ${formatNaira(total)}`
              : `Confirm cash order · ${formatNaira(total)}`}
          </Button>
        </ActionBar>
      </View>
    );
  }

  // ---- Waiting for the vendor ---------------------------------------------
  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 bg-transparent"
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: 24,
          paddingHorizontal: 20,
          gap: 16,
        }}
      >
        <Header title="Your plate" subtitle="Request sent" onClose={close} />
        <View className="items-center gap-2.5 pt-1.5">
          <View style={SHADOWS.card} className="rounded-[20px]">
            <ShopLogo uri={data.vendor.logo} name={vendorName} size={72} />
          </View>
          <Text
            accessibilityRole="header"
            className="text-center font-sans-bold text-title"
          >
            {`Waiting for ${vendorName} to accept your plate`}
          </Text>
        </View>
        <BigCountdown
          endsAt={data.respondBy}
          caption="to respond"
          onExpire={expired}
        />
        <LastMinuteNotice endsAt={data.respondBy} />
        <PlateSummaryCard request={data} />
      </ScrollView>
      <ActionBar>
        <Button variant="outline" onPress={() => setCancelling(true)}>
          Cancel request
        </Button>
      </ActionBar>

      <BottomSheet
        visible={cancelling}
        onClose={() => setCancelling(false)}
        title="Cancel this request?"
      >
        <View className="gap-3">
          <Text tone="muted" className="text-[15px] leading-[22px]">
            The vendor will not see your plate. You can build it again.
          </Text>
          <Button
            variant="destructive"
            loading={cancel.isPending}
            onPress={() =>
              cancel.mutate(data.id, {
                onSettled: () => setCancelling(false),
              })
            }
          >
            Cancel request
          </Button>
          <Button variant="outline" onPress={() => setCancelling(false)}>
            Keep waiting
          </Button>
        </View>
      </BottomSheet>
    </View>
  );
}
