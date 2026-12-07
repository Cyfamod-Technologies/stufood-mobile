import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface PromoTicketProps {
  title: string;
  description?: string;
  icon?: React.ComponentProps<typeof Ionicons>["name"];
  onPress?: () => void;
  className?: string;
}

// Offer / coupon card with a half-circle notch punched out of each side, like a
// ticket: the card surface, a destructive-coloured tag icon, a 17px bold title
// and a 13px muted description. The notches are `background`-coloured circles
// centred on the card edge.
export function PromoTicket({
  title,
  description,
  icon = "pricetag-outline",
  onPress,
  className,
}: PromoTicketProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={SHADOWS.card}
      className={cn(
        "gap-1.5 rounded-card border border-card-border bg-card px-4 py-3.5",
        className,
      )}
    >
      <View className="flex-row items-center gap-2">
        <Ionicons name={icon} size={20} color={colors["destructive-text"]} />
        <Text variant="heading" className="flex-1" numberOfLines={1}>
          {title}
        </Text>
      </View>
      {description ? <Text variant="meta">{description}</Text> : null}
      <View
        pointerEvents="none"
        className="absolute -left-[9px] top-1/2 -mt-[9px] h-[18px] w-[18px] rounded-full bg-background"
      />
      <View
        pointerEvents="none"
        className="absolute -right-[9px] top-1/2 -mt-[9px] h-[18px] w-[18px] rounded-full bg-background"
      />
    </Pressable>
  );
}
