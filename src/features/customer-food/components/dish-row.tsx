import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { ShopLogo } from "~/components/shop-logo";
import { Badge } from "~/components/ui/badge";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "~/lib/utils/format";
import type { DishSummary } from "../types";
import { FoodThumb } from "./food-thumb";

interface DishRowProps {
  dish: DishSummary;
  onPress: () => void;
  /** Search shows "Mama T Kitchen · 20 min" under the name; a menu does not. */
  showVendor?: boolean;
  /** The vendor is closed: dimmed, no + button (the dish still opens). */
  closed?: boolean;
}

// A dish in a list (menu, search results): flat row with a hairline under it,
// an 80px picture, name, short description, price and a tint + button. Sold
// out dishes show a grey "Sold out" badge, scheduled ones their hours; both
// are dimmed and have no + button.
export function DishRow({ dish, onPress, showVendor, closed }: DishRowProps) {
  const colors = useThemeColors();
  const soldOut = dish.status === "sold_out";
  const scheduled = dish.status === "scheduled";
  const unavailable = soldOut || scheduled || Boolean(closed);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${dish.name}${soldOut ? ", sold out" : ""}, ${formatNaira(dish.price)}`}
      className="flex-row items-center gap-3.5 border-b border-divider py-3.5 active:opacity-80"
    >
      <FoodThumb uri={dish.image} size={80} dimmed={unavailable} />
      <View
        className={cn("min-w-0 flex-1 gap-0.5", unavailable && "opacity-60")}
      >
        <Text
          variant="heading"
          numberOfLines={2}
          className="text-base leading-[22px]"
        >
          {dish.name}
        </Text>
        {showVendor ? (
          <View className="flex-row items-center gap-1.5">
            <ShopLogo uri={dish.vendorLogo} name={dish.vendorName} size={24} />
            <Text variant="meta" numberOfLines={1} className="flex-1">
              {[
                dish.vendorName,
                dish.prepMinutes > 0 ? `${dish.prepMinutes} min` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
        ) : dish.description ? (
          <Text variant="meta" numberOfLines={2}>
            {dish.description}
          </Text>
        ) : null}
        <Text className="font-sans-bold text-[15px]">
          {formatNaira(dish.price)}
        </Text>
      </View>
      {soldOut ? (
        <Badge label="Sold out" variant="neutral" />
      ) : scheduled && dish.availableWindow ? (
        <Badge
          label={dish.availableWindow}
          variant="warning"
          icon="time-outline"
        />
      ) : closed ? null : (
        <View className="h-9 w-9 items-center justify-center rounded-full bg-tint">
          <Ionicons name="add" size={20} color={colors["brand-text"]} />
        </View>
      )}
    </Pressable>
  );
}
