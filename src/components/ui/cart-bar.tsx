import { usePressed } from "~/components/ui/use-pressed";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface CartBarProps {
  /** Left text, e.g. "2 items · ₦6,500". */
  summary: string;
  /** Right white pill; defaults to "View cart". */
  actionLabel?: string;
  onPress: () => void;
  className?: string;
}

// Floating 60px orange pill that follows the menu while the cart (or a plate)
// has items: summary on the left, a white 44px "View cart ›" pill on the right,
// orange glow underneath. Position it with `className` (e.g. `absolute
// bottom-4 left-5 right-5`).
export function CartBar({
  summary,
  actionLabel = "View cart",
  onPress,
  className,
}: CartBarProps) {
  const colors = useThemeColors();
  const { pressed, handlers } = usePressed();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${summary}. ${actionLabel}`}
      {...handlers}
      style={[
        SHADOWS.cart,
        pressed ? { transform: [{ scale: MOTION.pressScale }] } : undefined,
      ]}
      className={cn(
        "h-[60px] flex-row items-center justify-between rounded-pill bg-primary pl-5 pr-2",
        className,
      )}
    >
      <Text className="font-sans-bold text-heading text-primary-foreground">
        {summary}
      </Text>
      <View className="h-11 flex-row items-center gap-1.5 rounded-pill bg-field px-4">
        <Text className="font-sans-bold text-base text-brand-text">
          {actionLabel}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors["brand-text"]}
        />
      </View>
    </Pressable>
  );
}
