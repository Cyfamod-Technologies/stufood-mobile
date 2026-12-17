import { useRef, useState } from "react";
import {
  ScrollView,
  View,
  type NativeScrollEvent,
  type ScrollViewInstance,
  type NativeSyntheticEvent,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { useResponsive } from "~/hooks/use-responsive";
import {
  VendorHeroArt,
  type HeroChip,
} from "~/features/auth/components/vendor-hero-art";
import { setOnboardingSeen } from "~/lib/secure-storage";
import { cn } from "~/lib/utils/helpers";

interface Slide {
  title: string;
  body: string;
  icon: React.ComponentProps<typeof VendorHeroArt>["icon"];
  chip: HeroChip;
}

const SLIDES: Slide[] = [
  {
    title: "Open your shop in minutes",
    body: "Add your menu, set your hours and start taking orders from students.",
    icon: "restaurant",
    chip: {
      icon: "restaurant-outline",
      label: "Menu live",
      value: "24 dishes",
      tone: "brand",
    },
  },
  {
    title: "Manage every order",
    body: "Accept, prepare and hand off every order, and track them all in one place.",
    icon: "bag-handle",
    chip: {
      icon: "notifications-outline",
      label: "New order",
      value: "₦4,200 · Delivery",
      tone: "warning",
    },
  },
  {
    title: "Get paid, simply",
    body: "Watch your sales grow and withdraw to your bank account when you want.",
    icon: "wallet",
    chip: {
      icon: "wallet-outline",
      label: "Available",
      value: "₦48,250",
      tone: "success",
    },
  },
];

const HERO_HEIGHT = 420;

// Three intro slides shown once, before Welcome (first launch only): hero
// panel with a floating card, progress dots, title, copy and Next / Get
// started. Skip jumps straight to Welcome. Slides are swipeable.
export function VendorOnboardingScreen() {
  // Slides are as wide as the screen's column (the "form" column on tablets).
  const width = useResponsive().contentWidth("form");
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const last = index === SLIDES.length - 1;

  const finish = async () => {
    await setOnboardingSeen(true).catch(() => undefined);
    router.replace("/(auth)/welcome");
  };

  const goTo = (next: number) => {
    scroller.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  return (
    <View className="flex-1">
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={{ flexGrow: 0 }}
        accessibilityLabel="Intro slides"
      >
        {SLIDES.map((slide) => (
          <View key={slide.title} style={{ width }}>
            <VendorHeroArt
              icon={slide.icon}
              chip={slide.chip}
              height={HERO_HEIGHT}
              className="rounded-b-[32px]"
            />
            <View className="gap-3 px-5 pt-6">
              <Text
                accessibilityRole="header"
                className="font-sans-bold text-display"
                style={{ letterSpacing: -0.3 }}
              >
                {slide.title}
              </Text>
              <Text tone="muted" className="text-body">
                {slide.body}
              </Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View
        pointerEvents="box-none"
        className="absolute right-4"
        style={{ top: insets.top + 8 }}
      >
        {!last ? (
          <Button size="sm" variant="secondary" onPress={finish}>
            Skip
          </Button>
        ) : null}
      </View>

      <View
        className="mt-auto gap-5 px-5"
        style={{ paddingBottom: insets.bottom + 20 }}
      >
        <View
          className="flex-row gap-1.5"
          accessible
          accessibilityLabel={`Slide ${index + 1} of ${SLIDES.length}`}
        >
          {SLIDES.map((slide, i) => (
            <View
              key={slide.title}
              className={cn(
                "h-2 rounded-full",
                i === index ? "w-6 bg-primary" : "w-2 bg-border",
              )}
            />
          ))}
        </View>
        <Button onPress={last ? finish : () => goTo(index + 1)}>
          {last ? "Get started" : "Next"}
        </Button>
      </View>
    </View>
  );
}
