import { RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ResponsiveGrid } from "~/components/content-column";
import { BackButton } from "~/components/ui/back-button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";
import { VendorRow } from "../components/vendor-row";
import { useHome, useVendors } from "../hooks";
import { useFoodNav } from "../navigation";

// Home "See all": every food vendor of the chosen school, open ones first.
export function VendorsScreen() {
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const query = useVendors();
  const school = useHome().data?.school;
  const pull = usePullToRefresh([query.refetch]);
  const vendors = [...(query.data ?? [])].sort(
    (a, b) => Number(b.isOpen) - Number(a.isOpen),
  );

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
        paddingBottom: 28,
        paddingHorizontal: 20,
        gap: 14,
      }}
    >
      <View className="flex-row items-center gap-3">
        <BackButton />
        <View className="flex-1 items-center">
          <Text variant="headerTitle">Vendors near you</Text>
          {school ? (
            <Text variant="meta" numberOfLines={1}>
              {school}
            </Text>
          ) : null}
        </View>
        <View className="w-11" />
      </View>
      {query.isLoading ? (
        <View className="gap-3">
          <Skeleton className="h-20 rounded-card" />
          <Skeleton className="h-20 rounded-card" />
          <Skeleton className="h-20 rounded-card" />
        </View>
      ) : query.isError ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Couldn't load vendors"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={() => void query.refetch()}
        />
      ) : vendors.length === 0 ? (
        <EmptyState
          icon="restaurant-outline"
          title="No vendors here yet"
          message="Check back soon."
        />
      ) : (
        <ResponsiveGrid>
          {vendors.map((vendor) => (
            <VendorRow
              key={vendor.id}
              vendor={vendor}
              onPress={() => nav.openRestaurant(vendor.id)}
            />
          ))}
        </ResponsiveGrid>
      )}
    </ScrollView>
  );
}
