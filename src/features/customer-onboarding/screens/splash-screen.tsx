import { useEffect } from "react";
import { StatusBar, View } from "react-native";
import { router } from "expo-router";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { LogoMark, LogoWordmark } from "~/components/logo";
import { MOTION } from "~/lib/design-tokens";
import { hasToken } from "~/lib/secure-storage";
import { useThemeStore } from "~/lib/stores/theme-store";

const MARK_SIZE = 96;
const WORDMARK_SIZE = 44;
// The wordmark is drawn at 326.91 / 92 of its font size wide.
const WORDMARK_WIDTH = Math.ceil((326.91 / 92) * WORDMARK_SIZE);
const EASE = Easing.bezier(0.2, 0.8, 0.2, 1);

// Where to go once the splash has played: signed-in people go straight to Home,
// everyone else to the welcome screen.
async function leave() {
  const authenticated = await hasToken();
  router.replace(authenticated ? "/(tabs)/home" : "/(auth)/welcome");
}

// Animated splash (board "Splash"): the cart mark slides in from the left with
// a small overshoot, the orange glow fades in under it, then the wordmark is
// revealed left to right. It plays once (about 2.2 s) and moves on. With
// "Reduce motion" on the whole lockup fades in over 200 ms and nothing moves.
export function CustomerSplashScreen() {
  const isDark = useThemeStore((s) => s.theme) === "dark";
  const reduced = useReducedMotion();

  const markX = useSharedValue(reduced ? 0 : -240);
  const markOpacity = useSharedValue(0);
  const glow = useSharedValue(0);
  const wordWidth = useSharedValue(reduced ? WORDMARK_WIDTH : 0);
  const lockup = useSharedValue(0);

  useEffect(() => {
    if (reduced) {
      markOpacity.value = 1;
      glow.value = 1;
      lockup.value = withTiming(1, { duration: MOTION.reduced }, (done) => {
        if (done) runOnJS(leave)();
      });
      return;
    }
    markOpacity.value = withTiming(1, { duration: 200 });
    markX.value = withSequence(
      withTiming(12, { duration: 640, easing: EASE }),
      withTiming(0, { duration: 160, easing: EASE }),
    );
    glow.value = withDelay(
      700,
      withTiming(1, { duration: 500, easing: Easing.out(Easing.quad) }),
    );
    wordWidth.value = withDelay(
      1000,
      withTiming(WORDMARK_WIDTH, { duration: 700, easing: EASE }),
    );
    lockup.value = withDelay(
      1900,
      withTiming(1, { duration: 300 }, (done) => {
        if (done) runOnJS(leave)();
      }),
    );
    return () => {
      cancelAnimation(markX);
      cancelAnimation(wordWidth);
      cancelAnimation(lockup);
    };
  }, [reduced, markOpacity, markX, glow, wordWidth, lockup]);

  const markStyle = useAnimatedStyle(() => ({
    opacity: markOpacity.value,
    transform: [{ translateX: markX.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));
  const wordStyle = useAnimatedStyle(() => ({ width: wordWidth.value }));

  return (
    <View
      accessible
      accessibilityLabel="Stufood"
      className="flex-1 items-center justify-center bg-background"
    >
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View className="items-center gap-2.5">
        <Animated.View style={markStyle}>
          <LogoMark size={MARK_SIZE} />
        </Animated.View>
        <Animated.View
          style={glowStyle}
          className="bg-primary/30 -mt-1.5 h-2 w-40 rounded-full"
        />
        <Animated.View style={wordStyle} className="overflow-hidden">
          <View style={{ width: WORDMARK_WIDTH }}>
            <LogoWordmark size={WORDMARK_SIZE} />
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
