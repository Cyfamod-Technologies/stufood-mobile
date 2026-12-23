import { GridCell, useGridList } from "~/components/content-column";
import { useCallback, useMemo, useState, type ReactElement } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "~/lib/colors";
import { EmptyState } from "~/components/ui/empty-state";
import { Chip } from "~/components/ui/chip";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { ScreenHeader } from "~/components/ui/screen-header";
import { QueryErrorState } from "~/components/query-error-state";
// DISABLED(plate): plate requests are switched off. To re-enable, uncomment
// every DISABLED(plate) block in this file and drop the plate-free lines that
// replace them (each block says which).
// import { isPlateRequestsEnabled } from "~/features/seller-plates/config";
// import {
//   PlateRequestCard,
//   PlateRequestCardSkeleton,
// } from "~/features/seller-plates/components/plate-request-card";
// import { useNeedsResponse } from "~/features/seller-plates/hooks";
import { DELIVERY_FILTERS, PAYMENT_FILTERS } from "../constants";
import { useOrders } from "../hooks";
import type { DeliveryStatus, OrderSummary, PaymentStatus } from "../types";
import { OrderCard, OrderCardSkeleton } from "./order-card";

// DISABLED(plate): to re-enable, use this instead of the line below:
// // "needs_response" is the plate-request chip: it is not an order status, so
// // it never reaches the orders API.
// type FilterValue = DeliveryStatus | "" | "needs_response";
type FilterValue = DeliveryStatus | "";

function parseStatusParam(value: string | undefined): FilterValue {
  // DISABLED(plate):
  // if (value === "needs_response" && isPlateRequestsEnabled) return value;
  const match = DELIVERY_FILTERS.find((f) => f.value && f.value === value);
  return match ? (match.value as DeliveryStatus) : "";
}

// Orders tab (board): wrapped chips, the status ones map to the API's
// delivery_status filter and Paid / Unpaid to payment_status.

export function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const grid = useGridList();
  const colors = useThemeColors();
  // Home links here with ?status=pending; `t` forces a re-apply on repeat taps.
  const params = useLocalSearchParams<{ status?: string; t?: string }>();

  const [delivery, setDelivery] = useState<FilterValue>(
    parseStatusParam(params.status),
  );
  // DISABLED(plate):
  // const plates = useNeedsResponse();
  const [payment, setPayment] = useState<PaymentStatus | "">("");
  const [pulling, setPulling] = useState(false);

  // Re-apply the filter whenever Home links here again (adjusted during render
  // rather than in an effect).
  const paramKey = `${params.status ?? ""}|${params.t ?? ""}`;
  const [appliedKey, setAppliedKey] = useState(paramKey);
  if (appliedKey !== paramKey) {
    setAppliedKey(paramKey);
    if (params.status !== undefined) {
      setDelivery(parseStatusParam(params.status));
    }
  }

  // DISABLED(plate): to re-enable, use this instead of `onlyPlates = false`:
  // const onlyPlates = delivery === "needs_response";
  const onlyPlates = false;
  const query = useOrders(
    {
      deliveryStatus: onlyPlates ? undefined : delivery || undefined,
      paymentStatus: payment || undefined,
    },
    { enabled: !onlyPlates },
  );
  const { fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = query;

  const orders = useMemo(
    () => query.data?.pages.flatMap((page) => page.orders) ?? [],
    [query.data],
  );

  const openOrder = useCallback(
    (order: OrderSummary) =>
      router.push({
        pathname: "/orders/[id]",
        params: { id: String(order.id) },
      }),
    [router],
  );

  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const refresh = useCallback(() => {
    setPulling(true);
    // DISABLED(plate): to re-enable, use this instead of the two lines below:
    // Promise.all([
    //   onlyPlates ? Promise.resolve() : refetch(),
    //   isPlateRequestsEnabled ? plates.refetch() : Promise.resolve(),
    // ]).finally(() => setPulling(false));
    // }, [refetch, plates, onlyPlates]);
    refetch().finally(() => setPulling(false));
  }, [refetch]);

  // DISABLED(plate): to re-enable, use this instead of the two lines below it:
  // // Plate requests sit above the orders: all of them under "All", only the
  // // ones waiting for an answer under "Needs response", none under the order
  // // status chips.
  // const plateRows = !isPlateRequestsEnabled
  //   ? []
  //   : onlyPlates
  //     ? plates.pending
  //     : delivery === "" && payment === ""
  //       ? (plates.data ?? [])
  //       : [];
  // const filterOptions = useMemo(
  //   () =>
  //     isPlateRequestsEnabled
  //       ? [
  //           {
  //             value: "needs_response" as const,
  //             label: plates.pending.length
  //               ? `Needs response ${plates.pending.length}`
  //               : "Needs response",
  //             icon: "timer-outline" as const,
  //           },
  //           ...DELIVERY_FILTERS,
  //         ]
  //       : DELIVERY_FILTERS,
  //   [plates.pending.length],
  // );
  const plateRows: never[] = [];
  const filterOptions = DELIVERY_FILTERS;

  const header = (
    <View className="gap-4 pb-2">
      <ScreenHeader
        title="Orders"
        right={
          <RoundIconButton
            icon="notifications-outline"
            label="Notifications"
            onPress={() => router.push("/notifications")}
          />
        }
      />
      <View
        accessibilityLabel="Filter orders"
        className="flex-row flex-wrap gap-2"
      >
        {filterOptions.map((option) => (
          <Chip
            key={option.value || "all"}
            label={option.label}
            // DISABLED(plate): only the plate chip had an icon:
            // icon={"icon" in option ? option.icon : undefined}
            selected={option.value === delivery}
            onPress={() => setDelivery(option.value)}
          />
        ))}
        {PAYMENT_FILTERS.filter((f) => f.value).map((f) => (
          <Chip
            key={f.value}
            label={f.label}
            selected={payment === f.value}
            onPress={() => setPayment(payment === f.value ? "" : f.value)}
          />
        ))}
      </View>
      {/* DISABLED(plate): see the imports above.
      {plates.isPending && isPlateRequestsEnabled && !query.isPending ? (
        <PlateRequestCardSkeleton />
      ) : null}
      {plateRows.map((request) => (
        <PlateRequestCard key={request.id} request={request} />
      ))}
      */}
    </View>
  );

  let empty: ReactElement | null;
  if (onlyPlates) {
    // DISABLED(plate): `plates.isPending ||` removed from the next line.
    empty =
      plateRows.length > 0 ? null : (
        <EmptyState
          icon="checkmark-done-outline"
          title="Nothing needs a response"
          message="New plate requests show up here with a 10 minute timer."
        />
      );
  } else if (plateRows.length > 0 && !query.isPending && !query.isError) {
    empty = null;
  } else if (query.isPending) {
    empty = (
      <View className="gap-4">
        <OrderCardSkeleton />
        <OrderCardSkeleton />
        <OrderCardSkeleton />
      </View>
    );
  } else if (query.isError) {
    empty = <QueryErrorState what="your orders" onRetry={() => refetch()} />;
  } else {
    const filtered = delivery !== "" || payment !== "";
    empty = (
      <EmptyState
        icon="receipt-outline"
        title={filtered ? "No matching orders" : "No orders yet"}
        message={
          filtered
            ? "Try another status, or clear the filters."
            : "New orders show up here with a sound."
        }
        actionLabel={filtered ? "Clear filters" : undefined}
        onAction={() => {
          setDelivery("");
          setPayment("");
        }}
      />
    );
  }

  return (
    <View className="flex-1">
      <FlatList
        key={grid.key}
        numColumns={grid.numColumns}
        columnWrapperStyle={grid.columnWrapperStyle}
        data={onlyPlates ? [] : orders}
        keyExtractor={(order) => String(order.id)}
        renderItem={({ item }) => (
          <GridCell>
            <OrderCard order={item} onPress={openOrder} />
          </GridCell>
        )}
        ListHeaderComponent={header}
        ListEmptyComponent={empty ?? undefined}
        ListFooterComponent={
          isFetchingNextPage ? (
            <View className="py-4">
              <ActivityIndicator color={colors["brand-text"]} />
            </View>
          ) : undefined
        }
        contentContainerStyle={{
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 20,
          gap: 12,
        }}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}
