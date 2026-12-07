import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card } from "~/components/ui/card";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { HANDLING_TAGS, SIZE_LABEL } from "../constants";
import type { DeliveryDetail } from "../types";
import { packageLabel, sortHandlingTags } from "../utils";
import { ItemTypeBadge } from "./item-type-badge";

// "What you're picking up": the first thing on the delivery detail, above the
// stops. Item type, package count and size, what is inside, every handling tag
// with its one-line instruction, and the sender's note.
export function PickingUpCard({ delivery }: { delivery: DeliveryDetail }) {
  const colors = useThemeColors();
  const tags = sortHandlingTags(delivery.handling_tags);

  return (
    <Card className="gap-3.5">
      <View className="flex-row items-center justify-between gap-3">
        <Text variant="heading" className="flex-1 text-base leading-[22px]">
          {"What you're picking up"}
        </Text>
        <ItemTypeBadge type={delivery.item_type} />
      </View>

      <View className="flex-row items-center gap-2">
        <Ionicons
          name="bag-handle-outline"
          size={18}
          color={colors["brand-text"]}
        />
        <Text className="font-sans-bold text-[15px]">
          {`${packageLabel(delivery.item_type, delivery.package_count)} · ${SIZE_LABEL[delivery.size]}`}
        </Text>
      </View>

      <View className="gap-1">
        {delivery.items.map((line) => (
          <Text key={line.name} variant="meta" className="text-sm">
            {`${line.quantity} x ${line.name}`}
          </Text>
        ))}
      </View>

      {tags.length > 0 ? (
        <View className="gap-2.5 border-t border-divider pt-3.5">
          <Text className="font-sans-bold text-[11px] tracking-[1.2px] text-muted-foreground">
            HOW TO HANDLE IT
          </Text>
          {tags.map((tag) => {
            const info = HANDLING_TAGS[tag];
            return (
              <View key={tag} className="flex-row items-center gap-3">
                <View className="h-9 w-9 items-center justify-center rounded-tile bg-tint">
                  <Ionicons
                    name={info.icon}
                    size={18}
                    color={colors["brand-text"]}
                  />
                </View>
                <View className="min-w-0 flex-1">
                  <Text className="font-sans-bold text-[15px] leading-5">
                    {info.label}
                  </Text>
                  <Text variant="meta">{info.instruction}</Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : null}

      {delivery.handling_note ? (
        <View className="gap-1 rounded-field bg-muted p-3">
          <Text className="font-sans-bold text-[11px] tracking-[1.2px] text-muted-foreground">
            NOTE FROM THE SENDER
          </Text>
          <Text className="text-sm leading-5">{delivery.handling_note}</Text>
        </View>
      ) : null}
    </Card>
  );
}
