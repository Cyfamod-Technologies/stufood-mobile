import { useEffect } from "react";
import { StatusBar, View } from "react-native";
import { router } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { LogoMark, LogoWordmark } from "~/components/logo";
import { MOTION } from "~/lib/design-tokens";
import AuthService from "~/features/auth/api";
import { isBiometricAvailable } from "~/features/auth/biometrics";
import { VendorChip } from "~/features/auth/components/brand-mark";
import { useAuthStore } from "~/hooks/use-auth-store";
import {
  deleteToken,
  getRememberMe,
  getToken,
  isBiometricEnabled,
  wasOnboardingSeen,
} from "~/lib/secure-storage";
import { useThemeStore } from "~/lib/stores/theme-store";

const SPLASH_MS = 1800;

type Destination = () => void | Promise<void>;

// Decides where to go once the splash has been shown.
async function resolveDestination(): Promise<Destination> {
  // First launch: three intro slides, then Welcome.
  const toWelcome: Destination = async () => {
    const seen = await wasOnboardingSeen().catch(() => true);
    router.replace(seen ? "/(auth)/welcome" : "/(auth)/onboarding");
  };

  const token = await getToken();
  if (!token) return toWelcome;

  // "Remember me" was off: the session only lasts until the app is closed.
  if (!(await getRememberMe())) {
    try {
      await AuthService.logout({ token });
    } catch {
      // Best effort: the token is dropped locally either way.
    }
    await deleteToken();
    return toWelcome;
  }

  // Fingerprint on: land on login and let it open the unlock sheet. The
  // session is only activated once the sensor confirms.
  if ((await isBiometricEnabled()) && (await isBiometricAvailable())) {
    return () =>
      router.replace({ pathname: "/(auth)/login", params: { unlock: "1" } });
  }

  useAuthStore.getState().setAuthToken({ access: token });
  return () => router.replace("/(tabs)");
}

// Splash: a dark tile with the Stufood mark scales in, then the wordmark and
// the VENDOR pill fade up (150 / 300 ms apart). "Reduce motion" skips the
// movement and fades everything in over 200 ms. Doubles as the app's entry
// route: it routes to the intro slides, Welcome, the fingerprint unlock or
// straight into the tabs.
export function VendorSplashScreen() {
  const isDark = useThemeStore((s) => s.theme) === "dark";
  const reduced = useReducedMotion();
  const tile = useSharedValue(0);
  const word = useSharedValue(0);
  const pill = useSharedValue(0);

  useEffect(() => {
    const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
    if (reduced) {
      const fade = { duration: MOTION.reduced };
      tile.value = withTiming(1, fade);
      word.value = withDelay(80, withTiming(1, fade));
      pill.value = withDelay(160, withTiming(1, fade));
      return;
    }
    const run = { duration: MOTION.expressive, easing: ease };
    tile.value = withTiming(1, run);
    word.value = withDelay(300, withTiming(1, run));
    pill.value = withDelay(600, withTiming(1, run));
  }, [reduced, tile, word, pill]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      resolveDestination(),
      new Promise<void>((resolve) => setTimeout(resolve, SPLASH_MS)),
    ]).then(([go]) => {
      if (!cancelled) void go();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const tileStyle = useAnimatedStyle(() => ({
    opacity: tile.value,
    transform: reduced ? [] : [{ scale: 0.8 + 0.2 * tile.value }],
  }));
  const wordStyle = useAnimatedStyle(() => ({
    opacity: word.value,
    transform: reduced ? [] : [{ translateY: (1 - word.value) * 10 }],
  }));
  const pillStyle = useAnimatedStyle(() => ({
    opacity: pill.value,
    transform: reduced ? [] : [{ translateY: (1 - pill.value) * 10 }],
  }));

  return (
    <View className="flex-1 items-center justify-center">
      <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
      <View className="items-center gap-3">
        <Animated.View style={tileStyle}>
          <LogoMark
            size={132}
            tile="dark"
            onDark={isDark}
            glow
            accessibilityLabel="Stufood"
          />
        </Animated.View>
        <Animated.View style={wordStyle}>
          <LogoWordmark size={44} />
        </Animated.View>
        <Animated.View style={pillStyle}>
          <VendorChip large />
        </Animated.View>
      </View>
    </View>
  );
}
