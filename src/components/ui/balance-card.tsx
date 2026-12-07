import type { ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface BalanceCardProps {
  /** "Available balance". */
  label: string;
  /** Pre-formatted amount, e.g. "₦48,250". */
  amount: string;
  /** Usually a small Button ("Withdraw"). */
  action?: ReactNode;
  className?: string;
}

// The one dark card in the app: inverse surface (ink on light, cream on dark),
// wallet glyph, 34/40 bold amount in tabular figures and an action underneath.
export function BalanceCard({
  label,
  amount,
  action,
  className,
}: BalanceCardProps) {
  const colors = useThemeColors();

  return (
    <View
      style={SHADOWS.raised}
      className={cn("gap-3.5 rounded-card bg-inverse p-5", className)}
    >
      <View className="flex-row items-center justify-between">
        <Text className="font-sans-medium text-label text-inverse-foreground opacity-80">
          {label}
        </Text>
        <Ionicons name="wallet-outline" size={22} color={colors.primary} />
      </View>
      <Text className="font-sans-bold text-[34px] leading-10 text-inverse-foreground">
        {amount}
      </Text>
      {action}
    </View>
  );
}
