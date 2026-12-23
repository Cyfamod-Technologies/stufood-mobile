import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";

interface RoundIconButtonProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  onPress?: () => void;
  /** Icon colour; defaults to the foreground colour. */
  iconColor?: string;
  /** Small orange dot (unread notifications). */
  dot?: boolean;
  /** Count bubble in the corner (unread notifications, 99 max). Wins over `dot`. */
  count?: number;
}

// 44px white round button — header actions (notifications, export, filters).
export function RoundIconButton({
  icon,
  label,
  onPress,
  iconColor,
  dot,
  count,
}: RoundIconButtonProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-card-border bg-field active:bg-muted"
    >
      <Ionicons name={icon} size={22} color={iconColor ?? colors.foreground} />
      {count && count > 0 ? (
        <View className="absolute -right-0.5 -top-0.5 h-5 min-w-5 items-center justify-center rounded-full border-2 border-field bg-destructive-solid px-1">
          <Text
            allowFontScaling={false}
            className="font-sans-bold text-[11px] leading-[14px] text-destructive-foreground"
          >
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      ) : dot ? (
        <View className="absolute right-2.5 top-2 h-2.5 w-2.5 rounded-full border-2 border-field bg-primary" />
      ) : null}
    </Pressable>
  );
}
