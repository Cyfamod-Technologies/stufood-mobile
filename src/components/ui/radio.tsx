import { Pressable, View } from "react-native";
import { cn } from "~/lib/utils/helpers";

interface RadioProps {
  selected: boolean;
  onPress?: () => void;
  disabled?: boolean;
  label?: string;
  className?: string;
}

// 24px round radio: selected = a 7px orange ring around a white centre,
// unselected = 1.5px strong border. Pair with a label row; OptionCard draws its
// own radio.
export function Radio({
  selected,
  onPress,
  disabled,
  label,
  className,
}: RadioProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      hitSlop={10}
    >
      <View
        className={cn(
          "h-6 w-6 rounded-full bg-field",
          selected
            ? "border-[7px] border-primary"
            : "border-[1.5px] border-border-strong",
          disabled && "opacity-50",
          className,
        )}
      />
    </Pressable>
  );
}
