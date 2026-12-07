import { Pressable, View } from "react-native";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface OptionRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  last?: boolean;
  disabled?: boolean;
}

// Radio row used inside bottom sheets (delivery status, payment filter).
export function OptionRow({
  label,
  selected,
  onPress,
  last,
  disabled,
}: OptionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={label}
      className={cn(
        "min-h-[48px] flex-row items-center gap-3 py-1.5",
        disabled && "opacity-50",
      )}
    >
      <View
        pointerEvents="none"
        className={cn(
          "h-6 w-6 rounded-full bg-field",
          selected
            ? "border-[7px] border-primary"
            : "border-[1.5px] border-border-strong",
        )}
      />
      <Text className={cn("flex-1 text-base", "font-sans-semibold")}>
        {label}
      </Text>
    </Pressable>
  );
}
