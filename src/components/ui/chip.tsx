import { usePressed } from "~/components/ui/use-pressed";
import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "~/lib/utils/helpers";
import { useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";
import { Text } from "~/components/ui/text";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** Leading 18px icon. */
  icon?: IconName;
  /** Trailing chevron: the chip opens a menu or sheet. */
  chevron?: boolean;
}

// Filter pill (Home categories, Search filters, Deliveries status): 40px tall,
// 14px semibold. Unselected = white with a 1.5px border; selected = brand tint
// with a tint border and brand text. This is not the SegmentedControl, which is
// one track with a sliding white segment.
export function Chip({ label, selected, onPress, icon, chevron }: ChipProps) {
  const colors = useThemeColors();
  const { pressed, handlers } = usePressed();
  const fg = selected ? colors["brand-text"] : colors.foreground;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(selected) }}
      {...handlers}
      style={
        pressed ? { transform: [{ scale: MOTION.pressScale }] } : undefined
      }
      className={cn(
        "h-10 flex-row items-center justify-center gap-1.5 rounded-full border-[1.5px] px-3.5",
        selected ? "border-tint-border bg-tint" : "border-border bg-field",
      )}
    >
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text
        numberOfLines={1}
        className={cn(
          "font-sans-semibold text-label",
          selected ? "text-brand-text" : "text-foreground",
        )}
      >
        {label}
      </Text>
      {chevron ? <Ionicons name="chevron-down" size={16} color={fg} /> : null}
    </Pressable>
  );
}
