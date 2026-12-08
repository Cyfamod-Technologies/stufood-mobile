import { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useSegments } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInUp,
  SlideOutUp,
  useReducedMotion,
} from "react-native-reanimated";
import { Button } from "~/components/ui/button";
import { formatCountdown, useCountdown } from "~/components/ui/countdown-timer";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";
import { isPlateRequestsEnabled } from "../config";
import { useNeedsResponse } from "../hooks";
import type { PlateRequest } from "../types";
import { formatNaira } from "../utils";
import { plateRequestHref } from "./plate-request-card";

function Banner({
  request,
  onDismiss,
}: {
  request: PlateRequest;
  onDismiss: () => void;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const reduced = useReducedMotion();
  const left = useCountdown(request.respondBy);

  if (left === 0) return null;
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
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={[SHADOWS.toast, { top: insets.top + 8 }]}
      className="absolute inset-x-5 z-50 flex-row items-center gap-3 rounded-card border border-primary bg-card px-3.5 py-3"
    >
      <View className="h-11 w-11 items-center justify-center rounded-tile bg-primary">
        <Ionicons
          name="restaurant"
          size={22}
          color={colors["primary-foreground"]}
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text
          className="font-sans-bold text-[15px] leading-5"
          numberOfLines={1}
        >
          New plate request · {formatNaira(request.total)}
        </Text>
        <Text variant="caption">{formatCountdown(left)} left</Text>
      </View>
      <Button
        size="sm"
        onPress={() => {
          onDismiss();
          router.push(plateRequestHref(request.id));
        }}
      >
        Open
      </Button>
      <Pressable
        onPress={onDismiss}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        className="-mr-1 h-8 w-6 items-center justify-center"
      >
        <Ionicons name="close" size={18} color={colors["muted-foreground"]} />
      </Pressable>
    </Animated.View>
  );
}

// In-app alert for a plate request that needs an answer: a floating card over
// every tab screen with a live countdown and Open. Push + sound reach the vendor when
// the app is closed (TODO(backend): notification on plate sent). Dismissing
// hides it for that request only; it stays in the Orders list and on Home.
export function PlateAlertBanner() {
  const { pending } = useNeedsResponse();
  const segments: string[] = useSegments();
  const [dismissed, setDismissed] = useState<number[]>([]);

  // Only on a tab's own screen: over a pushed screen (an order, a form) the
  // card would sit on top of its Back button.
  const onRequestScreen = segments.includes("plate") || segments.length > 2;
  const next = pending.find((r) => !dismissed.includes(r.id));

  if (!isPlateRequestsEnabled || onRequestScreen || !next) return null;
  return (
    <Banner
      key={next.id}
      request={next}
      onDismiss={() => setDismissed((ids) => [...ids, next.id])}
    />
  );
}
