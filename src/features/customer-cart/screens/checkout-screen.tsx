import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionBar } from "~/components/ui/action-bar";
import { BackButton } from "~/components/ui/back-button";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { Input } from "~/components/ui/input";
import { Notice } from "~/components/ui/notice";
import { SegmentedControl } from "~/components/ui/segmented-control";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { MODE_LABEL } from "~/features/customer-food/components/vendor-row";
import { useFoodNav } from "~/features/customer-food/navigation";
import type { FulfilmentMode } from "~/features/customer-food/types";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira, itemsLabel } from "~/lib/utils/format";
import { useCheckout, usePlaceOrder } from "../hooks";
import { useCheckoutStore } from "../store";
import { addressTitle } from "../utils";
import type { PaymentChoice } from "../types";

function PayTile({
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
        "min-h-[104px] flex-1 justify-between gap-3 rounded-card border p-3.5 active:opacity-90",
        selected
          ? "border-[1.5px] border-primary bg-tint"
          : "border-card-border bg-card",
      )}
    >
      <Ionicons
        name={icon}
        size={22}
        color={selected ? colors["brand-text"] : colors["muted-foreground"]}
      />
      <View>
        <Text className="font-sans-bold text-[15px] leading-5">{title}</Text>
        <Text variant="meta" className="text-[13px]">
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}

// Checkout board: who you order from (with Edit back to the cart), Delivery /
// Pickup, the delivery address with Change, the phone number,
// Payment (Pay online when Paystack is set up, Pay on delivery or Pay at
// pickup when the vendor takes cash), the total and "Place order".
export function CheckoutScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const { vendorId } = useLocalSearchParams<{ vendorId: string }>();
  const addressId = useCheckoutStore((s) => s.addressId);
  const [requested, setMode] = useState<FulfilmentMode>("delivery");
  const [picked, setPicked] = useState<PaymentChoice | null>(null);
  const [phone, setPhone] = useState<string | null>(null);

  const checkout = useCheckout({
    vendorId: Number(vendorId),
    mode: requested,
    addressId,
  });
  const place = usePlaceOrder();
  const data = checkout.data;
  // The preview lists the modes every dish in the cart allows. If the chosen
  // one is not offered (e.g. only pickup), switch to the first offered mode.
  const offered = data?.modes ?? [];
  if (offered.length > 0 && !offered.includes(requested)) {
    setMode(offered[0]);
  }
  const mode = requested;
  const phoneValue = phone ?? data?.phone ?? "";
  const delivery = mode === "delivery";
  const needsAddress = delivery && !data?.address;
  // Food checkout lists the methods that will really be accepted; without the
  // list (non-food carts) both options stay available.
  const methods = data?.payment_methods;
  const onlineOk = !methods || methods.includes("paystack");
  const cashOk = !methods || methods.includes("cash_on_delivery");
  const noMethod = !onlineOk && !cashOk;
  const payment: PaymentChoice =
    picked === "online" && onlineOk
      ? "online"
      : picked === "cash" && cashOk
        ? "cash"
        : onlineOk
          ? "online"
          : "cash";

  const submit = () => {
    if (!data) return;
    place.mutate(
      {
        vendorId: data.vendor.id,
        mode,
        addressId: delivery ? (data.address?.id ?? null) : null,
        phone: phoneValue,
        payment,
      },
      { onSuccess: (order) => nav.replaceWithPlaced(order.id) },
    );
  };

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 bg-transparent"
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: 28,
          paddingHorizontal: 20,
          gap: 16,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center gap-3">
          <BackButton />
          <Text variant="headerTitle" className="flex-1 text-center">
            Checkout
          </Text>
          <View className="w-11" />
        </View>

        {checkout.isLoading ? (
          <View className="gap-3">
            <Skeleton className="h-16 rounded-card" />
            <Skeleton className="h-12 rounded-pill" />
            <Skeleton className="h-16 rounded-card" />
            <Skeleton className="h-32 rounded-card" />
          </View>
        ) : checkout.isError || !data ? (
          <EmptyState
            icon="bag-outline"
            title="Nothing to check out"
            message="Your cart may have changed. Go back and try again."
            actionLabel="Back to cart"
            onAction={nav.openCart}
          />
        ) : (
          <>
            {data.modes.length > 1 ? (
              <SegmentedControl
                options={data.modes.map((m) => ({
                  label: MODE_LABEL[m],
                  value: m,
                }))}
                value={mode}
                onChange={(value) => setMode(value as FulfilmentMode)}
              />
            ) : null}
            {data.modes.length === 0 ? (
              <Notice tone="warning">
                The dishes in your cart cannot be ordered together. Go back to
                your cart and try again.
              </Notice>
            ) : null}

            {delivery ? (
              data.address ? (
                <Card className="flex-row items-center gap-3 p-3.5">
                  <Ionicons
                    name="location-outline"
                    size={22}
                    color={colors["brand-text"]}
                  />
                  <View className="min-w-0 flex-1">
                    <Text
                      variant="heading"
                      numberOfLines={1}
                      className="text-base leading-[22px]"
                    >
                      {addressTitle(data.address)}
                    </Text>
                    <Text variant="meta" numberOfLines={2}>
                      {`${data.address.address} · ${phoneValue}`}
                    </Text>
                  </View>
                  <Pressable
                    onPress={nav.openAddresses}
                    accessibilityRole="button"
                    className="min-h-11 justify-center"
                  >
                    <Text className="font-sans-bold text-[14px] text-brand-text">
                      Change
                    </Text>
                  </Pressable>
                </Card>
              ) : (
                <Pressable
                  onPress={nav.openAddresses}
                  accessibilityRole="button"
                  style={SHADOWS.field}
                  className="min-h-16 flex-row items-center gap-3 rounded-card border border-dashed border-primary bg-tint px-4"
                >
                  <Ionicons
                    name="add-circle-outline"
                    size={22}
                    color={colors["brand-text"]}
                  />
                  <Text className="font-sans-bold text-base text-brand-text">
                    Add a delivery address
                  </Text>
                </Pressable>
              )
            ) : (
              <>
                <Notice tone="info">
                  {mode === "pickup"
                    ? `Collect your order from ${data.vendor.name} when it is ready.`
                    : `Eat at ${data.vendor.name}. We will tell you when your table order is ready.`}
                </Notice>
                <Input
                  label="Phone number"
                  value={phoneValue}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="Phone"
                  startAdornment={
                    <Ionicons
                      name="call-outline"
                      size={20}
                      color={colors.hint}
                    />
                  }
                />
              </>
            )}

            <View className="gap-2.5">
              <Text className="font-sans-bold text-[15px]">Payment</Text>
              <View className="flex-row gap-3">
                {onlineOk ? (
                  <PayTile
                    icon="wallet-outline"
                    title="Pay online"
                    subtitle="Card or transfer"
                    selected={payment === "online"}
                    onPress={() => setPicked("online")}
                  />
                ) : null}
                {cashOk ? (
                  <PayTile
                    icon="cash-outline"
                    title={delivery ? "Pay on delivery" : "Pay at pickup"}
                    subtitle={
                      delivery ? "Cash when it arrives" : "Pay at the vendor"
                    }
                    selected={payment === "cash"}
                    onPress={() => setPicked("cash")}
                  />
                ) : null}
              </View>
              {noMethod ? (
                <Notice tone="warning">
                  This vendor is not taking payments right now. Try again later.
                </Notice>
              ) : null}
            </View>

            <Card className="gap-1 p-3.5">
              <View className="flex-row items-center justify-between gap-3">
                <Text className="font-sans-medium text-[15px]">
                  {itemsLabel(data.itemCount)}
                </Text>
                <Pressable
                  onPress={() => nav.openCart()}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Text className="font-sans-bold text-[13px] text-brand-text">
                    Edit
                  </Text>
                </Pressable>
              </View>
              <View className="flex-row items-center justify-between gap-3">
                <Text variant="meta" numberOfLines={1} className="flex-1">
                  {data.vendor.name}
                </Text>
                {/* No time estimate from the API yet: hide "0-0 min". */}
                {data.vendor.arriveMinutes > 0 ? (
                  <Text variant="meta">
                    {data.vendor.prepMinutes > 0
                      ? `${data.vendor.prepMinutes}-${data.vendor.arriveMinutes} min`
                      : `${data.vendor.arriveMinutes} min`}
                  </Text>
                ) : null}
              </View>
            </Card>

            <View className="gap-2.5 px-1">
              <View className="flex-row items-center justify-between">
                <Text className="font-sans-medium text-[15px]">Subtotal</Text>
                <Text className="font-sans-bold text-[15px]">
                  {formatNaira(data.subtotal)}
                </Text>
              </View>
              {delivery ? (
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans-medium text-[15px]">Delivery</Text>
                  <Text className="font-sans-bold text-[15px]">
                    {formatNaira(data.deliveryFee)}
                  </Text>
                </View>
              ) : null}
              {data.discount > 0 ? (
                <View className="flex-row items-center justify-between">
                  <Text className="font-sans-semibold text-[15px] text-success-text">
                    Discount
                  </Text>
                  <Text className="font-sans-bold text-[15px] text-success-text">{`-${formatNaira(data.discount)}`}</Text>
                </View>
              ) : null}
              <View className="mt-1 flex-row items-center justify-between border-t border-divider pt-3.5">
                <Text className="font-sans-extrabold text-xl">Total</Text>
                <Text className="font-sans-extrabold text-xl">
                  {formatNaira(data.total)}
                </Text>
              </View>
            </View>
          </>
        )}
      </ScrollView>
      {data ? (
        <ActionBar>
          <Button
            disabled={
              needsAddress ||
              noMethod ||
              data.modes.length === 0 ||
              phoneValue.trim().length < 7
            }
            loading={place.isPending}
            onPress={submit}
          >
            {needsAddress
              ? "Add an address to continue"
              : `Place order · ${formatNaira(data.total)}`}
          </Button>
        </ActionBar>
      ) : null}
    </View>
  );
}
