import { useState } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { Button } from "~/components/ui/button";
import { CategoryTile } from "~/components/ui/category-tile";
import { EmptyState } from "~/components/ui/empty-state";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { SectionHeader } from "~/components/ui/section-header";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { useRoleStore } from "~/lib/stores/role-store";
import { RiderHomeScreen } from "~/features/rider-deliveries/screens/rider-home-screen";
import { useHome } from "../hooks";
import { useFoodNav } from "../navigation";
import { DishCard } from "../components/dish-card";
import { VendorCard } from "../components/vendor-card";
import { statusLabel } from "~/features/customer-orders/components/status-badge";
import { useOrders } from "~/features/customer-orders/hooks";
import type { OrderSummary } from "~/features/customer-orders/types";

// Home is the first tab of both roles: riders see their dashboard, customers
// the food home.
export function HomeScreen() {
  const role = useRoleStore((s) => s.role);
  return role === "rider" ? <RiderHomeScreen /> : <CustomerHomeScreen />;
}

function HomeSkeleton() {
  return (
    <View className="gap-4">
      <View className="flex-row gap-2.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-14 w-14 rounded-[18px]" />
        ))}
      </View>
      <Skeleton className="h-5 w-1/2 rounded-md" />
      <Skeleton className="h-60 rounded-card" />
      <Skeleton className="h-5 w-1/3 rounded-md" />
      <View className="flex-row gap-3">
        <Skeleton className="h-40 flex-1 rounded-card" />
        <Skeleton className="h-40 flex-1 rounded-card" />
      </View>
    </View>
  );
}

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Category tiles carry an icon picked from the name; unknown names get a bowl.
function categoryIcon(name: string): IconName {
  const n = name.toLowerCase();
  if (n === "all") return "apps-outline";
  if (n.includes("rice")) return "restaurant-outline";
  if (n.includes("snack")) return "fast-food-outline";
  if (n.includes("drink") || n.includes("juice")) return "beer-outline";
  if (n.includes("grill") || n.includes("suya")) return "flame-outline";
  if (n.includes("pastr") || n.includes("bake")) return "ice-cream-outline";
  if (n.includes("soup") || n.includes("swallow")) return "water-outline";
  if (n.includes("health") || n.includes("salad")) return "leaf-outline";
  if (n.includes("fast")) return "pizza-outline";
  return "restaurant-outline";
}

// The in-progress order, pinned under the search field until it is delivered.
function ActiveOrderCard({
  order,
  onTrack,
}: {
  order: OrderSummary;
  onTrack: () => void;
}) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-3 rounded-card border border-tint-border bg-tint px-3.5 py-3">
      <View className="h-11 w-11 items-center justify-center rounded-tile bg-primary">
        <Ionicons
          name="bicycle-outline"
          size={24}
          color={colors["primary-foreground"]}
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className="font-sans-bold text-[15px] leading-5"
          numberOfLines={1}
        >
          {`${statusLabel(order.status)} · ${order.etaMinutes} min`}
        </Text>
        <Text variant="meta" numberOfLines={1}>
          {`${order.vendor.name} · #${order.code}`}
        </Text>
      </View>
      <Button size="sm" onPress={onTrack}>
        Track
      </Button>
    </View>
  );
}

// Customer Home board: school pill and bell, search with a filter button, the
// active order card, category tiles, "Open now near you" vendor cards and
// "Popular dishes". The cart lives in the raised tab.
function CustomerHomeScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const home = useHome();
  const active = useOrders("active");
  const [category, setCategory] = useState<number | null>(null);

  const data = home.data;
  const selected =
    data?.categories.find((c) => c.id === category)?.name ?? null;
  const vendors = (data?.vendors ?? []).filter(
    (v) => !selected || v.categories.includes(selected),
  );
  const open = vendors.filter((v) => v.isOpen);
  const closed = vendors.filter((v) => !v.isOpen);
  const popular = (data?.popular ?? []).filter(
    (dish) => !selected || vendors.some((v) => v.id === dish.vendorId),
  );
  const current = active.data?.[0];

  return (
    <ScrollView
      className="flex-1 bg-transparent"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: 24,
        paddingHorizontal: 20,
        gap: 16,
      }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={home.isRefetching && !home.isLoading}
          onRefresh={() => void home.refetch()}
        />
      }
    >
      <View className="flex-row items-center justify-between gap-3">
        <Pressable
          onPress={nav.openSchool}
          accessibilityRole="button"
          accessibilityLabel={`School: ${data?.school ?? ""}. Change school`}
          className="h-11 min-w-0 shrink flex-row items-center gap-2 rounded-pill border-[1.5px] border-border px-3.5 active:opacity-90"
        >
          <Ionicons name="location" size={18} color={colors.primary} />
          <Text numberOfLines={1} className="shrink font-sans-bold text-label">
            {data?.school ?? "Choose your school"}
          </Text>
          <Ionicons
            name="chevron-down"
            size={16}
            color={colors["muted-foreground"]}
          />
        </Pressable>
        <RoundIconButton
          icon="notifications-outline"
          label="Notifications"
          dot={(data?.unreadNotifications ?? 0) > 0}
          onPress={nav.openNotifications}
        />
      </View>

      <View className="flex-row gap-2.5">
        <Pressable
          onPress={() => router.push("/(tabs)/search")}
          accessibilityRole="search"
          accessibilityLabel="Search food or restaurants"
          className="h-field min-w-0 flex-1 flex-row items-center gap-2.5 rounded-field border-[1.5px] border-input bg-field px-4"
        >
          <Ionicons name="search" size={20} color={colors.hint} />
          <Text className="font-sans-medium text-base text-hint">
            Search food or restaurants
          </Text>
        </Pressable>
        <Pressable
          onPress={() => router.push("/(tabs)/search")}
          accessibilityRole="button"
          accessibilityLabel="Filters"
          className="w-field h-field items-center justify-center rounded-field bg-primary active:bg-primary-pressed"
        >
          <Ionicons
            name="options-outline"
            size={22}
            color={colors["primary-foreground"]}
          />
        </Pressable>
      </View>

      {current ? (
        <ActiveOrderCard
          order={current}
          onTrack={() => nav.openTrack(current.id)}
        />
      ) : null}

      {home.isLoading ? (
        <HomeSkeleton />
      ) : home.isError || !data ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Could not load vendors"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={() => void home.refetch()}
        />
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 4, paddingHorizontal: 20 }}
            style={{ marginHorizontal: -20 }}
            className="grow-0"
          >
            <CategoryTile
              label="All"
              active={category === null}
              onPress={() => setCategory(null)}
            >
              <Ionicons
                name={categoryIcon("all")}
                size={26}
                color={colors["brand-text"]}
              />
            </CategoryTile>
            {data.categories.map((c) => (
              <CategoryTile
                key={c.id}
                label={c.name}
                active={category === c.id}
                onPress={() => setCategory(c.id)}
              >
                <Ionicons
                  name={categoryIcon(c.name)}
                  size={26}
                  color={colors["brand-text"]}
                />
              </CategoryTile>
            ))}
          </ScrollView>

          {data.favourites.length > 0 && category === null ? (
            <View className="gap-3">
              <SectionHeader title="Your favourites" />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 14 }}
              >
                {data.favourites.map((vendor) => (
                  <Pressable
                    key={vendor.id}
                    onPress={() => nav.openRestaurant(vendor.id)}
                    accessibilityRole="button"
                    accessibilityLabel={vendor.name}
                    className="w-[72px] items-center gap-1.5"
                  >
                    <ShopLogo uri={vendor.logo} name={vendor.name} size={56} />
                    <Text
                      numberOfLines={1}
                      className="font-sans-semibold text-xs"
                    >
                      {vendor.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          <View className="gap-3">
            <SectionHeader
              title="Open now near you"
              actionLabel="See all"
              onAction={() => router.push("/(tabs)/search")}
            />
            {open.length === 0 ? (
              <EmptyState
                icon="restaurant-outline"
                title="Nothing open here yet"
                message={
                  selected
                    ? `No ${selected.toLowerCase()} vendors are open right now.`
                    : "Check back soon."
                }
                actionLabel={selected ? "Show everything" : undefined}
                onAction={() => setCategory(null)}
              />
            ) : (
              open.map((vendor) => (
                <VendorCard
                  key={vendor.id}
                  vendor={vendor}
                  onPress={() => nav.openRestaurant(vendor.id)}
                />
              ))
            )}
          </View>

          {popular.length > 0 ? (
            <View className="gap-3">
              <SectionHeader
                title="Popular dishes"
                actionLabel="See all"
                onAction={() => router.push("/(tabs)/search")}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingHorizontal: 20 }}
                style={{ marginHorizontal: -20 }}
              >
                {popular.map((dish) => (
                  <DishCard
                    key={dish.id}
                    dish={dish}
                    onPress={() => nav.openDish(dish.id)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          {closed.length > 0 ? (
            <View className="gap-3">
              <SectionHeader title="Closed for now" />
              {closed.map((vendor) => (
                <VendorCard
                  key={vendor.id}
                  vendor={vendor}
                  photoHeight={110}
                  onPress={() => nav.openRestaurant(vendor.id)}
                />
              ))}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
