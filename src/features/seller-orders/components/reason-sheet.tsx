import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { BottomSheet } from "~/components/ui/bottom-sheet";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Radio } from "~/components/ui/radio";
import { Text } from "~/components/ui/text";
import { cn } from "~/lib/utils/helpers";
import { CANCEL_NOTE_MAX, CANCEL_REASONS } from "../constants";
import type { CancelDetails, CancelReasonKey } from "../types";

interface ReasonSheetProps {
  visible: boolean;
  onClose: () => void;
  /** "Cancel this order". */
  title: string;
  /** Label of the destructive button ("Cancel order"). */
  confirmLabel: string;
  loading?: boolean;
  /**
   * Whether the customer is shown the reason and note. False for order
   * cancellation until the backend stores the reason (TODO(backend V-07)),
   * so the sheet does not promise it.
   */
  customerSeesReason?: boolean;
  onConfirm: (details: CancelDetails) => void;
}

/** Why a cancellation cannot be sent yet, or null when it can. */
function cancelProblem(details: CancelDetails): string | null {
  if (details.reason === "other" && !details.note.trim()) {
    return "Write a short reason.";
  }
  if (details.note.length > CANCEL_NOTE_MAX) {
    return `Keep it under ${CANCEL_NOTE_MAX} characters.`;
  }
  return null;
}

// The reason list for cancelling an order. A reason is required; "Other" asks
// for up to 140 characters; the optional note goes with any of them (to the
// customer only when `customerSeesReason`).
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
  customerSeesReason = true,
  onConfirm,
  onClose,
}: ReasonSheetProps) {
  const [reason, setReason] = useState<CancelReasonKey | null>(null);
  const [note, setNote] = useState("");

  const details: CancelDetails | null = reason
    ? { reason, note: note.trim() }
    : null;
  const problem = details ? cancelProblem(details) : "Choose a reason.";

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
          {CANCEL_REASONS.map((option) => (
            <View
              key={option.key}
              className="min-h-[48px] flex-row items-center gap-3 py-1"
            >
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
          ))}
        </View>

        <View className="gap-1.5 pb-1 pt-2">
          <Input
            value={note}
            onChangeText={(text) => setNote(text.slice(0, CANCEL_NOTE_MAX))}
            placeholder={
              reason === "other"
                ? "Say what happened (required)"
                : customerSeesReason
                  ? "Short note to the customer (optional)"
                  : "Short note (optional)"
            }
            maxLength={CANCEL_NOTE_MAX}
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
            {note.length}/{CANCEL_NOTE_MAX}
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
