import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";

// "Ready in 6 min, deliver within 20": the amber 32px pill on a food delivery
// that is still being made. Colour is never the only signal: the timer icon and
// the words carry it.
export function TimingPill({ label }: { label: string }) {
  const colors = useThemeColors();
  return (
    <View className="h-8 flex-row items-center gap-2 self-start rounded-pill border border-warning-border bg-warning-tint px-3">
      <Ionicons name="timer-outline" size={16} color={colors["warning-text"]} />
      <Text className="font-sans-bold text-meta text-warning-text">
        {label}
      </Text>
    </View>
  );
}
