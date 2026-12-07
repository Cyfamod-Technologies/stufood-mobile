import { View } from "react-native";
import { Tabs, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

interface TabConfig {
  name: "index" | "orders" | "menu" | "money" | "more";
  title: string;
  icon: IoniconName;
  iconFocused: IoniconName;
}

// One layout for every vendor (the platform is food only): Home, Orders, Menu,
// Money, More.
const TABS: TabConfig[] = [
  {
    name: "index",
    title: "Home",
    icon: "home-outline",
    iconFocused: "home",
  },
  {
    name: "orders",
    title: "Orders",
    icon: "receipt-outline",
    iconFocused: "receipt",
  },
  {
    name: "menu",
    title: "Menu",
    icon: "restaurant-outline",
    iconFocused: "restaurant",
  },
  {
    name: "money",
    title: "Money",
    icon: "wallet-outline",
    iconFocused: "wallet",
  },
  {
    name: "more",
    title: "More",
    icon: "ellipsis-horizontal",
    iconFocused: "ellipsis-horizontal",
  },
];

/** Pushed screens that sit full-height on the boards (no tab bar): create
 * forms, order details, withdraw, the More sub-screens and support. Keyed by
 * tab, then by the second path segment. */
const FORM_SCREENS: Record<string, readonly string[]> = {
  menu: ["add-food", "saved"],
  orders: ["[id]"],
  money: ["withdraw", "withdraw-done"],
  more: [
    "payout",
    "settings",
    "shop-banners",
    "shop-settings",
    "support",
    "verification",
  ],
};

// Tab bar from the boards: 84px (white, hairline top border), a 56x30 pill
// behind the icon that tints when active, 12px labels (bold, extra-bold when
// active). Safe-area padding grows the bar on phones with a home indicator.
const BAR_CONTENT_HEIGHT = 70;
const BAR_MIN_BOTTOM = 14;

export default function TabLayout() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const segments: string[] = useSegments();
  const hideBar = FORM_SCREENS[segments[1] ?? ""]?.includes(segments[2] ?? "");
  const bottom = Math.max(insets.bottom, BAR_MIN_BOTTOM);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "transparent" },
        tabBarStyle: {
          display: hideBar ? "none" : "flex",
          height: BAR_CONTENT_HEIGHT + bottom,
          paddingTop: 6,
          paddingHorizontal: 8,
          paddingBottom: bottom,
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          shadowColor: colors.foreground,
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.04,
          shadowRadius: 16,
          elevation: 8,
        },
        tabBarItemStyle: { minHeight: 56 },
        tabBarHideOnKeyboard: true,
      }}
    >
      {TABS.map(({ name, title, icon, iconFocused }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            tabBarIcon: ({ focused }) => (
              <View
                className={cn(
                  "h-[30px] w-14 items-center justify-center rounded-full",
                  focused && "bg-tint",
                )}
              >
                <Ionicons
                  name={focused ? iconFocused : icon}
                  size={22}
                  color={
                    focused ? colors["brand-text"] : colors["muted-foreground"]
                  }
                />
              </View>
            ),
            tabBarLabel: ({ focused }) => (
              <Text
                numberOfLines={1}
                className={cn(
                  "mt-[3px] text-xs leading-[14px]",
                  focused
                    ? "font-sans-extrabold text-brand-text"
                    : "font-sans-semibold text-muted-foreground",
                )}
              >
                {title}
              </Text>
            ),
          }}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              // Always navigate to the root screen of the tab, clearing
              // any deep stack.
              if (name === "index") {
                navigation.navigate("index");
              } else {
                navigation.navigate(name, { screen: "index" });
              }
            },
          })}
        />
      ))}
    </Tabs>
  );
}
