import { GridCell, useGridList } from "~/components/content-column";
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
import { QueryErrorState } from "~/components/query-error-state";
import { Button } from "~/components/ui/button";
import { Chip } from "~/components/ui/chip";
import { Dialog } from "~/components/ui/dialog";
import { EmptyState } from "~/components/ui/empty-state";
import { ScreenHeader } from "~/components/ui/screen-header";
import { Skeleton } from "~/components/ui/skeleton";
// DISABLED(plate): the "Dishes | Build your own" switch is off. To re-enable,
// uncomment these imports, `MenuSide`/`SIDES`/`side` below, the switch and the
// panel in the render, and show the dish list only when `side === "dishes"`.
// import { SegmentedControl } from "~/components/ui/segmented-control";
// import { BuildYourOwnPanel } from "~/features/seller-plates/components/build-your-own-panel";
// import { isPlateRequestsEnabled } from "~/features/seller-plates/config";
import { MENU_LABELS } from "../constants";
import {
  useChangeProductStatus,
  useDeleteProduct,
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
import { MenuItemRow } from "./menu-item-row";
import { SearchField } from "./search-field";

// Space under the list so the last row clears the floating Add button.
const LIST_BOTTOM_PADDING = 112;

// DISABLED(plate): see the imports above.
// type MenuSide = "dishes" | "build";
//
// const SIDES = [
//   { label: "Dishes", value: "dishes" },
//   { label: "Build your own", value: "build" },
// ];

export function MenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const grid = useGridList(20);
  const colors = useThemeColors();

  const [searchText, setSearchText] = useState("");
  const search = useDebouncedValue(searchText.trim());
  // TODO(backend): this filter runs on the loaded pages only (no server
  // params yet), see utils.ts.
  const [foodFilter, setFoodFilter] = useState<FoodFilter>("all");
  // DISABLED(plate): see the imports above.
  // const [side, setSide] = useState<MenuSide>("dishes");
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState<SellerProduct | null>(null);
  const remove = useDeleteProduct();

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
  const onEdit = useCallback(
    (product: SellerProduct) =>
      router.push({
        pathname: "/menu/add-food",
        params: { id: String(product.id) },
      }),
    [router],
  );

  const confirmDelete = () => {
    if (!deleting) return;
    remove.mutate(deleting.id, { onSettled: () => setDeleting(null) });
  };

  const renderEmpty = () => {
    if (list.isLoading) {
      return (
        <View className="gap-4" accessibilityLabel="Loading your menu">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[88px] rounded-card" />
          ))}
        </View>
      );
    }
    if (list.isError) {
      return (
        <QueryErrorState what="your menu" onRetry={() => void list.refetch()} />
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
          title="No dishes match"
          message="Try another word."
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
        title="No dishes yet"
        message="Add your first dish to start taking orders."
        actionLabel="Add dish"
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
        <ScreenHeader title="Menu" subtitle={menuSummary(count.data)} />

        {/* DISABLED(plate): see the imports above.
        {isPlateRequestsEnabled ? (
          <SegmentedControl
            options={SIDES}
            value={side}
            onChange={(value) => setSide(value as MenuSide)}
          />
        ) : null}
        */}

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

      {/* DISABLED(plate): see the imports above.
      {side === "build" ? <BuildYourOwnPanel /> : null}
      */}

      <FlatList
        key={grid.key}
        numColumns={grid.numColumns}
        columnWrapperStyle={grid.columnWrapperStyle}
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <GridCell>
            <MenuItemRow
              product={item}
              onTogglePublished={onTogglePublished}
              onDelete={setDeleting}
              onEdit={onEdit}
              busy={isPending && variables?.id === item.id}
            />
          </GridCell>
        )}
        contentContainerStyle={{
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
        Add dish
      </Button>

      <Dialog
        visible={deleting !== null}
        onClose={() => setDeleting(null)}
        title="Delete this dish?"
        message={`${deleting?.name ?? "This dish"} will be removed from your menu. This cannot be undone.`}
        icon="trash-outline"
        tone="error"
        destructive
        primaryLabel="Delete"
        onPrimary={confirmDelete}
        primaryLoading={remove.isPending}
        secondaryLabel="Keep dish"
        onSecondary={() => setDeleting(null)}
      />
    </View>
  );
}
