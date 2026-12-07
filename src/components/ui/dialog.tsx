import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useReducedMotion } from "react-native-reanimated";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";

type DialogTone = "brand" | "warning" | "error";

const TONES: Record<
  DialogTone,
  { tile: string; color: "brand-text" | "warning-text" | "destructive-text" }
> = {
  brand: { tile: "bg-tint", color: "brand-text" },
  warning: { tile: "bg-warning-tint", color: "warning-text" },
  error: { tile: "bg-destructive-tint", color: "destructive-text" },
};

interface DialogProps {
  visible: boolean;
  /** Called by the scrim tap and the Android back button; omit to make it blocking. */
  onClose?: () => void;
  title: string;
  message?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  tone?: DialogTone;
  primaryLabel: string;
  onPrimary: () => void;
  /** Destructive confirmations ("Delete", "Log out") use the red button. */
  destructive?: boolean;
  primaryLoading?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Extra content between the message and the buttons. */
  children?: ReactNode;
}

// Modal / alert: centred 24px-radius card on the scrim, a 56px round icon tile,
// 20px title, 14/20 muted message and stacked full-width buttons (primary, then
// a ghost secondary). Used for "Start a new cart?", "Update required", logout
// and delete confirmations. Fades in (no movement), so it needs no separate
// reduced-motion path.
export function Dialog({
  visible,
  onClose,
  title,
  message,
  icon = "alert-circle-outline",
  tone = "warning",
  primaryLabel,
  onPrimary,
  destructive,
  primaryLoading,
  secondaryLabel,
  onSecondary,
  children,
}: DialogProps) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const t = TONES[tone];

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? "none" : "fade"}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          accessibilityLabel="Close"
          disabled={!onClose}
          onPress={onClose}
          className="absolute inset-0"
          style={{ backgroundColor: colors.scrim }}
        />
        <View
          accessibilityViewIsModal
          style={SHADOWS.raised}
          className="w-full max-w-sm items-center gap-3 rounded-[24px] bg-card p-6"
        >
          <View
            className={cn(
              "h-14 w-14 items-center justify-center rounded-full",
              t.tile,
            )}
          >
            <Ionicons name={icon} size={28} color={colors[t.color]} />
          </View>
          <Text variant="heading" className="text-center text-xl leading-7">
            {title}
          </Text>
          {message ? (
            <Text tone="muted" className="text-center text-sm leading-5">
              {message}
            </Text>
          ) : null}
          {children}
          <View className="mt-1 w-full gap-2">
            <Button
              size="sm"
              variant={destructive ? "destructive" : "default"}
              loading={primaryLoading}
              onPress={onPrimary}
              className="w-full"
            >
              {primaryLabel}
            </Button>
            {secondaryLabel ? (
              <Button
                size="sm"
                variant="ghost"
                onPress={onSecondary ?? onClose}
                className="w-full"
              >
                {secondaryLabel}
              </Button>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}
