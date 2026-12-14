import { useState } from "react";
import { Alert, View } from "react-native";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { DELIVERY_LABELS, STATUS_OPTIONS } from "../constants";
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
// delivered, not cancelled). The backend refuses changes to delivered and
// cancelled orders (422) but allows any other jump, so the app asks for
// confirmation before the two final statuses; cancelling needs a reason. There is no tracking code
// field: the seller API has nowhere to store one.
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
  const [selected, setSelected] = useState<DeliveryStatus>(current);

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
            last={index === STATUS_OPTIONS.length - 1}
          />
        ))}
      </View>
      <Text variant="caption" className="text-[13px] leading-[18px]">
        Delivered and cancelled orders are locked and cannot be changed again.
      </Text>
      <Button onPress={save}>
        {selected === "cancelled" ? "Choose a reason" : "Confirm"}
      </Button>
    </>
  );
}
