import { View } from "react-native";
import { Text } from "~/components/ui/text";
import type { DeliveryItem } from "../types";
import { packageLabel, topHandlingTags } from "../utils";
import { HandlingTagChip } from "./handling-tag-chip";
import { ItemTypeBadge } from "./item-type-badge";

// What a delivery carries, in one wrapping line for the cards: the item type
// badge, the package count and the two most important handling tags.
export function DeliveryItemSummary({ item }: { item: DeliveryItem }) {
  return (
    <View className="flex-row flex-wrap items-center gap-2">
      <ItemTypeBadge type={item.item_type} />
      <Text variant="meta" className="font-sans-semibold">
        {packageLabel(item.item_type, item.package_count)}
      </Text>
      {topHandlingTags(item.handling_tags).map((tag) => (
        <HandlingTagChip key={tag} tag={tag} />
      ))}
    </View>
  );
}
