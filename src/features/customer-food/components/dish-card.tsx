import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge } from "~/components/ui/badge";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { formatNaira } from "~/lib/utils/format";
import type { DishSummary } from "../types";
import { FoodThumb } from "./food-thumb";

// "Popular dishes" card (Home): a 120px photo with a round white + button, the
// name (two lines) and the price in brand text. Sold out dishes are dimmed
// and carry a dark "Sold out" badge instead of the + button.
export function DishCard({
  dish,
  onPress,
  width = 160,
}: {
  dish: DishSummary;
  onPress: () => void;
  width?: number;
}) {
  const colors = useThemeColors();
  const soldOut = dish.status === "sold_out";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${dish.name}${soldOut ? ", sold out" : ""}, ${formatNaira(dish.price)}`}
      style={[SHADOWS.card, { width }]}
      className="gap-2.5 rounded-card border border-card-border bg-card p-2 active:opacity-90"
    >
      <View>
        <FoodThumb
          wide
          uri={dish.image}
          height={120}
          radius={14}
          dimmed={soldOut}
        />
        {soldOut ? (
          <View className="absolute bottom-2.5 left-2.5">
            <Badge label="Sold out" variant="dark" />
          </View>
        ) : (
          <View
            style={SHADOWS.pill}
            className="absolute bottom-2.5 right-2.5 h-9 w-9 items-center justify-center rounded-full border border-card-border bg-card"
          >
            <Ionicons name="add" size={20} color={colors.foreground} />
          </View>
        )}
      </View>
      <View className="gap-0.5 px-1 pb-1">
        <Text
          numberOfLines={2}
          className="min-h-9 font-sans-semibold text-[14px] leading-[18px]"
        >
          {dish.name}
        </Text>
        <Text className="font-sans-bold text-heading text-brand-text">
          {formatNaira(dish.price)}
        </Text>
      </View>
    </Pressable>
  );
}
