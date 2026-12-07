import { useMemo } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EmptyState } from "~/components/ui/empty-state";
import { ScreenHeader } from "~/components/ui/screen-header";
import { Skeleton } from "~/components/ui/skeleton";
import { StatTile } from "~/components/ui/stat-tile";
import { Text } from "~/components/ui/text";
import { formatNaira } from "~/lib/utils/format";
import { useDashboard, useEarningRows, useEarningSummary } from "../hooks";

// Earnings board: four tiles (Today, Yesterday, Cash collected today, Total
// earnings), then History: one flat row per delivery with what it paid you and
// the cash you collected on it.
export function EarningsScreen() {
  const insets = useSafeAreaInsets();
  const summary = useEarningSummary();
  const dashboard = useDashboard();
  const rows = useEarningRows("earnings");
  const collections = useEarningRows("collections");

  const collectedByOrder = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of collections.data ?? []) {
      map.set(row.order_code, Number(row.collection_amount) || 0);
    }
    return map;
  }, [collections.data]);

  const data = summary.data;
  const dash = dashboard.data;
  const tiles: {
    label: string;
    value: string | undefined;
    icon: React.ComponentProps<typeof StatTile>["icon"];
  }[] = [
    { label: "Today", value: data?.today_earning, icon: "wallet-outline" },
    {
      label: "Yesterday",
      value: data?.yesterday_earning,
      icon: "stats-chart-outline",
    },
    {
      label: "Cash collected today",
      value: dash?.today_collection,
      icon: "pricetag-outline",
    },
    {
      label: "Total earnings",
      value: dash?.total_earning,
      icon: "shield-checkmark-outline",
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-transparent"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: 24,
        paddingHorizontal: 20,
        gap: 14,
      }}
    >
      <ScreenHeader title="Earnings" />
      <View className="flex-row flex-wrap gap-3">
        {tiles.map((tile) =>
          summary.isLoading || dashboard.isLoading ? (
            <Skeleton
              key={tile.label}
              className="h-[120px] w-[48%] rounded-card"
            />
          ) : (
            <StatTile
              key={tile.label}
              label={tile.label}
              value={tile.value?.replace(/\.00$/, "") ?? "—"}
              icon={tile.icon}
              className="w-[48%] grow"
            />
          ),
        )}
      </View>

      <Text variant="heading" className="mt-2 text-xl">
        History
      </Text>

      {rows.isLoading ? (
        <Skeleton className="h-48 rounded-card" />
      ) : rows.isError ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Couldn't load your history"
          actionLabel="Retry"
          onAction={() => void rows.refetch()}
        />
      ) : rows.data && rows.data.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No earnings yet"
          message="Complete a delivery and it shows up here."
        />
      ) : (
        <View>
          {rows.data?.map((row) => (
            <View
              key={row.id}
              className="min-h-16 flex-row items-center justify-between gap-3 border-b border-divider py-3"
            >
              <View className="min-w-0 flex-1">
                <Text className="font-sans-bold text-[15px]">{`#${row.order_code}`}</Text>
                <Text variant="meta">{row.date}</Text>
              </View>
              <View className="items-end">
                <Text className="font-sans-extrabold text-base text-success-text">
                  {formatNaira(row.earning_amount)}
                </Text>
                <Text variant="meta">{`Collected ${formatNaira(collectedByOrder.get(row.order_code) ?? 0)}`}</Text>
              </View>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}
