import { View } from "react-native";
import { Tabs, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import {
  TabBarIcon,
  TabBarLabel,
  useTabBarStyle,
} from "~/components/ui/tab-bar";
// DISABLED(plate): plate requests are switched off. To re-enable, uncomment
// this import, the banner at the bottom and the plate entries in FORM_SCREENS.
// import { PlateAlertBanner } from "~/features/seller-plates/components/plate-alert-banner";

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
  menu: ["add-food", "saved" /* DISABLED(plate): , "add-plate-item" */],
  orders: ["[id]" /* DISABLED(plate): , "plate" */],
  money: ["withdraw", "withdraw-done"],
  more: [
    "address-form",
    "addresses",
    "payout",
    "settings",
    "shop-banners",
    "shop-settings",
    "support",
    "verification",
  ],
};

export default function TabLayout() {
  const segments: string[] = useSegments();
  const hideBar = FORM_SCREENS[segments[1] ?? ""]?.includes(segments[2] ?? "");
  const tabBarStyle = useTabBarStyle({ hidden: hideBar });

  return (
    <View className="flex-1">
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: "transparent" },
          tabBarStyle,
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
                <TabBarIcon
                  focused={focused}
                  icon={icon}
                  iconFocused={iconFocused}
                />
              ),
              tabBarLabel: ({ focused }) => (
                <TabBarLabel focused={focused} title={title} />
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
      {/* DISABLED(plate): see the import above.
      <PlateAlertBanner />
      */}
    </View>
  );
}
