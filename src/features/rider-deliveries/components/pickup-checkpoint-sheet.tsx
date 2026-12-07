import { useState } from "react";
import { Pressable, View } from "react-native";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Text } from "~/components/ui/text";
import type { DeliveryDetail } from "../types";
import { packageLabel, sortHandlingTags } from "../utils";
import { HandlingTag } from "~/components/ui/handling-tag";
import { ItemTypeBadge } from "~/components/ui/item-type-badge";

interface CheckRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

function CheckRow({ checked, onChange, label }: CheckRowProps) {
  return (
    <Pressable
      onPress={() => onChange(!checked)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      className="min-h-14 flex-row items-center gap-3 rounded-field border border-border bg-field px-4"
    >
      <Checkbox checked={checked} onCheckedChange={onChange} />
      <Text className="flex-1 font-sans-bold text-[15px]">{label}</Text>
    </Pressable>
  );
}

interface PickupCheckpointSheetProps {
  visible: boolean;
  onClose: () => void;
  delivery: DeliveryDetail;
  loading: boolean;
  onConfirm: () => void;
}

// Shown before "Mark as picked up": repeats the package count and the handling
// tags, and cannot be skipped. Both boxes must be ticked to confirm.
export function PickupCheckpointSheet({
  visible,
  onClose,
  delivery,
  loading,
  onConfirm,
}: PickupCheckpointSheetProps) {
  const [haveAll, setHaveAll] = useState(false);
  const [readNotes, setReadNotes] = useState(false);
  const count = packageLabel(delivery.item_type, delivery.package_count);
  const noun = delivery.item_type === "food" ? "bag" : "box";
  const tags = sortHandlingTags(delivery.handling_tags);

  // A fresh sheet every time it opens, so the boxes are never ticked in
  // advance (state reset while rendering, as React recommends).
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setHaveAll(false);
      setReadNotes(false);
    }
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Confirm pickup"
      subtitle={`You are picking up ${count} from ${delivery.pickup.name}.`}
    >
      <View className="gap-3">
        <View className="flex-row flex-wrap items-center gap-2">
          <ItemTypeBadge type={delivery.item_type} />
          {tags.map((tag) => (
            <HandlingTag key={tag} tag={tag} />
          ))}
        </View>
        <CheckRow
          checked={haveAll}
          onChange={setHaveAll}
          label={
            delivery.package_count === 1
              ? `I have the ${noun}`
              : `I have all ${count}`
          }
        />
        <CheckRow
          checked={readNotes}
          onChange={setReadNotes}
          label="I have read the handling notes"
        />
        <Button
          disabled={!haveAll || !readNotes}
          loading={loading}
          onPress={onConfirm}
        >
          Confirm pickup
        </Button>
      </View>
    </BottomSheet>
  );
}
