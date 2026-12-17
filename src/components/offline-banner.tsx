import { useColumnStyle } from "~/components/content-column";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideOutUp,
  useReducedMotion,
} from "react-native-reanimated";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";
import { Text } from "~/components/ui/text";

// "You are offline" banner pinned under the status bar: the design's warning
// notice, floating, dropping in and fading out. With "Reduce motion" on it only
// fades.
export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const insets = useSafeAreaInsets();
  const column = useColumnStyle("form");
  const colors = useThemeColors();
  const reduced = useReducedMotion();

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsOnline(state.isConnected ?? true);
    });
    return unsubscribe;
  }, []);

  if (isOnline) return null;

  return (
    <Animated.View
      entering={
        reduced
          ? FadeIn.duration(MOTION.reduced)
          : SlideInUp.duration(MOTION.standard)
      }
      exiting={
        reduced
          ? FadeOut.duration(MOTION.reduced)
          : SlideOutUp.duration(MOTION.fast)
      }
      pointerEvents="none"
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      className="absolute left-0 right-0 top-0 z-50 px-4"
      style={{
        paddingTop: insets.top + 8,
        ...(column ? { alignItems: "center" as const } : {}),
      }}
    >
      <View
        style={[SHADOWS.toast, column]}
        className="flex-row items-center gap-3 rounded-2xl border border-warning-border bg-warning-tint px-3.5 py-3"
      >
        <Ionicons
          name="cloud-offline"
          size={22}
          color={colors["warning-text"]}
        />
        <View className="flex-1">
          <Text variant="label" className="font-sans-bold text-warning-text">
            You are offline
          </Text>
          <Text className="font-sans-medium text-meta text-warning-text">
            Some features may be unavailable until you reconnect.
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}
