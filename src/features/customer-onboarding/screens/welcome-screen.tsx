import { Image, View, useWindowDimensions } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Logo } from "~/components/logo";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { ONBOARDING_PHOTOS } from "../assets";

// Welcome (board "Welcome"): a campus photo, the logo, the pitch, "Get started"
// into the three onboarding slides and "I have an account" to log in. Social
// sign-in lives on Create account and Log in.
export function CustomerWelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const photoHeight = Math.min(470, Math.round(height * 0.52));

  return (
    <View
      className="flex-1 bg-background px-5"
      style={{ paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }}
    >
      <Image
        accessibilityLabel="Students on campus"
        source={ONBOARDING_PHOTOS.students}
        resizeMode="cover"
        style={{ height: photoHeight, borderRadius: 32, width: "100%" }}
      />
      <View className="mt-5 items-center">
        <Logo layout="inline" size="default" />
      </View>
      <View className="mt-5 gap-1.5">
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-screen-title tracking-[-0.3px]"
        >
          Everything on campus, in one place.
        </Text>
        <Text tone="muted" className="text-[15px] leading-[22px]">
          Order meals, snacks and drinks from vendors at your school.
        </Text>
      </View>
      <View className="mt-auto gap-2.5">
        <Button onPress={() => router.push("/(auth)/intro")}>
          Get started
        </Button>
        <Button variant="outline" onPress={() => router.push("/(auth)/login")}>
          I have an account
        </Button>
      </View>
    </View>
  );
}
