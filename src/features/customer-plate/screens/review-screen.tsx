import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionBar } from "~/components/ui/action-bar";
import { BackButton } from "~/components/ui/back-button";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Input } from "~/components/ui/input";
import { Notice } from "~/components/ui/notice";
import { QuantityStepper } from "~/components/ui/quantity-stepper";
import { SegmentedControl } from "~/components/ui/segmented-control";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useAddresses } from "~/features/customer-account/hooks";
import { useCheckoutStore } from "~/features/customer-cart/store";
import { useFoodNav } from "~/features/customer-food/navigation";
import type { FulfilmentMode } from "~/features/customer-food/types";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { formatNaira } from "~/lib/utils/format";
import { useDraftStore } from "../draft-store";
import { usePlateConfig, useSendPlate } from "../hooks";
import { checkPlate, plateLines, plateTotal } from "../utils";

const MODE_LABEL: Record<FulfilmentMode, string> = {
  delivery: "Delivery",
  pickup: "Pickup",
  dine_in: "Dine in",
};

// Review plate (board "Review plate"): the lines with steppers and a trash
// button, an optional plate name, a note to the vendor, Delivery / Pickup /
// Dine in, the delivery address and "Send to vendor". Sending is blocked, with
// the reason on screen, when the shop's rules are not met or an item is gone.
// Nothing is paid here: the customer pays after the vendor accepts.
export function ReviewScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const { vendorId: vendorParam } = useLocalSearchParams<{
    vendorId: string;
  }>();
  const vendorId = Number(vendorParam);
  const config = usePlateConfig(vendorId);
  const addresses = useAddresses();
  const addressId = useCheckoutStore((s) => s.addressId);
  const draft = useDraftStore((s) => s.drafts[vendorId]);
  const flagged = useDraftStore((s) => s.flagged[vendorId]);
  const setQuantity = useDraftStore((s) => s.setQuantity);
  const clearDraft = useDraftStore((s) => s.clear);
  const send = useSendPlate();
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [pickedMode, setMode] = useState<FulfilmentMode>("delivery");

  const data = config.data;
  // A shop that only does pickup starts on Pickup.
  const mode: FulfilmentMode =
    data && !data.modes.includes(pickedMode) && data.modes[0]
      ? data.modes[0]
      : pickedMode;
  const quantities = draft?.quantities ?? {};
  const address =
    addresses.data?.find((a) => a.id === addressId) ??
    addresses.data?.find((a) => a.isDefault) ??
    addresses.data?.[0] ??
    null;
  const delivery = mode === "delivery";

  // Items the vendor flagged count as unavailable even if the menu still lists them.
  const items = (data?.items ?? []).map((i) =>
    flagged?.includes(i.id) ? { ...i, available: false } : i,
  );
  const check = data ? checkPlate({ ...data, items }, quantities) : null;
  const lines = plateLines(quantities, items);
  const needsAddress = delivery && !address;
  const blocked = !check?.ok || needsAddress || !data?.isOpen;

  const submit = () => {
    if (!data || blocked) return;
    send.mutate(
      {
        vendorId,
        lines: lines.map((l) => ({ itemId: l.itemId, quantity: l.quantity })),
        name,
        note,
        mode,
        addressId: delivery ? (address?.id ?? null) : null,
      },
      {
        onSuccess: (request) => {
          clearDraft(vendorId);
          router.replace({
            pathname: "/plate/request",
            params: { id: String(request.id) },
          });
        },
      },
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
          gap: 14,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center gap-3">
          <BackButton />
          <Text variant="headerTitle" className="flex-1 text-center">
            Review plate
          </Text>
          <View className="w-11" />
        </View>

        {config.isLoading ? (
          <View className="gap-3">
            <Skeleton className="h-40 rounded-card" />
            <Skeleton className="h-14 rounded-field" />
            <Skeleton className="h-14 rounded-field" />
          </View>
        ) : config.isError || !data ? (
          <EmptyState
            kind="error"
            icon="cloud-offline-outline"
            title="Could not load your plate"
            message="Check your connection and try again."
            actionLabel="Retry"
            onAction={() => void config.refetch()}
          />
        ) : (
          <>
            {check && !check.ok ? (
              <Notice tone="error" title={check.problems[0]}>
                {check.problems.length > 1
                  ? check.problems.slice(1).join(" ")
                  : "Go back to the builder to fix your plate."}
              </Notice>
            ) : null}
            {!data.isOpen ? (
              <Notice tone="warning" title="Closed right now">
                {data.opensLabel ?? "Check back later"}
              </Notice>
            ) : null}

            <View
              style={SHADOWS.card}
              className="rounded-card border border-card-border bg-card px-4"
            >
              {lines.map((line, index) => {
                const item = items.find((i) => i.id === line.itemId);
                const gone = !item?.available;
                return (
                  <View
                    key={line.itemId}
                    className={
                      index < lines.length - 1
                        ? "flex-row items-center gap-3 border-b border-divider py-2.5"
                        : "flex-row items-center gap-3 py-2.5"
                    }
                  >
                    <View className="min-w-0 flex-1">
                      <Text className="font-sans-bold text-[15px]">
                        {line.name}
                      </Text>
                      <Text variant="meta">{`${line.portion} · ${formatNaira(line.unitPrice)} each`}</Text>
                      {gone ? (
                        <Text className="font-sans-bold text-caption text-destructive-text">
                          No longer available
                        </Text>
                      ) : null}
                    </View>
                    <QuantityStepper
                      value={line.quantity}
                      min={1}
                      max={item?.maxQuantity ?? 20}
                      onChange={(q) => setQuantity(vendorId, line.itemId, q)}
                    />
                    <Pressable
                      onPress={() => setQuantity(vendorId, line.itemId, 0)}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${line.name}`}
                      hitSlop={8}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color={colors.subtle}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </View>

            <Input
              label="Plate name (optional)"
              value={name}
              onChangeText={setName}
              placeholder="Ada's lunch"
              maxLength={40}
            />
            <Input
              label="Note to the vendor"
              value={note}
              onChangeText={setNote}
              placeholder="Less pepper please"
              maxLength={140}
            />

            <SegmentedControl
              options={data.modes.map((m) => ({
                label: MODE_LABEL[m],
                value: m,
              }))}
              value={mode}
              onChange={(value) => setMode(value as FulfilmentMode)}
            />

            {delivery ? (
              <View
                style={SHADOWS.card}
                className="flex-row items-center gap-3 rounded-card border border-card-border bg-card px-3.5 py-3"
              >
                <Ionicons
                  name="location-outline"
                  size={22}
                  color={colors["brand-text"]}
                />
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-bold text-label" numberOfLines={1}>
                    {address?.label ?? "No delivery address yet"}
                  </Text>
                  <Text variant="caption" numberOfLines={1}>
                    {address
                      ? `Prep about ${data.prepMinutes} min`
                      : "Add one to send a delivery plate"}
                  </Text>
                </View>
                <Pressable
                  onPress={nav.openAddresses}
                  accessibilityRole="button"
                  hitSlop={8}
                >
                  <Text className="font-sans-bold text-label text-brand-text">
                    {address ? "Change" : "Add"}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>

      {data ? (
        <ActionBar note="You only pay after the vendor accepts.">
          <Button disabled={blocked} loading={send.isPending} onPress={submit}>
            {`Send to vendor · ${formatNaira(plateTotal(quantities, items))}`}
          </Button>
        </ActionBar>
      ) : null}
    </View>
  );
}
