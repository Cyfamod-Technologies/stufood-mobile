import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface DeliveryPillProps {
  /** "Delivery time: 20-35 min". */
  title: string;
  /** "Fee ₦500 · Min order ₦2,000". */
  subtitle?: string;
  className?: string;
}

// Delivery info pill on a vendor page: a fully round white bar with a 40px
// orange bike circle, a 14px bold line and a 13px muted line.
export function DeliveryPill({
  title,
  subtitle,
  className,
}: DeliveryPillProps) {
  const colors = useThemeColors();

  return (
    <View
      className={cn(
        "flex-row items-center gap-3 rounded-pill border border-card-border bg-card py-2 pl-2 pr-[18px]",
        className,
      )}
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-primary">
        <Ionicons
          name="bicycle-outline"
          size={22}
          color={colors["primary-foreground"]}
        />
      </View>
      <View className="flex-1">
        <Text className="font-sans-bold text-label">{title}</Text>
        {subtitle ? <Text variant="meta">{subtitle}</Text> : null}
      </View>
    </View>
  );
}
