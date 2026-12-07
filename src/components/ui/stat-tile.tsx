import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface StatTileProps {
  label: string;
  value: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  className?: string;
}

// Dashboard number card (vendor Home, rider Earnings): card surface, a 36px
// tint icon tile, a 26/30 bold value and a 13px muted label. Place two per row.
export function StatTile({ label, value, icon, className }: StatTileProps) {
  const colors = useThemeColors();

  return (
    <View
      style={SHADOWS.card}
      className={cn(
        "gap-2.5 rounded-card border border-card-border bg-card p-3.5",
        className,
      )}
    >
      <View className="h-9 w-9 items-center justify-center rounded-xl bg-tint">
        <Ionicons name={icon} size={20} color={colors["brand-text"]} />
      </View>
      <View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          className="font-sans-bold text-[26px] leading-[30px]"
        >
          {value}
        </Text>
        <Text variant="meta">{label}</Text>
      </View>
    </View>
  );
}
