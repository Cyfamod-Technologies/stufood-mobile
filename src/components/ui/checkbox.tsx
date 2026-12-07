import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cn } from "~/lib/utils/helpers";
import { useThemeColors } from "~/lib/colors";

interface CheckboxProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

// 24px box with an 8px radius. Checked: solid orange fill and a rounded white
// tick. Unchecked: white field with a 1.5px strong border. Disabled: muted fill
// (unchecked) or the strong border colour (checked).
export function Checkbox({
  checked,
  onCheckedChange,
  disabled,
  className,
}: CheckboxProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={() => onCheckedChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      hitSlop={10}
      className={cn(
        "h-6 w-6 items-center justify-center rounded-checkbox border-[1.5px]",
        checked
          ? disabled
            ? "border-border-strong bg-border-strong"
            : "border-primary bg-primary"
          : disabled
            ? "border-border-strong bg-muted"
            : "border-border-strong bg-field",
        className,
      )}
    >
      {checked && (
        <Ionicons
          name="checkmark"
          size={16}
          color={colors["primary-foreground"]}
        />
      )}
    </Pressable>
  );
}
