import { ResponsiveGrid } from "~/components/content-column";
import { useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Chip } from "~/components/ui/chip";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { EmptyState } from "~/components/ui/empty-state";
import { ScreenHeader } from "~/components/ui/screen-header";
import { Skeleton } from "~/components/ui/skeleton";
import { DeliveryCard } from "../components/delivery-card";
import { useDeliveries } from "../hooks";
import type { DeliveryItem, DeliveryTab } from "../types";
import { foodFirst } from "../utils";

const TABS: { value: DeliveryTab; label: string; empty: string }[] = [
  {
    value: "assigned",
    label: "Assigned",
    empty: "Deliveries assigned to you show up here.",
  },
  {
    value: "picked_up",
    label: "Picked up",
    empty: "Orders you collected from a vendor show up here.",
  },
  {
    value: "on_the_way",
    label: "On the way",
    empty: "Orders you are delivering right now show up here.",
  },
  {
    value: "completed",
    label: "Completed",
    empty: "Finished deliveries show up here.",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    empty: "Cancelled deliveries show up here.",
  },
];

function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
      {children}
    </Text>
  );
}

// Deliveries board: "Your orders by status" with a chip per status and the
// deliveries of the chosen one. Food is time sensitive, so when a rider holds
// both food and products to collect, food is listed first and a warning says
// that collecting a product first would leave the food waiting.
export function DeliveriesScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<DeliveryTab>("assigned");
  const list = useDeliveries(tab);
  const pull = usePullToRefresh([list.refetch]);
  const current = TABS.find((t) => t.value === tab) ?? TABS[0];
  const items: DeliveryItem[] = foodFirst(list.data ?? []);
  const food = items.filter((i) => i.item_type === "food");
  const products = items.filter((i) => i.item_type !== "food");
  const mixed = tab === "assigned" && food.length > 0 && products.length > 0;
  const open = (item: DeliveryItem) =>
    router.push({
      pathname: "/(tabs)/deliveries/[id]",
      params: { id: String(item.id) },
    });

  return (
    <ScrollView
      refreshControl={
        <RefreshControl
          refreshing={pull.refreshing}
          onRefresh={() => void pull.onRefresh()}
        />
      }
      className="flex-1 bg-transparent"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: 24,
        gap: 14,
      }}
    >
      <View className="px-5">
        <ScreenHeader title="Deliveries" subtitle="Your orders by status" />
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
        className="grow-0"
      >
        {TABS.map((t) => (
          <Chip
            key={t.value}
            label={t.label}
            selected={tab === t.value}
            onPress={() => setTab(t.value)}
          />
        ))}
      </ScrollView>
      <View className="gap-3 px-5">
        {list.isLoading ? (
          <>
            <Skeleton className="h-32 rounded-card" />
            <Skeleton className="h-32 rounded-card" />
          </>
        ) : list.isError ? (
          <EmptyState
            kind="error"
            icon="cloud-offline-outline"
            title="Couldn't load deliveries"
            actionLabel="Retry"
            onAction={() => void list.refetch()}
          />
        ) : list.data && list.data.length === 0 ? (
          <EmptyState
            icon="bicycle-outline"
            title={`No ${current.label.toLowerCase()} deliveries`}
            message={current.empty}
          />
        ) : mixed ? (
          <>
            <Notice tone="warning" title="Food is waiting">
              Picking up a product first would leave the food waiting.
            </Notice>
            <SectionLabel>FOOD FIRST · TIME-SENSITIVE</SectionLabel>
            <ResponsiveGrid>
              {food.map((item) => (
                <DeliveryCard
                  key={item.id}
                  item={item}
                  onPress={() => open(item)}
                />
              ))}
            </ResponsiveGrid>
            <SectionLabel>PRODUCTS</SectionLabel>
            <ResponsiveGrid>
              {products.map((item) => (
                <DeliveryCard
                  key={item.id}
                  item={item}
                  onPress={() => open(item)}
                />
              ))}
            </ResponsiveGrid>
          </>
        ) : (
          <ResponsiveGrid>
            {items.map((item) => (
              <DeliveryCard
                key={item.id}
                item={item}
                onPress={() => open(item)}
              />
            ))}
          </ResponsiveGrid>
        )}
      </View>
    </ScrollView>
  );
}
