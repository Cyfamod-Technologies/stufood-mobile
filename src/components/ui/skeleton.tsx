import { useEffect } from "react";
import { View, type DimensionValue, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";

interface SkeletonProps {
  className?: string;
  /** Pixel / percent size shortcuts (otherwise size it with `className`). */
  width?: DimensionValue;
  height?: number;
  /** Fully round (avatars, dots). */
  circle?: boolean;
  style?: ViewStyle;
}

const SWEEP_MS = 1400;

// Loading placeholder: the neutral `skeleton` fill with a soft highlight
// sweeping across every 1.4s (linear loop). Use skeletons, never spinners, for
// content that is loading. With "Reduce motion" on the sweep stops and the
// block stays a static fill.
export function Skeleton({
  className,
  width,
  height,
  circle,
  style,
}: SkeletonProps) {
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const x = useSharedValue(-1);

  useEffect(() => {
    if (reduced) {
      cancelAnimation(x);
      return;
    }
    x.value = -1;
    x.value = withRepeat(
      withTiming(1, { duration: SWEEP_MS, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(x);
  }, [reduced, x]);

  // The highlight band is 60% of the block wide and travels from fully off the
  // left edge to fully off the right edge.
  const sweep = useAnimatedStyle(() => ({
    transform: [{ translateX: `${x.value * 100}%` }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        width !== undefined ? { width } : null,
        height ? { height } : null,
        style,
      ]}
      className={cn(
        "overflow-hidden bg-skeleton",
        circle ? "rounded-full" : "rounded-lg",
        className,
      )}
    >
      {reduced ? null : (
        <Animated.View
          pointerEvents="none"
          style={[{ width: "100%", height: "100%" }, sweep]}
        >
          <LinearGradient
            colors={[
              "transparent",
              colors["skeleton-highlight"],
              "transparent",
            ]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ flex: 1 }}
          />
        </Animated.View>
      )}
    </View>
  );
}
