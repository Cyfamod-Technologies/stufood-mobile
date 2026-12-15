import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DemoFill } from "~/components/demo-fill";
import { Dialog } from "~/components/ui/dialog";
import { ShopLogo } from "~/components/shop-logo";
import { ActionBar } from "~/components/ui/action-bar";
import { BackButton } from "~/components/ui/back-button";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { EmptyState } from "~/components/ui/empty-state";
import { HeroBadge } from "~/components/ui/hero-badge";
import { Input } from "~/components/ui/input";
import { QuantityStepper } from "~/components/ui/quantity-stepper";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { FoodThumb } from "~/features/customer-food/components/food-thumb";
import { goHome, useFoodNav } from "~/features/customer-food/navigation";
import { getApiMessage } from "~/features/auth/errors";
import { useThemeColors } from "~/lib/colors";
import { formatNaira } from "~/lib/utils/format";
import {
  useApplyCoupon,
  useCart,
  useRemoveCartItem,
  useRemoveCoupon,
  useRemoveVendorGroup,
  useUpdateCartItem,
} from "../hooks";
import type { CartGroup } from "../types";

function TextLink({
  icon,
  label,
  onPress,
}: {
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={6}
      className="min-h-9 flex-row items-center gap-1.5"
    >
      {icon ? (
        <Ionicons name={icon} size={15} color={colors["brand-text"]} />
      ) : null}
      <Text className="font-sans-bold text-[13px] text-brand-text underline">
        {label}
      </Text>
    </Pressable>
  );
}

function SummaryRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success";
}) {
  return (
    <View className="flex-row items-center justify-between">
      <Text
        className={
          tone === "success"
            ? "font-sans-semibold text-[15px] text-success-text"
            : "font-sans-medium text-[15px]"
        }
      >
        {label}
      </Text>
      <Text
        className={
          tone === "success"
            ? "font-sans-bold text-[15px] text-success-text"
            : "font-sans-bold text-[15px]"
        }
      >
        {value}
      </Text>
    </View>
  );
}

function GroupCard({
  group,
  showCheckout,
}: {
  group: CartGroup;
  showCheckout: boolean;
}) {
  const colors = useThemeColors();
  const nav = useFoodNav();
  const update = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const removeGroup = useRemoveVendorGroup();
  const apply = useApplyCoupon();
  const removeCoupon = useRemoveCoupon();
  const [code, setCode] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [demoValid, setDemoValid] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const note = group.items.find((item) => item.note)?.note ?? null;

  const confirmRemoveGroup = () => setConfirmClear(true);

  const submitCoupon = () => {
    const value = code.trim();
    if (!value) {
      setCouponError("Enter a code first.");
      return;
    }
    setCouponError(null);
    apply.mutate(
      { vendorId: group.vendor.id, code: value },
      {
        onSuccess: () => setCode(""),
        onError: (error) =>
          setCouponError(
            getApiMessage(error) ??
              "That code is not valid or has expired. Check the spelling and try again.",
          ),
      },
    );
  };

  const saveNote = () => {
    const first = group.items[0];
    if (first) update.mutate({ id: first.id, note: noteText.trim() || null });
    setNoteOpen(false);
  };

  const fillCoupon = () => {
    const { customerSamples } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("~/demo/customer") as typeof import("~/demo/customer");
    setCode(
      demoValid ? customerSamples.coupon.valid : customerSamples.coupon.invalid,
    );
    setDemoValid((v) => !v);
    setCouponError(null);
  };

  return (
    <View className="gap-3.5">
      <Dialog
        visible={confirmClear}
        onClose={() => setConfirmClear(false)}
        icon="trash-outline"
        tone="error"
        title="Remove everything?"
        message={`Clear your ${group.vendor.name} dishes from the cart.`}
        primaryLabel="Remove"
        destructive
        onPrimary={() => {
          setConfirmClear(false);
          removeGroup.mutate(group.vendor.id);
        }}
        secondaryLabel="Cancel"
        onSecondary={() => setConfirmClear(false)}
      />
      <Card className="gap-0 p-0">
        <View className="flex-row items-center gap-3 border-b border-divider px-3.5 py-3">
          <ShopLogo
            uri={group.vendor.logo}
            name={group.vendor.name}
            size={40}
          />
          <View className="min-w-0 flex-1">
            <Text
              variant="heading"
              numberOfLines={1}
              className="text-base leading-[22px]"
            >
              {group.vendor.name}
            </Text>
            {/* The cart API has no kitchen or arrival times yet (both 0):
                show only the times we know instead of "0 min". */}
            {group.vendor.prepMinutes > 0 || group.vendor.arriveMinutes > 0 ? (
              <Text variant="meta" numberOfLines={1} className="text-xs">
                {[
                  group.vendor.prepMinutes > 0
                    ? `Prep ${group.vendor.prepMinutes} min`
                    : null,
                  group.vendor.arriveMinutes > 0
                    ? `Arrives in about ${group.vendor.arriveMinutes} min`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            ) : null}
          </View>
          <Pressable
            onPress={confirmRemoveGroup}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${group.vendor.name} from the cart`}
            hitSlop={8}
            className="h-9 w-9 items-center justify-center"
          >
            <Ionicons
              name="trash-outline"
              size={20}
              color={colors["muted-foreground"]}
            />
          </Pressable>
        </View>

        {group.items.map((item) => (
          <View
            key={item.id}
            className="flex-row gap-3 border-b border-divider p-3.5"
          >
            <FoodThumb uri={item.image} size={64} />
            <View className="min-w-0 flex-1 gap-1">
              <View className="flex-row items-start justify-between gap-2">
                <Text
                  variant="heading"
                  numberOfLines={2}
                  className="min-w-0 flex-1 text-[15px] leading-5"
                >
                  {item.name}
                </Text>
                <Pressable
                  onPress={() => removeItem.mutate(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.name}`}
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors["muted-foreground"]}
                  />
                </Pressable>
              </View>
              {item.variation ? (
                <Text variant="meta" numberOfLines={2}>
                  {item.variation}
                </Text>
              ) : null}
              {item.note ? (
                <View className="flex-row items-center gap-1">
                  <Ionicons
                    name="pencil-outline"
                    size={12}
                    color={colors["muted-foreground"]}
                  />
                  <Text variant="meta" numberOfLines={1} className="text-xs">
                    {item.note}
                  </Text>
                </View>
              ) : null}
              <View className="mt-1 flex-row items-center justify-between">
                <QuantityStepper
                  value={item.quantity}
                  min={1}
                  onChange={(quantity) =>
                    update.mutate({ id: item.id, quantity })
                  }
                />
                <Text className="font-sans-extrabold text-base">
                  {formatNaira(item.lineTotal)}
                </Text>
              </View>
            </View>
          </View>
        ))}

        <View className="flex-row items-center justify-between border-b border-divider px-3.5 py-1">
          <TextLink
            icon="create-outline"
            label={note ? "Edit note" : "Add a note"}
            onPress={() => {
              setNoteText(note ?? "");
              setNoteOpen(true);
            }}
          />
          <TextLink
            icon="add"
            label="Add more items"
            onPress={() => nav.openRestaurant(group.vendor.id)}
          />
        </View>

        <View className="gap-2.5 p-3.5">
          {group.coupon ? (
            <>
              <View className="h-12 flex-row items-center gap-2.5 rounded-field border-[1.5px] border-input bg-field px-3.5">
                <Ionicons
                  name="pricetag-outline"
                  size={20}
                  color={colors.hint}
                />
                <Text className="flex-1 font-sans-semibold text-[15px]">
                  {group.coupon.code}
                </Text>
                <Pressable
                  onPress={() => removeCoupon.mutate(group.vendor.id)}
                  accessibilityRole="button"
                  accessibilityLabel="Remove coupon"
                  hitSlop={8}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.success}
                  />
                </Pressable>
              </View>
              <View className="flex-row items-center gap-2.5 rounded-field border border-success-border bg-success-tint px-3.5 py-2.5">
                <Ionicons
                  name="checkmark-circle-outline"
                  size={22}
                  color={colors["success-text"]}
                />
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-bold text-[14px] text-success-text">
                    {group.coupon.message}
                  </Text>
                  <Text className="font-sans-medium text-[13px] text-success-text">
                    {`You save ${formatNaira(group.discount)}.`}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <DemoFill
                label={demoValid ? "Fill a valid code" : "Fill a wrong code"}
                onFill={
                  process.env.EXPO_PUBLIC_DEMO_MODE === "true"
                    ? fillCoupon
                    : undefined
                }
              />
              <View className="flex-row items-start gap-2.5">
                <View className="flex-1">
                  <Input
                    value={code}
                    onChangeText={(t) => {
                      setCode(t.toUpperCase());
                      setCouponError(null);
                    }}
                    placeholder="Coupon code"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    error={couponError ?? undefined}
                    startAdornment={
                      <Ionicons
                        name="pricetag-outline"
                        size={20}
                        color={colors.hint}
                      />
                    }
                  />
                </View>
                <Button
                  size="sm"
                  className="mt-1"
                  loading={apply.isPending}
                  onPress={submitCoupon}
                >
                  Apply
                </Button>
              </View>
            </>
          )}
        </View>
      </Card>

      <View className="gap-2.5 px-1">
        <SummaryRow label="Subtotal" value={formatNaira(group.subtotal)} />
        <SummaryRow label="Delivery" value={formatNaira(group.deliveryFee)} />
        {group.coupon ? (
          <SummaryRow
            tone="success"
            label="Discount"
            value={`-${formatNaira(group.discount)}`}
          />
        ) : null}
        <View className="mt-1 flex-row items-center justify-between border-t border-divider pt-3.5">
          <Text className="font-sans-extrabold text-xl">Total</Text>
          <Text className="font-sans-extrabold text-xl">
            {formatNaira(group.total)}
          </Text>
        </View>
      </View>
      {showCheckout ? (
        <Button
          onPress={() => nav.openCheckout(group.vendor.id)}
        >{`Checkout · ${formatNaira(group.total)}`}</Button>
      ) : null}

      <BottomSheet
        visible={noteOpen}
        onClose={() => setNoteOpen(false)}
        title="Add a note"
        subtitle="Tell the kitchen anything that helps."
      >
        <Input
          value={noteText}
          onChangeText={setNoteText}
          placeholder="Extra pepper, no onions..."
          multiline
          numberOfLines={3}
          style={{ minHeight: 72 }}
        />
        <Button onPress={saveNote}>Save note</Button>
      </BottomSheet>
    </View>
  );
}

// Cart board: a header, then per vendor the dishes with quantity steppers, a
// note, the coupon field (applied and error states), the totals and a pinned
// Checkout bar. An empty cart offers "Browse food" and "See your orders".
export function CartScreen() {
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const cart = useCart();
  const groups = cart.data?.groups ?? [];
  const single = groups.length === 1 ? groups[0] : null;

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 bg-transparent"
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: 28,
          paddingHorizontal: 20,
          gap: 18,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center gap-3">
          <BackButton />
          <Text variant="headerTitle" className="flex-1 text-center">
            Cart
          </Text>
          <View className="w-11" />
        </View>

        {cart.isLoading ? (
          <View className="gap-3">
            <Skeleton className="h-12 rounded-card" />
            <Skeleton className="h-44 rounded-card" />
            <Skeleton className="h-24 rounded-card" />
          </View>
        ) : cart.isError ? (
          <EmptyState
            kind="error"
            icon="cloud-offline-outline"
            title="Couldn't load your cart"
            message="Check your connection and try again."
            actionLabel="Retry"
            onAction={() => void cart.refetch()}
          />
        ) : groups.length === 0 ? (
          <View className="items-center gap-3 pt-10">
            <HeroBadge icon="bag-outline" />
            <Text
              accessibilityRole="header"
              className="mt-6 text-center font-sans-extrabold text-[26px] leading-8"
            >
              Your cart is empty
            </Text>
            <Text
              tone="muted"
              className="text-center font-sans-medium text-base leading-6"
            >
              Pick a dish from a vendor and it will show up here.
            </Text>
            <View className="mt-3 items-center gap-1">
              <Button className="px-10" onPress={goHome}>
                Browse food
              </Button>
              <Pressable
                onPress={() => router.replace("/(tabs)/orders")}
                accessibilityRole="link"
                className="min-h-11 justify-center"
              >
                <Text className="font-sans-bold text-[15px] text-brand-text underline">
                  See your orders
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          groups.map((group) => (
            <GroupCard
              key={group.vendor.id}
              group={group}
              showCheckout={!single}
            />
          ))
        )}
      </ScrollView>
      {single ? (
        <ActionBar>
          <Button onPress={() => nav.openCheckout(single.vendor.id)}>
            {`Checkout · ${formatNaira(single.total)}`}
          </Button>
        </ActionBar>
      ) : null}
    </View>
  );
}
