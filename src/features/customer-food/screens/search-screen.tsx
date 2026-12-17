import { ResponsiveGrid } from "~/components/content-column";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Chip } from "~/components/ui/chip";
import { EmptyState } from "~/components/ui/empty-state";
import { Input } from "~/components/ui/input";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { DishRow } from "../components/dish-row";
import { VendorRow } from "../components/vendor-row";
import { useRecentSearches } from "../recent-searches";
import { useCategories, useSearch, useTrending } from "../hooks";
import { useFoodNav } from "../navigation";
import type { FulfilmentMode } from "../types";

const UNDER = 3000;

// Search board: the field, Delivery / Pickup / Under ₦3,000 / Open now filter
// chips and the results in two sections, Vendors then Dishes. Before typing it
// shows recent searches (kept on the device), trending searches and the food
// types.
export function SearchScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const nav = useFoodNav();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<FulfilmentMode | null>(null);
  const [cheap, setCheap] = useState(false);
  const [category, setCategory] = useState<number | null>(null);
  const [openNow, setOpenNow] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const recent = useRecentSearches();

  useEffect(() => {
    void recent.hydrate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wait for a pause in typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(text.trim());
      recent.add(text);
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const active =
    query.length > 0 || mode !== null || cheap || category !== null || openNow;
  const results = useSearch({
    q: query,
    mode,
    maxPrice: cheap ? UNDER : null,
    category,
  });
  const trending = useTrending();
  const categories = useCategories();

  const clear = () => {
    setText("");
    setQuery("");
    setMode(null);
    setCheap(false);
    setCategory(null);
    setOpenNow(false);
  };

  const vendors = (results.data?.vendors ?? []).filter(
    (v) => !openNow || v.isOpen,
  );
  const dishes = results.data?.dishes ?? [];

  return (
    <ScrollView
      className="flex-1 bg-transparent"
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: 24,
        paddingHorizontal: 20,
        gap: 14,
      }}
      keyboardShouldPersistTaps="handled"
    >
      {/* One Filters control only: the orange button beside the field. */}
      {!active ? (
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-screen-title tracking-[-0.3px]"
        >
          Search
        </Text>
      ) : null}

      <View className="flex-row gap-2.5">
        <View className="min-w-0 flex-1">
          <Input
            value={text}
            onChangeText={setText}
            placeholder="Search food or vendors"
            autoCorrect={false}
            returnKeyType="search"
            startAdornment={
              <Ionicons name="search" size={20} color={colors.hint} />
            }
            endAdornment={
              active ? (
                <Pressable
                  onPress={clear}
                  accessibilityLabel="Clear search"
                  hitSlop={10}
                >
                  <Ionicons
                    name="close-circle"
                    size={20}
                    color={colors.subtle}
                  />
                </Pressable>
              ) : undefined
            }
          />
        </View>
        <Pressable
          onPress={() => setShowFilters((v) => !v)}
          accessibilityRole="button"
          accessibilityLabel="Filters"
          style={{ width: 52, height: 52 }}
          className="items-center justify-center rounded-field bg-primary active:bg-primary-pressed"
        >
          <Ionicons
            name="options-outline"
            size={22}
            color={colors["primary-foreground"]}
          />
        </Pressable>
      </View>

      {active || showFilters ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          className="grow-0"
        >
          <Chip
            label="Delivery"
            selected={mode === "delivery"}
            onPress={() => setMode(mode === "delivery" ? null : "delivery")}
          />
          <Chip
            label="Pickup"
            selected={mode === "pickup"}
            onPress={() => setMode(mode === "pickup" ? null : "pickup")}
          />
          <Chip
            label="Under ₦3,000"
            selected={cheap}
            onPress={() => setCheap(!cheap)}
          />
          <Chip
            label="Open now"
            selected={openNow}
            onPress={() => setOpenNow(!openNow)}
          />
        </ScrollView>
      ) : null}

      {!active ? (
        <View className="gap-4">
          {recent.terms.length > 0 ? (
            <View className="gap-2.5">
              <Text className="font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                RECENT
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {recent.terms.map((term) => (
                  <Chip key={term} label={term} onPress={() => setText(term)} />
                ))}
              </View>
            </View>
          ) : null}
          {(trending.data ?? []).length > 0 ? (
            <View>
              <Text className="mb-1 font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                TRENDING ON YOUR CAMPUS
              </Text>
              {(trending.data ?? []).map((term, i) => (
                <Pressable
                  key={term}
                  onPress={() => setText(term)}
                  accessibilityRole="button"
                  className="min-h-12 flex-row items-center gap-3 border-b border-divider py-2.5"
                >
                  <Text className="w-6 font-sans-bold text-[15px] text-brand-text">
                    {i + 1}
                  </Text>
                  <Text className="flex-1 font-sans-semibold text-base">
                    {term}
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.subtle}
                  />
                </Pressable>
              ))}
            </View>
          ) : null}
          {recent.terms.length === 0 &&
          !trending.isLoading &&
          (trending.data ?? []).length === 0 ? (
            // Nothing to suggest yet (new account, no campus trends): a
            // prompt and the food categories instead of a blank page.
            <View className="gap-2">
              <EmptyState
                icon="search-outline"
                title="What are you craving?"
                message="Search for a dish, like jollof or suya, or a vendor by name."
              />
              <View className="flex-row flex-wrap justify-center gap-2">
                {(categories.data ?? []).slice(0, 6).map((c) => (
                  <Chip
                    key={c.id}
                    label={c.name}
                    onPress={() => setCategory(c.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : results.isLoading ? (
        <View className="gap-3">
          <Skeleton className="h-24 rounded-card" />
          <Skeleton className="h-24 rounded-card" />
        </View>
      ) : results.isError ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Search isn't working"
          message="Check your connection and try again."
          actionLabel="Retry"
          onAction={() => void results.refetch()}
        />
      ) : dishes.length === 0 && vendors.length === 0 ? (
        <View className="gap-2">
          <EmptyState
            icon="search-outline"
            title={query ? `No results for "${query}"` : "Nothing found"}
            message="Try another word or browse a category."
            actionLabel="Clear search"
            onAction={clear}
          />
          <View className="flex-row flex-wrap justify-center gap-2">
            {(categories.data ?? []).slice(0, 4).map((c) => (
              <Chip
                key={c.id}
                label={c.name}
                onPress={() => {
                  setText("");
                  setCategory(c.id);
                }}
              />
            ))}
          </View>
        </View>
      ) : (
        <>
          {vendors.length > 0 ? (
            <View className="gap-3">
              <Text className="font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                VENDORS
              </Text>
              <ResponsiveGrid>
                {vendors.map((vendor) => (
                  <VendorRow
                    key={vendor.id}
                    vendor={vendor}
                    onPress={() => nav.openRestaurant(vendor.id)}
                  />
                ))}
              </ResponsiveGrid>
            </View>
          ) : null}
          {dishes.length > 0 ? (
            <View>
              <Text className="mb-1 font-sans-bold text-meta tracking-[0.5px] text-muted-foreground">
                DISHES
              </Text>
              <ResponsiveGrid gap={20} rowGap={0}>
                {dishes.map((dish) => (
                  <DishRow
                    key={dish.id}
                    dish={dish}
                    showVendor
                    onPress={() => nav.openDish(dish.id)}
                  />
                ))}
              </ResponsiveGrid>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
