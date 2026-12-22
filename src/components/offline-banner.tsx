import { useColumnStyle } from "~/components/content-column";
import { useEffect, useMemo, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import NetInfo from "@react-native-community/netinfo";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  FadeOut,
  runOnJS,
  SlideInUp,
  SlideOutUp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";
import { Text } from "~/components/ui/text";

// Same feel as the toasts: a short flick up or sideways dismisses.
const SWIPE_UP_DISTANCE = 36;
const SWIPE_SIDE_DISTANCE = 80;
const SWIPE_VELOCITY = 650;

// "You are offline" banner pinned under the status bar: the design's warning
// notice, floating, dropping in and fading out. With "Reduce motion" on it only
// fades. Swiping it up, left or right hides it until the connection changes
// again (back online, then offline once more shows it again). Screen readers
// get a "Dismiss" action instead of the swipe.
export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [dismissed, setDismissed] = useState(false);
  const insets = useSafeAreaInsets();
  const column = useColumnStyle("form");
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const online = state.isConnected ?? true;
      setIsOnline(online);
      // Each new offline spell shows the banner again.
      if (online) setDismissed(false);
    });
    return unsubscribe;
  }, []);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  const gone = useSharedValue(0);

  // Reset the drag whenever the banner comes back.
  useEffect(() => {
    if (!isOnline && !dismissed) {
      tx.set(0);
      ty.set(0);
      gone.set(0);
    }
  }, [isOnline, dismissed, tx, ty, gone]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX([-10, 10])
        .activeOffsetY([-10, 10])
        .onUpdate((e) => {
          "worklet";
          tx.set(e.translationX);
          // Dragging down is resisted; it only leaves upward or sideways.
          ty.set(e.translationY < 0 ? e.translationY : e.translationY * 0.15);
        })
        .onEnd((e) => {
          "worklet";
          const side =
            Math.abs(e.translationX) > SWIPE_SIDE_DISTANCE ||
            Math.abs(e.velocityX) > SWIPE_VELOCITY;
          const up =
            e.translationY < -SWIPE_UP_DISTANCE ||
            e.velocityY < -SWIPE_VELOCITY;
          if (side || up) {
            if (side) {
              const dir = e.translationX < 0 ? -1 : 1;
              tx.set(withTiming(dir * width, { duration: 180 }));
            } else {
              ty.set(withTiming(-200, { duration: 180 }));
            }
            gone.set(
              withTiming(1, { duration: 180 }, (finished) => {
                if (finished) runOnJS(setDismissed)(true);
              }),
            );
          } else {
            tx.set(withSpring(0, { damping: 18, stiffness: 220 }));
            ty.set(withSpring(0, { damping: 18, stiffness: 220 }));
          }
        }),
    [width, tx, ty, gone],
  );

  const dragStyle = useAnimatedStyle(() => {
    const drift = Math.min(
      1,
      Math.max(Math.abs(tx.get()) / (width * 0.7), -ty.get() / 140),
    );
    return {
      opacity: (1 - drift * 0.6) * (1 - gone.get()),
      transform: [{ translateX: tx.get() }, { translateY: ty.get() }],
    };
  });

  if (isOnline || dismissed) return null;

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
      // Only the card takes touches (for the swipe); the rest of the strip
      // lets taps through to the screen underneath.
      pointerEvents="box-none"
      className="absolute left-0 right-0 top-0 z-50 px-4"
      style={{
        paddingTop: insets.top + 8,
        ...(column ? { alignItems: "center" as const } : {}),
      }}
    >
      <GestureDetector gesture={pan}>
        <Animated.View
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
          accessibilityLabel="You are offline. Some features may be unavailable until you reconnect."
          accessibilityHint="Swipe up, left or right to dismiss."
          accessibilityActions={[{ name: "dismiss", label: "Dismiss" }]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === "dismiss") setDismissed(true);
          }}
          style={[SHADOWS.toast, column, dragStyle]}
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
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}
