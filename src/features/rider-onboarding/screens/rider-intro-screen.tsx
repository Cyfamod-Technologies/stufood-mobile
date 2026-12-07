import { View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "~/components/screen";
import { ActionBar } from "~/components/ui/action-bar";
import { BackButton } from "~/components/ui/back-button";
import { Button } from "~/components/ui/button";
import { HeroBadge } from "~/components/ui/hero-badge";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";

const PERKS = [
  "Weekly payouts to your bank",
  "Food and product deliveries",
  "Know exactly what you carry",
];

// "Become a rider" (board "Entry from Profile"): what riding involves before the
// four application steps start.
export function RiderIntroScreen() {
  const colors = useThemeColors();

  return (
    <View className="flex-1">
      <Screen contentContainerStyle={{ gap: 16 }}>
        <View className="flex-row items-center gap-3">
          <BackButton />
          <Text variant="headerTitle" className="flex-1 text-center">
            Become a rider
          </Text>
          <View className="w-11" />
        </View>
        <View className="items-center pt-2">
          <HeroBadge icon="bicycle-outline" size={132} animated={false} />
        </View>
        <View className="gap-1.5">
          <Text
            accessibilityRole="header"
            className="font-sans-bold text-screen-title tracking-[-0.3px]"
          >
            Deliver on your campus
          </Text>
          <Text tone="muted" className="text-[15px] leading-[22px]">
            Earn on every delivery. Pick your own hours.
          </Text>
        </View>
        <View className="gap-2.5">
          {PERKS.map((perk) => (
            <View key={perk} className="flex-row items-center gap-3">
              <Ionicons name="checkmark" size={20} color={colors.success} />
              <Text className="font-sans-semibold text-[15px]">{perk}</Text>
            </View>
          ))}
        </View>
      </Screen>
      <ActionBar note="Takes about 5 minutes">
        <Button
          onPress={() =>
            router.push({
              pathname: "/rider-setup/profile",
              params: { from: "profile" },
            })
          }
        >
          Start application
        </Button>
      </ActionBar>
    </View>
  );
}
