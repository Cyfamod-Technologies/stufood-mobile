import { View } from "react-native";
import { router } from "expo-router";
import { Screen } from "~/components/screen";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { VendorLockup } from "~/features/auth/components/brand-mark";
import { VendorHeroArt } from "~/features/auth/components/vendor-hero-art";

// Welcome: hero panel, Stufood lockup with the VENDOR pill, pitch, "Log in" and
// "Create a shop", which opens the native registration form.
export function VendorWelcomeScreen() {
  return (
    <View className="flex-1">
      <Screen
        padded={false}
        contentContainerStyle={{ flexGrow: 1, paddingTop: 0 }}
      >
        <VendorHeroArt
          icon="restaurant"
          height={380}
          className="rounded-b-[32px]"
        />
        <View className="flex-1 gap-5 px-5 pt-6">
          <View className="items-center">
            <VendorLockup />
          </View>
          <View className="gap-1.5">
            <Text
              accessibilityRole="header"
              className="font-sans-bold text-screen-title"
              style={{ letterSpacing: -0.3 }}
            >
              Run your campus food shop.
            </Text>
            <Text tone="muted" className="text-[15px] leading-[22px]">
              Menu, orders, money and payouts, all in one place.
            </Text>
          </View>
        </View>
        <View className="gap-2.5 px-5 pt-6">
          <Button onPress={() => router.push("/(auth)/login")}>Log in</Button>
          <Button
            variant="outline"
            onPress={() => router.push("/(auth)/register")}
          >
            Create a shop
          </Button>
        </View>
      </Screen>
    </View>
  );
}
