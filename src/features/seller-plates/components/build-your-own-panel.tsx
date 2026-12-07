import { useRouter } from "expo-router";
import { ScrollView, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { QueryErrorState } from "~/components/query-error-state";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { Chip } from "~/components/ui/chip";
import { EmptyState } from "~/components/ui/empty-state";
import { QuantityStepper } from "~/components/ui/quantity-stepper";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { Toggle } from "~/components/ui/toggle";
import { useThemeColors } from "~/lib/colors";
import { MIN_ITEMS_RANGE, PLATE_CATEGORIES } from "../constants";
import {
  usePlateItems,
  usePlateSettings,
  useSetPlateItemAvailable,
  useUpdatePlateSettings,
} from "../hooks";
import type { PlateCategoryKey, PlateItem } from "../types";
import { categoryLabel, groupItems, isBuilderLive } from "../utils";
import { PlateItemRow } from "./plate-item-row";

export function editPlateItemHref(id?: number) {
  return id === undefined
    ? ({ pathname: "/menu/add-plate-item" } as const)
    : ({
        pathname: "/menu/add-plate-item",
        params: { id: String(id) },
      } as const);
}

function PanelSkeleton() {
  return (
    <View className="gap-3 px-5" accessibilityLabel="Loading Build your own">
      <Skeleton className="h-[76px] rounded-card" />
      <Skeleton className="h-[120px] rounded-card" />
      <Skeleton className="h-6 w-24" />
      <Skeleton className="h-16 rounded-card" />
      <Skeleton className="h-16 rounded-card" />
    </View>
  );
}

// The "Build your own" side of the Menu tab: the shop-level switch, the plate
// rules (minimum items, required categories) and the plate items grouped by
// category. A sold-out switch here is also flipped when a plate is declined
// for an unavailable item. Customers see the Build your plate button only when
// the switch is on and at least one item is available.
export function BuildYourOwnPanel() {
  const router = useRouter();
  const colors = useThemeColors();
  const settings = usePlateSettings();
  const items = usePlateItems();
  const updateSettings = useUpdatePlateSettings();
  const setAvailable = useSetPlateItemAvailable();

  if (settings.isPending || items.isPending) return <PanelSkeleton />;
  if (settings.isError || items.isError || !settings.data || !items.data) {
    return (
      <QueryErrorState
        what="Build your own"
        onRetry={() => {
          void settings.refetch();
          void items.refetch();
        }}
      />
    );
  }

  const { enabled, minItems, requiredCategories } = settings.data;
  const groups = groupItems(items.data);
  const live = isBuilderLive(enabled, items.data);

  const toggleCategory = (key: PlateCategoryKey) =>
    updateSettings.mutate({
      requiredCategories: requiredCategories.includes(key)
        ? requiredCategories.filter((k) => k !== key)
        : [...requiredCategories, key],
    });

  const toggleItem = (item: PlateItem, available: boolean) =>
    setAvailable.mutate({ id: item.id, available });

  return (
    <ScrollView
      contentContainerClassName="gap-3.5 px-5 pb-28"
      showsVerticalScrollIndicator={false}
    >
      <Card
        className={
          enabled
            ? "flex-row items-center gap-3 border-tint-border bg-tint p-3.5"
            : "flex-row items-center gap-3 p-3.5"
        }
      >
        <View className="flex-1 gap-0.5">
          <View className="flex-row items-center gap-2">
            <Text variant="heading">Build your own</Text>
            <Badge label="New" />
          </View>
          <Text variant="meta">
            Let customers build a plate from your single items.
          </Text>
        </View>
        <Toggle
          value={enabled}
          onValueChange={(value) => updateSettings.mutate({ enabled: value })}
          label="Build your own"
        />
      </Card>

      {!enabled ? (
        <EmptyState
          icon="restaurant-outline"
          title="Feature is off"
          message="Customers will not see the Build your plate button."
        />
      ) : (
        <>
          <Card className="gap-3 p-3.5">
            <Text variant="heading" className="text-[15px]">
              Shop rules
            </Text>
            <View className="flex-row items-center justify-between">
              <Text className="text-sm">Minimum items</Text>
              <QuantityStepper
                value={minItems}
                min={MIN_ITEMS_RANGE.min}
                max={MIN_ITEMS_RANGE.max}
                onChange={(value) => updateSettings.mutate({ minItems: value })}
              />
            </View>
            <View className="gap-2">
              <Text className="text-sm">Plates must include</Text>
              <View className="flex-row flex-wrap gap-2">
                {PLATE_CATEGORIES.map((category) => (
                  <Chip
                    key={category.key}
                    label={category.label}
                    selected={requiredCategories.includes(category.key)}
                    icon={
                      requiredCategories.includes(category.key)
                        ? "checkmark"
                        : undefined
                    }
                    onPress={() => toggleCategory(category.key)}
                  />
                ))}
              </View>
              <Text variant="caption">
                {requiredCategories.length === 0
                  ? "No required category."
                  : `At least 1 from: ${requiredCategories.map(categoryLabel).join(", ")}.`}
              </Text>
            </View>
          </Card>

          {!live && groups.length > 0 ? (
            <View className="flex-row items-center gap-2">
              <Ionicons
                name="eye-off-outline"
                size={18}
                color={colors["muted-foreground"]}
              />
              <Text variant="caption" className="flex-1">
                Customers cannot build a plate while every item is sold out.
              </Text>
            </View>
          ) : null}

          {groups.length === 0 ? (
            <EmptyState
              icon="cube-outline"
              title="No plate items yet"
              message="The Build your plate button stays hidden until at least one item is available."
              actionLabel="Add plate item"
              onAction={() => router.push(editPlateItemHref())}
            />
          ) : (
            <>
              {groups.map((group) => (
                <View key={group.key}>
                  <View className="flex-row items-center justify-between py-1.5">
                    <Text variant="heading">{group.label}</Text>
                    <Text variant="meta">
                      {group.items.length}{" "}
                      {group.items.length === 1 ? "item" : "items"}
                    </Text>
                  </View>
                  {group.items.map((item) => (
                    <PlateItemRow
                      key={item.id}
                      item={item}
                      onToggle={toggleItem}
                      onPress={(i) => router.push(editPlateItemHref(i.id))}
                    />
                  ))}
                </View>
              ))}
              <Button
                variant="soft"
                size="sm"
                icon={
                  <Ionicons name="add" size={20} color={colors["brand-text"]} />
                }
                onPress={() => router.push(editPlateItemHref())}
              >
                Add plate item
              </Button>
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}
