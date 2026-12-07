import { useEffect, useState } from "react";
import { Image, Pressable, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";
import { ONBOARDING_PHOTOS } from "../assets";

type ChipKind = "school" | "categories" | "live";

interface Slide {
  title: string;
  body: string;
  photo: number;
  photoLabel: string;
  chip: ChipKind;
}

const SLIDES: Slide[] = [
  {
    title: "Food from your campus",
    body: "Order from food vendors at your school and see what is available near you.",
    photo: ONBOARDING_PHOTOS.students,
    photoLabel: "Students eating together outdoors",
    chip: "school",
  },
  {
    title: "Meals, snacks and drinks",
    body: "Order a meal, a snack or a drink for delivery or pickup, all from one app.",
    photo: ONBOARDING_PHOTOS.jollof,
    photoLabel: "A plate of jollof rice with grilled fish",
    chip: "categories",
  },
  {
    title: "Track every order",
    body: "Follow your order from confirmed to delivered, and message the seller if you need to.",
    photo: ONBOARDING_PHOTOS.rider,
    photoLabel: "A rider on a motorbike",
    chip: "live",
  },
];

// A white pill that floats over the photo's bottom edge (the info chips).
function FloatingChip({ kind }: { kind: ChipKind }) {
  const colors = useThemeColors();

  if (kind === "school") {
    return (
      <View
        style={SHADOWS.raised}
        className="h-10 flex-row items-center gap-2 rounded-pill bg-card px-4"
      >
        <Ionicons name="location" size={18} color={colors.primary} />
        <Text className="font-sans-bold text-label">University of Lagos</Text>
      </View>
    );
  }
  if (kind === "categories") {
    return (
      <View className="flex-row gap-2">
        {["Meals", "Snacks", "Drinks"].map((label) => (
          <View
            key={label}
            style={SHADOWS.raised}
            className="h-9 items-center justify-center rounded-pill bg-card px-3.5"
          >
            <Text className="font-sans-bold text-label">{label}</Text>
          </View>
        ))}
      </View>
    );
  }
  return (
    <View
      style={SHADOWS.raised}
      className="flex-row items-center gap-3 rounded-card bg-card py-2.5 pl-2.5 pr-4"
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-primary">
        <Ionicons
          name="bicycle-outline"
          size={22}
          color={colors["primary-foreground"]}
        />
      </View>
      <View>
        <Text variant="caption" className="font-sans-semibold">
          LIVE
        </Text>
        <Text className="font-sans-bold text-[15px] leading-5">
          Arriving in 12 min
        </Text>
      </View>
    </View>
  );
}

// One pager dot: the active one is a 24px orange bar, the rest 8px dots. It
// morphs between the two over 300 ms (instantly with "Reduce motion").
function PagerDot({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const width = useSharedValue(active ? 24 : 8);

  useEffect(() => {
    width.value = withTiming(active ? 24 : 8, {
      duration: reduced ? 0 : MOTION.standard,
    });
  }, [active, reduced, width]);

  const style = useAnimatedStyle(() => ({ width: width.value }));

  return (
    <Animated.View
      style={style}
      className={
        active ? "h-2 rounded-full bg-primary" : "h-2 rounded-full bg-border"
      }
    />
  );
}

// Onboarding (boards "Onboarding 1 to 3"): a hero photo with a floating info
// chip, a morphing pager, title, body and Next / Get started. Skip (top right)
// goes straight to Create account.
export function IntroScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;
  const heroHeight = Math.min(490, Math.round(height * 0.56));
  const finish = () => router.replace("/(auth)/create-account");

  return (
    <View className="flex-1 bg-background">
      <View style={{ height: heroHeight }}>
        <Animated.View key={index} entering={FadeIn.duration(MOTION.standard)}>
          <Image
            accessibilityLabel={slide.photoLabel}
            source={slide.photo}
            resizeMode="cover"
            style={{
              width: "100%",
              height: heroHeight,
              borderBottomLeftRadius: 32,
              borderBottomRightRadius: 32,
            }}
          />
        </Animated.View>
        <Pressable
          onPress={finish}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          hitSlop={8}
          style={{ top: insets.top + 8 }}
          className="bg-card/90 absolute right-4 h-9 justify-center rounded-pill px-4"
        >
          <Text className="font-sans-bold text-label">Skip</Text>
        </Pressable>
        <View className="absolute -bottom-[22px] left-5">
          <FloatingChip kind={slide.chip} />
        </View>
      </View>

      <View className="gap-3 px-5 pt-[46px]">
        <View
          className="flex-row gap-1.5"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          {SLIDES.map((s, i) => (
            <PagerDot key={s.title} active={i === index} />
          ))}
        </View>
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-display"
        >
          {slide.title}
        </Text>
        <Text tone="muted" className="text-body">
          {slide.body}
        </Text>
      </View>

      <View
        className="mt-auto px-5"
        style={{ paddingBottom: insets.bottom + 20 }}
      >
        <Button onPress={last ? finish : () => setIndex(index + 1)}>
          {last ? "Get started" : "Next"}
        </Button>
      </View>
    </View>
  );
}
