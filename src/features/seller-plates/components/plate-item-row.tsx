import { memo } from "react";
import { Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { Toggle } from "~/components/ui/toggle";
import { useThemeColors } from "~/lib/colors";
import type { PlateItem } from "../types";
import { formatNaira } from "../utils";

interface PlateItemRowProps {
  item: PlateItem;
  onToggle: (item: PlateItem, available: boolean) => void;
  onPress: (item: PlateItem) => void;
}

// One plate item: photo, name, "1 scoop · ₦800 · max 5" and the available /
// sold-out switch. Tapping the row edits the item.
function PlateItemRowBase({ item, onToggle, onPress }: PlateItemRowProps) {
  const colors = useThemeColors();

  return (
    <View className="flex-row items-center gap-3 border-b border-divider py-2.5">
      <Pressable
        onPress={() => onPress(item)}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        className="min-w-0 flex-1 flex-row items-center gap-3"
      >
        <View className="h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-xl border border-tint-border bg-tint">
          {item.photoUri ? (
            <Image
              source={{ uri: item.photoUri }}
              className="h-full w-full"
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Ionicons
              name="restaurant-outline"
              size={22}
              color={colors["brand-text"]}
            />
          )}
        </View>
        <View className="min-w-0 flex-1">
          <Text variant="heading" className="text-[15px]" numberOfLines={1}>
            {item.name}
          </Text>
          <Text variant="meta" numberOfLines={1}>
            {item.portionLabel} · {formatNaira(item.price)} · max{" "}
            {item.maxQuantity}
          </Text>
          <Text
            className={
              item.available
                ? "font-sans-semibold text-xs text-success-text"
                : "font-sans-semibold text-xs text-destructive-text"
            }
          >
            {item.available ? "Available" : "Sold out"}
          </Text>
        </View>
      </Pressable>
      <Toggle
        value={item.available}
        onValueChange={(next) => onToggle(item, next)}
        label={`Available, ${item.name}`}
      />
    </View>
  );
}

export const PlateItemRow = memo(PlateItemRowBase);
