import { View } from "react-native";
import { Badge } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { HandlingTag } from "~/components/ui/handling-tag";
import { ItemTypeBadge } from "~/components/ui/item-type-badge";
import { Text } from "~/components/ui/text";
import { SIZE_LABEL } from "../constants";
import type { DeliveryDetail } from "../types";
import { packageLabel, sortHandlingTags } from "../utils";

// "What you're picking up": the first thing on the delivery detail, above the
// stops. Item type, package count and size, what is inside, every handling tag
// with its one-line instruction, and the sender's note.
export function PickingUpCard({ delivery }: { delivery: DeliveryDetail }) {
  const tags = sortHandlingTags(delivery.handling_tags);
  const food = delivery.item_type === "food";

  return (
    <Card className="gap-3">
      <View className="flex-row items-center gap-2">
        <Text variant="heading" className="flex-1">
          {"What you're picking up"}
        </Text>
        <ItemTypeBadge type={delivery.item_type} />
      </View>

      <View className="flex-row flex-wrap gap-2">
        <Badge
          label={packageLabel(delivery.item_type, delivery.package_count)}
          variant="neutral"
          icon={food ? "bag-handle-outline" : "cube-outline"}
        />
        <Badge label={`Size: ${SIZE_LABEL[delivery.size]}`} variant="neutral" />
      </View>

      {delivery.items.length > 0 ? (
        <Text className="text-[14px] leading-5">
          <Text className="font-sans-bold text-[14px] leading-5">Items: </Text>
          {delivery.items.map((l) => `${l.name} x${l.quantity}`).join(", ")}
        </Text>
      ) : null}

      {tags.length > 0 ? (
        <View className="gap-2">
          {tags.map((tag) => (
            <HandlingTag key={tag} tag={tag} full />
          ))}
        </View>
      ) : null}

      {delivery.handling_note ? (
        <View className="rounded-[12px] bg-muted px-3 py-2.5">
          <Text className="text-meta leading-[18px]">
            <Text className="font-sans-bold text-meta">Sender note: </Text>
            {delivery.handling_note}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}
