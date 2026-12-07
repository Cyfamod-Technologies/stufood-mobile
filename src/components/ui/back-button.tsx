import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useThemeColors } from "~/lib/colors";

interface BackButtonProps {
  /** Defaults to `router.back()`. */
  onPress?: () => void;
}

// 44px round white button with a chevron — top-left of every pushed screen.
export function BackButton({ onPress }: BackButtonProps) {
  const router = useRouter();
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-card-border bg-field active:bg-muted"
    >
      <Ionicons name="chevron-back" size={22} color={colors.foreground} />
    </Pressable>
  );
}
