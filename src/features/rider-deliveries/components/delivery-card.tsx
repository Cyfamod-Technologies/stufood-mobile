import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge } from "~/components/ui/badge";
import { HandlingTag } from "~/components/ui/handling-tag";
import { ItemTypeBadge } from "~/components/ui/item-type-badge";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { formatNaira } from "~/lib/utils/format";
import type { DeliveryItem } from "../types";
import { packageLabel, timingLabel, topHandlingTags } from "../utils";
import { TimingPill } from "./timing-pill";

/** "Collect ₦4,500 cash" for cash orders still to be delivered, else "Paid online". */
export function PaymentPill({ item }: { item: DeliveryItem }) {
  const cash = item.payment_type.toLowerCase().includes("cash");
  if (!cash) return <Badge label="Paid online" variant="success" />;
  return item.delivery_status === "delivered" ? (
    <Badge
      label={`Cash collected ${formatNaira(item.amount)}`}
      variant="success"
    />
  ) : (
    <Badge label={`Cash ${formatNaira(item.amount)}`} variant="warning" />
  );
}

interface DeliveryCardProps {
  item: DeliveryItem;
  onPress: () => void;
}

// A delivery (Home "Active deliveries", the Deliveries list): the item type
// badge and package count, the payment, then pickup -> drop-off on a little
// route with the delivery fee, the top handling tags and, for food that is
// still being made, how long the rider has.
export function DeliveryCard({ item, onPress }: DeliveryCardProps) {
  const colors = useThemeColors();
  const waiting =
    item.delivery_status === "pending" || item.delivery_status === "confirmed";
  const timing = waiting ? timingLabel(item) : null;
  const tags = topHandlingTags(item.handling_tags, 3);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Order ${item.code}, ${item.delivery_status_string}, ${item.item_type === "food" ? "food" : "product"}, ${packageLabel(item.item_type, item.package_count)}`}
      style={SHADOWS.card}
      className="gap-2.5 rounded-card border border-card-border bg-card p-3.5 active:opacity-90"
    >
      <View className="flex-row items-center gap-2">
        <ItemTypeBadge type={item.item_type} />
        <Text variant="meta" className="flex-1 font-sans-bold">
          {packageLabel(item.item_type, item.package_count)}
        </Text>
        <PaymentPill item={item} />
      </View>

      <View className="flex-row gap-2.5">
        <View className="items-center pt-1">
          <View className="h-2.5 w-2.5 rounded-full bg-primary" />
          <View className="my-0.5 w-0.5 flex-1 bg-border" />
          <Ionicons name="location" size={14} color={colors.foreground} />
        </View>
        <View className="min-w-0 flex-1 gap-2">
          <Text className="font-sans-bold text-label" numberOfLines={1}>
            {item.pickup_name}
          </Text>
          <Text className="font-sans-bold text-label" numberOfLines={1}>
            {item.dropoff_area}
            <Text variant="meta">{` · ${item.date_label}`}</Text>
          </Text>
        </View>
        <Text className="font-sans-bold text-[15px]">
          {formatNaira(item.amount)}
        </Text>
      </View>

      {tags.length > 0 ? (
        <View className="flex-row flex-wrap gap-1.5">
          {tags.map((tag) => (
            <HandlingTag key={tag} tag={tag} />
          ))}
        </View>
      ) : null}
      {timing ? <TimingPill label={timing} /> : null}
    </Pressable>
  );
}
