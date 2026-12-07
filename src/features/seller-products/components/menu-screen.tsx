import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "~/lib/colors";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { MENU_LABELS } from "../constants";
import {
  useChangeProductStatus,
  useDebouncedValue,
  useMenuCount,
  useMenuItems,
} from "../hooks";
import type { SellerProduct } from "../types";
import {
  FOOD_FILTERS,
  matchesFoodFilter,
  menuSummary,
  type FoodFilter,
} from "../utils";
import { Chip } from "./chip";
import { ListHeader } from "./list-header";
import { MenuItemRow } from "./menu-item-row";
import { SearchField } from "./search-field";

// Space under the list so the last row clears the floating Add button.
const LIST_BOTTOM_PADDING = 112;

export function MenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();

  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim());
  // TODO(backend): this filter runs on the loaded pages only (no server
  // params yet), see utils.ts.
  const [foodFilter, setFoodFilter] = useState<FoodFilter>("all");
  const [refreshing, setRefreshing] = useState(false);

  const list = useMenuItems(search);
  const count = useMenuCount();
  const {
    mutate: changeStatus,
    isPending,
    variables,
  } = useChangeProductStatus();

  const filtersActive = foodFilter !== "all";

  const items = useMemo(() => {
    const all = list.data?.pages.flatMap((page) => page.data) ?? [];
    return all.filter((p) => matchesFoodFilter(p, foodFilter));
  }, [list.data, foodFilter]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([list.refetch(), count.refetch()]);
    setRefreshing(false);
  }, [list, count]);

  const onEndReached = () => {
    if (list.hasNextPage && !list.isFetchingNextPage && !list.isError) {
      void list.fetchNextPage();
    }
  };

  const onTogglePublished = useCallback(
    (product: SellerProduct, next: boolean) =>
      changeStatus({ id: product.id, status: next }),
    [changeStatus],
  );

  const goToForm = () => router.push("/menu/add-food");

  const renderEmpty = () => {
    if (list.isLoading) {
      return (
        <View className="gap-4" accessibilityLabel="Loading your menu">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[84px] rounded-[20px]" />
          ))}
        </View>
      );
    }
    if (list.isError) {
      return (
        <EmptyState
          icon="cloud-offline-outline"
          title="Couldn't load your menu"
          message="Check your connection and try again."
          actionLabel="Try again"
          onAction={() => void list.refetch()}
        />
      );
    }
    // A client-side filter over partial data: keep loading before giving up.
    if (filtersActive && list.hasNextPage) {
      return (
        <View className="items-center py-10">
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (search) {
      return (
        <EmptyState
          icon="search-outline"
          title="No results"
          message={`Nothing on your menu matches “${search}”.`}
        />
      );
    }
    if (filtersActive) {
      return (
        <EmptyState
          icon="funnel-outline"
          title="Nothing here"
          message={`No ${MENU_LABELS.plural} match this filter.`}
        />
      );
    }
    return (
      <EmptyState
        icon="restaurant-outline"
        title="Your menu is empty"
        message="Add your first food item and it will show up here."
        actionLabel="Add food item"
        onAction={goToForm}
      />
    );
  };

  const renderFooter = () => {
    if (list.isFetchingNextPage) {
      return (
        <View className="items-center py-4">
          <ActivityIndicator color={colors.primary} />
        </View>
      );
    }
    if (list.isFetchNextPageError) {
      return (
        <View className="items-center py-3">
          <Button
            variant="soft"
            size="sm"
            onPress={() => void list.fetchNextPage()}
          >
            {"Couldn't load more. Retry"}
          </Button>
        </View>
      );
    }
    return null;
  };

  return (
    <View className="flex-1">
      <View className="gap-4 px-5 pb-4" style={{ paddingTop: insets.top + 12 }}>
        <ListHeader title="Menu" subtitle={menuSummary(count.data)} />

        <SearchField
          value={searchText}
          onChangeText={setSearchText}
          placeholder={MENU_LABELS.search}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-5 grow-0"
          contentContainerStyle={{ gap: 8, paddingHorizontal: 20 }}
          accessibilityRole="tablist"
        >
          {FOOD_FILTERS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={foodFilter === option.value}
              onPress={() => setFoodFilter(option.value)}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <MenuItemRow
            product={item}
            onTogglePublished={onTogglePublished}
            busy={isPending && variables?.id === item.id}
          />
        )}
        contentContainerStyle={{
          gap: 16,
          paddingHorizontal: 20,
          paddingBottom: LIST_BOTTOM_PADDING,
        }}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      <Button
        onPress={goToForm}
        icon={
          <Ionicons name="add" size={26} color={colors["primary-foreground"]} />
        }
        className="absolute bottom-5 right-5 min-h-[60px] pl-[18px] pr-6"
      >
        Add food
      </Button>
    </View>
  );
}
