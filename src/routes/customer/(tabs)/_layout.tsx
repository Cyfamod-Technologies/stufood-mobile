import { Tabs, router, useSegments } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useEffect } from "react";
import {
  RaisedTabButton,
  TabBarIcon,
  TabBarLabel,
  useTabBarStyle,
} from "~/components/ui/tab-bar";
import { useCart } from "~/features/customer-cart/hooks";
import { useFoodNav } from "~/features/customer-food/navigation";
import { useRoleStore, type AppRole } from "~/lib/stores/role-store";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

interface TabConfig {
  name:
    | "home"
    | "search"
    | "cart"
    | "orders"
    | "deliveries"
    | "earnings"
    | "profile";
  title: string;
  icon: IoniconName;
  iconFocused: IoniconName;
  /** Roles that get this tab; the rest hide it (`href: null`). */
  roles: AppRole[];
}

// One app, two roles: customers get Home / Search / Cart / Orders / Profile
// (the Cart is the raised orange button in the centre) and riders Home /
// Deliveries / Earnings / Profile (boards). Every route stays registered so deep
// links keep working; the tabs that do not apply are only hidden.
const TABS: TabConfig[] = [
  {
    name: "home",
    title: "Home",
    icon: "home-outline",
    iconFocused: "home",
    roles: ["customer", "rider"],
  },
  {
    name: "search",
    title: "Search",
    icon: "search-outline",
    iconFocused: "search",
    roles: ["customer"],
  },
  {
    name: "cart",
    title: "Cart",
    icon: "bag-handle-outline",
    iconFocused: "bag-handle",
    roles: ["customer"],
  },
  {
    name: "orders",
    title: "Orders",
    icon: "receipt-outline",
    iconFocused: "receipt",
    roles: ["customer"],
  },
  {
    name: "deliveries",
    title: "Deliveries",
    icon: "cube-outline",
    iconFocused: "cube",
    roles: ["rider"],
  },
  {
    name: "earnings",
    title: "Earnings",
    icon: "card-outline",
    iconFocused: "card",
    roles: ["rider"],
  },
  {
    name: "profile",
    title: "Profile",
    icon: "person-outline",
    iconFocused: "person",
    roles: ["customer", "rider"],
  },
];

// The cart opens the existing cart screen of the Home stack, so the Cart tab
// itself is only a button: it never becomes the focused tab.
function CartTabButton() {
  const { data } = useCart();
  const nav = useFoodNav();
  return (
    <RaisedTabButton
      label="Cart"
      icon="bag-handle-outline"
      badge={data?.count}
      onPress={() => {
        // Home, Search and Orders each have their own cart screen, so Back
        // returns to the tab the person was in. Profile has none: open the cart
        // from a fresh Home stack so Back never lands on a stale restaurant page.
        if (nav.tab === "profile") {
          router.dismissTo("/(tabs)/home");
          router.push("/(tabs)/home/cart");
        } else nav.openCart();
      }}
    />
  );
}

export default function TabLayout() {
  const role = useRoleStore((s) => s.role);
  const hydrate = useRoleStore((s) => s.hydrate);
  const segments: string[] = useSegments();
  // Pushed screens (restaurant, cart, delivery detail...) sit full height on the
  // boards, without the tab bar; only each tab's root screen shows it.
  const hideBar = segments.length > 2;
  const tabBarStyle = useTabBarStyle({
    hidden: hideBar,
    raised: role === "customer",
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "transparent" },
        tabBarStyle,
        tabBarItemStyle: { minHeight: 56 },
        tabBarHideOnKeyboard: true,
      }}
    >
      {TABS.map(({ name, title, icon, iconFocused, roles }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarAccessibilityLabel: title,
            ...(roles.includes(role) ? {} : { href: null }),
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
            // `href: null` and a custom `tabBarButton` cannot be combined, so
            // the raised Cart button is only set while the tab is visible.
            ...(name === "cart" && roles.includes(role)
              ? { tabBarButton: () => <CartTabButton /> }
              : {}),
          }}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              // Always navigate to the root screen of the tab, clearing any
              // deep stack.
              navigation.navigate(name, { screen: "index" });
            },
          })}
        />
      ))}
    </Tabs>
  );
}
