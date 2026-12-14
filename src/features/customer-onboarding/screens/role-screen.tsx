import { useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "~/components/screen";
import { ActionBar } from "~/components/ui/action-bar";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { useRoleStore, type AppRole } from "~/lib/stores/role-store";
import { cn } from "~/lib/utils/helpers";

interface RoleCardProps {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  body: string;
  dark?: boolean;
  selected: boolean;
  onPress: () => void;
}

// A role card: "Order food" is a tint card that gets the 1.5px brand border
// when picked; "Deliver as a rider" is the dark card with a brand border when
// picked. The check on the right makes the choice readable without colour.
function RoleCard({
  icon,
  title,
  body,
  dark,
  selected,
  onPress,
}: RoleCardProps) {
  const colors = useThemeColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={dark ? SHADOWS.raised : SHADOWS.card}
      className={cn(
        "gap-3 rounded-card border-[1.5px] p-5 active:opacity-90",
        dark
          ? cn("bg-inverse", selected ? "border-primary" : "border-inverse")
          : cn(
              selected
                ? "border-primary bg-tint"
                : "border-card-border bg-card",
            ),
      )}
    >
      <View className="flex-row items-start justify-between">
        <View
          className={cn(
            "h-[52px] w-[52px] items-center justify-center rounded-2xl",
            dark ? "bg-foreground/40" : "bg-card",
          )}
        >
          <Ionicons
            name={icon}
            size={28}
            color={dark ? colors.primary : colors["brand-text"]}
          />
        </View>
        {selected ? (
          <View className="h-6 w-6 items-center justify-center rounded-full bg-primary">
            <Ionicons
              name="checkmark"
              size={15}
              color={colors["primary-foreground"]}
            />
          </View>
        ) : null}
      </View>
      <Text
        variant="title"
        className={dark ? "text-inverse-foreground" : undefined}
      >
        {title}
      </Text>
      <Text
        variant="meta"
        className={cn(
          "text-[14px] leading-5",
          // `text-inverse-foreground/80` does not render: the colour is a
          // CSS variable (var(--inverse-foreground)), so the /80 alpha
          // modifier is dropped and the muted (dark) text colour wins.
          dark ? "text-inverse-foreground opacity-80" : undefined,
        )}
      >
        {body}
      </Text>
    </Pressable>
  );
}

// Role picker (board "Role picker"): one app, two roles. "Order food" continues
// to the customer set-up; "Deliver as a rider" starts the rider application.
// Either can be switched later from Profile.
export function RoleScreen() {
  const setRole = useRoleStore((s) => s.setRole);
  const [picked, setPicked] = useState<AppRole>("customer");

  const next = () => {
    if (picked === "rider") {
      router.push("/rider-setup/profile");
      return;
    }
    setRole("customer");
    router.push("/setup/school");
  };

  return (
    <View className="flex-1">
      <Screen contentContainerStyle={{ gap: 16 }}>
        <View className="mt-10 gap-1.5">
          <Text
            accessibilityRole="header"
            className="font-sans-bold text-screen-title tracking-[-0.3px]"
          >
            How will you use Stufood?
          </Text>
          <Text tone="muted" className="text-[15px] leading-[22px]">
            You can switch later from your profile.
          </Text>
        </View>
        <View accessibilityRole="radiogroup" className="mt-3 gap-4">
          <RoleCard
            icon="restaurant-outline"
            title="Order food"
            body="Get meals, snacks and drinks from your campus vendors."
            selected={picked === "customer"}
            onPress={() => setPicked("customer")}
          />
          <RoleCard
            icon="bicycle-outline"
            title="Deliver as a rider"
            body="Take delivery jobs, collect cash and see your earnings."
            dark
            selected={picked === "rider"}
            onPress={() => setPicked("rider")}
          />
        </View>
      </Screen>
      <ActionBar>
        <Button onPress={next}>Continue</Button>
      </ActionBar>
    </View>
  );
}
