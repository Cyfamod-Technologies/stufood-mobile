import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Input } from "~/components/ui/input";
import { Radio } from "~/components/ui/radio";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils/helpers";
import { DECLINE_REASONS, OTHER_REASON_MAX } from "../constants";
import type { DeclineDetails, DeclineReasonKey } from "../types";
import { declineProblem } from "../utils";

export interface ReasonItem {
  id: number;
  name: string;
}

interface ReasonSheetProps {
  visible: boolean;
  onClose: () => void;
  /** "Decline plate" or "Cancel this order". */
  title: string;
  /** Label of the destructive button ("Decline plate", "Cancel order"). */
  confirmLabel: string;
  loading?: boolean;
  /**
   * The plate's items. When given, choosing "Item not available" shows a
   * checklist; ticked items are also marked sold out. Leave out for a normal
   * order (no checklist).
   */
  items?: ReasonItem[];
  /**
   * Whether the customer is shown the reason and note. False for order
   * cancellation until the backend stores the reason (TODO(backend V-07)),
   * so the sheet does not promise it.
   */
  customerSeesReason?: boolean;
  onConfirm: (details: DeclineDetails) => void;
}

// The one reason list for declining a plate request and for cancelling any
// order. A reason is required; "Item not available" asks which items (plates
// only) and "Other" asks for up to 140 characters; the optional note goes
// with any of them (to the customer only when `customerSeesReason`).
export function ReasonSheet(props: ReasonSheetProps) {
  return (
    <BottomSheet
      visible={props.visible}
      onClose={props.onClose}
      title={props.title}
    >
      {/* Mounted only while open, so every opening starts empty. */}
      <ReasonSheetBody {...props} />
    </BottomSheet>
  );
}

function ReasonSheetBody({
  confirmLabel,
  loading,
  items,
  customerSeesReason = true,
  onConfirm,
  onClose,
}: ReasonSheetProps) {
  const [reason, setReason] = useState<DeclineReasonKey | null>(null);
  const [itemIds, setItemIds] = useState<number[]>([]);
  const [note, setNote] = useState("");

  const showItems = reason === "item_unavailable" && (items?.length ?? 0) > 0;
  const details: DeclineDetails | null = reason
    ? {
        reason,
        itemIds: reason === "item_unavailable" ? itemIds : [],
        note: note.trim(),
      }
    : null;
  // Without an item list there is nothing to tick, so the rule is skipped.
  const problem = details
    ? declineProblem(
        !items?.length && details.reason === "item_unavailable"
          ? { ...details, itemIds: [-1] }
          : details,
      )
    : "Choose a reason.";

  const toggleItem = (id: number, on: boolean) =>
    setItemIds((current) =>
      on ? [...current, id] : current.filter((x) => x !== id),
    );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={{ maxHeight: 460 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-1"
      >
        <View accessibilityRole="radiogroup">
          {DECLINE_REASONS.map((option) => (
            <View key={option.key}>
              <View className="min-h-[48px] flex-row items-center gap-3 py-1">
                <Radio
                  selected={reason === option.key}
                  label={option.label}
                  onPress={() => setReason(option.key)}
                />
                <Text
                  onPress={() => setReason(option.key)}
                  className="flex-1 font-sans-semibold text-base"
                >
                  {option.label}
                </Text>
              </View>
              {option.key === "item_unavailable" && showItems ? (
                <View className="mb-1 gap-2.5 rounded-field bg-muted px-3 py-3">
                  <Text className="font-sans-bold text-xs uppercase text-muted-foreground">
                    Tick what is out (also marked sold out)
                  </Text>
                  {items?.map((item) => (
                    <View
                      key={item.id}
                      className="min-h-8 flex-row items-center gap-2.5"
                    >
                      <Checkbox
                        checked={itemIds.includes(item.id)}
                        onCheckedChange={(on) => toggleItem(item.id, on)}
                      />
                      <Text className="flex-1 text-[15px]">{item.name}</Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ))}
        </View>

        <View className="gap-1.5 pb-1 pt-2">
          <Input
            value={note}
            onChangeText={(text) => setNote(text.slice(0, OTHER_REASON_MAX))}
            placeholder={
              reason === "other"
                ? "Say what happened (required)"
                : customerSeesReason
                  ? "Short note to the customer (optional)"
                  : "Short note (optional)"
            }
            maxLength={OTHER_REASON_MAX}
            accessibilityLabel={
              reason === "other"
                ? "Reason"
                : customerSeesReason
                  ? "Note to the customer"
                  : "Note"
            }
          />
          <Text
            variant="caption"
            className={cn(
              "text-right",
              note.length >= 130 && "text-warning-text",
            )}
          >
            {note.length}/{OTHER_REASON_MAX}
          </Text>
        </View>
      </ScrollView>

      <View className="gap-2.5 pt-2">
        {customerSeesReason ? null : (
          <Text variant="caption" tone="muted" className="text-center">
            A reason is required. Customers can&apos;t see it in Stufood yet.
          </Text>
        )}
        <Button
          variant="destructive"
          loading={loading}
          disabled={Boolean(problem) || loading}
          onPress={() => details && onConfirm(details)}
        >
          {confirmLabel}
        </Button>
        {problem && reason ? (
          <Text
            variant="caption"
            tone="error"
            className="text-center"
            accessibilityLiveRegion="polite"
          >
            {problem}
          </Text>
        ) : null}
        <Button variant="ghost" size="sm" disabled={loading} onPress={onClose}>
          Keep it
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}
