import { useState } from "react";
import { Alert, View } from "react-native";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { DELIVERY_LABELS, NEXT_STATUS, STATUS_OPTIONS } from "../constants";
import type { DeliveryStatus } from "../types";
import { OptionRow } from "./option-row";

interface StatusSheetProps {
  visible: boolean;
  onClose: () => void;
  current: DeliveryStatus;
  onSave: (status: DeliveryStatus) => void;
  /** Cancelling asks for a reason first, so the screen opens that sheet. */
  onCancelOrder: () => void;
}

// "Update delivery status" sheet, offered for every open order (not
// delivered, not cancelled). The backend enforces the food status sequence
// (pending, confirmed, ready, picked up, on the way, delivered) and allows
// cancelling only while the order is open, so only the next step and Cancel
// are selectable; earlier and skipped steps are shown disabled. The app asks
// for confirmation before "delivered"; cancelling needs a reason. There is no
// tracking code field: the seller API has nowhere to store one.
export function StatusSheet({
  visible,
  onClose,
  current,
  onSave,
  onCancelOrder,
}: StatusSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Update status">
      {/* Mounted only while the modal is open, so the selection restarts at
          the order's current status each time. */}
      <StatusSheetBody
        current={current}
        onClose={onClose}
        onSave={onSave}
        onCancelOrder={onCancelOrder}
      />
    </BottomSheet>
  );
}

function StatusSheetBody({
  current,
  onClose,
  onSave,
  onCancelOrder,
}: Omit<StatusSheetProps, "visible">) {
  const next = NEXT_STATUS[current];
  const [selected, setSelected] = useState<DeliveryStatus>(next ?? current);

  const save = () => {
    if (selected === current) {
      onClose();
      return;
    }
    if (selected === "cancelled") {
      // Vendors may cancel any open order, but must give a reason: the
      // reason sheet asks for it and confirms.
      onCancelOrder();
      return;
    }
    if (selected === "delivered") {
      Alert.alert(
        "Mark this order as delivered?",
        `${DELIVERY_LABELS[selected]} orders are locked and cannot be changed again.`,
        [
          { text: "Go back", style: "cancel" },
          { text: "Mark delivered", onPress: () => onSave(selected) },
        ],
      );
      return;
    }
    onSave(selected);
  };

  return (
    <>
      <View accessibilityRole="radiogroup">
        {STATUS_OPTIONS.map((option, index) => (
          <OptionRow
            key={option.value}
            label={option.label}
            selected={selected === option.value}
            onPress={() => setSelected(option.value)}
            disabled={option.value !== next && option.value !== "cancelled"}
            last={index === STATUS_OPTIONS.length - 1}
          />
        ))}
      </View>
      <Text variant="caption" className="text-[13px] leading-[18px]">
        Delivered and cancelled orders are locked and cannot be changed again.
      </Text>
      <Button onPress={save} disabled={selected === current}>
        {selected === "cancelled" ? "Choose a reason" : "Confirm"}
      </Button>
    </>
  );
}
