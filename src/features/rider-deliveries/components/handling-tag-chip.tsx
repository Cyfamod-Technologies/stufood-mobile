import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { HANDLING_TAGS } from "../constants";
import type { HandlingTag } from "../types";

// One handling tag: icon and label in a 24px outline pill (the size of a
// status Badge, which has no icon slot).
export function HandlingTagChip({ tag }: { tag: HandlingTag }) {
  const colors = useThemeColors();
  const info = HANDLING_TAGS[tag];
  return (
    <View
      accessibilityLabel={`${info.label}. ${info.instruction}`}
      className="h-6 flex-row items-center gap-1 rounded-full border border-border bg-field px-2.5"
    >
      <Ionicons name={info.icon} size={13} color={colors["brand-text"]} />
      <Text className="font-sans-bold text-xs leading-4">{info.label}</Text>
    </View>
  );
}
