import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";

export interface QuickAction {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
}

// Row of round-cornered 56px tint tiles with a label under each (four per row).
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  const colors = useThemeColors();

  return (
    <View className="flex-row gap-2">
      {actions.map((action) => (
        <Pressable
          key={action.label}
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          className="min-h-11 flex-1 items-center gap-1.5 active:opacity-80"
        >
          <View className="h-14 w-14 items-center justify-center rounded-[18px] bg-tint">
            <Ionicons
              name={action.icon}
              size={26}
              color={colors["brand-text"]}
            />
          </View>
          <Text className="text-center font-sans-semibold text-xs leading-[15px]">
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
