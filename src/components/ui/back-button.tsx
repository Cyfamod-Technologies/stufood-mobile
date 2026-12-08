import { Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useThemeColors } from "~/lib/colors";

interface BackButtonProps {
  /** Defaults to `router.back()`, or the tabs when nothing is behind. */
  onPress?: () => void;
}

// 44px round white button with a chevron — top-left of every pushed screen.
export function BackButton({ onPress }: BackButtonProps) {
  const router = useRouter();
  const colors = useThemeColors();
  // A screen opened straight into an empty stack (a deep link, or a tab that
  // was never visited) has nothing to go back to: land on the tabs instead of
  // doing nothing.
  const goBack = () =>
    router.canGoBack() ? router.back() : router.replace("/(tabs)" as Href);

  return (
    <Pressable
      onPress={onPress ?? goBack}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      className="h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-card-border bg-field active:bg-muted"
    >
      <Ionicons name="chevron-back" size={22} color={colors.foreground} />
    </Pressable>
  );
}
