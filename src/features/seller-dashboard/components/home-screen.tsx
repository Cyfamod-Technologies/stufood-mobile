import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { Screen } from "~/components/screen";
import { QueryErrorState } from "~/components/query-error-state";
// DISABLED(plate): plate requests are switched off. To re-enable, uncomment
// this import and the plate-request invalidation in `refresh` below.
// import { isPlateRequestsEnabled } from "~/features/seller-plates/config";
import { Skeleton } from "~/components/ui/skeleton";
import { useShopInfo } from "~/features/seller-shop/hooks";
import { useThemeColors } from "~/lib/colors";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import { FoodHome } from "./home-layouts";

function HomeSkeleton() {
  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-3">
        <Skeleton className="h-12 w-12 rounded-[16px]" />
        <View className="flex-1 gap-2">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-5 w-40" />
        </View>
        <Skeleton className="h-11 w-11 rounded-full" />
        <Skeleton className="h-11 w-11 rounded-full" />
      </View>
      <Skeleton className="h-[210px] rounded-card" />
      <View className="flex-row gap-2.5">
        <Skeleton className="h-[122px] flex-1 rounded-card" />
        <Skeleton className="h-[122px] flex-1 rounded-card" />
        <Skeleton className="h-[122px] flex-1 rounded-card" />
      </View>
      <Skeleton className="h-6 w-1/2" />
      <Skeleton className="h-40 rounded-card" />
    </View>
  );
}

// Home tab. Every vendor is a food shop, so there is a single layout.
export function HomeScreen() {
  const colors = useThemeColors();
  const queryClient = useQueryClient();
  const shop = useShopInfo();
  const [pulling, setPulling] = useState(false);

  const refresh = async () => {
    setPulling(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.seller.shop }),
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.seller.dashboard,
        }),
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.seller.orders.all,
        }),
        // DISABLED(plate): uncomment with the import above to re-enable.
        // isPlateRequestsEnabled
        //   ? queryClient.invalidateQueries({
        //       queryKey: QUERY_KEYS.seller.plates.requests,
        //     })
        //   : Promise.resolve(),
        // Only the unread count: loading the list marks everything as read,
        // so it is left for the Notifications screen.
        queryClient.invalidateQueries({
          queryKey: [...QUERY_KEYS.seller.notifications, "unread"],
        }),
      ]);
    } finally {
      setPulling(false);
    }
  };

  let content;
  if (shop.isPending) {
    content = <HomeSkeleton />;
  } else if (shop.isError || !shop.data) {
    content = (
      <QueryErrorState what="your dashboard" onRetry={() => shop.refetch()} />
    );
  } else {
    content = <FoodHome shop={shop.data} />;
  }

  return (
    <Screen
      contentContainerStyle={{ gap: 16 }}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={refresh}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      {content}
    </Screen>
  );
}
