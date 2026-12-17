import { useResponsive } from "~/hooks/use-responsive";
import { usePressed } from "~/components/ui/use-pressed";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION, SIZES } from "~/lib/design-tokens";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Shared pieces of the three tab bars (customer, rider, vendor). Each root
// layout still declares its own tabs with expo-router's <Tabs>; these keep the
// bar itself identical: white, hairline top border, a 56x30 tint pill behind
// the icon (filled icon when active), 12px labels (active = bold brand text),
// and, for the customer, a raised orange circular Cart button in the centre.

const BAR_CONTENT_HEIGHT = 70;
const BAR_MIN_BOTTOM = 14;
/** Max width of the row of tabs on tablets. */
const TAB_STRIP_MAX_WIDTH = 600;
/** How far the raised Cart circle rises above the bar. */
const CART_RISE = 20;

/**
 * `tabBarStyle` for every bar: a card-coloured bar with a hairline top border
 * and a soft upward shadow, grown by the home-indicator inset. Pass `hidden`
 * on pushed screens that sit full height. `raised` leaves room for the Cart
 * circle to overlap the bar's top edge.
 */
export function useTabBarStyle({
  hidden,
  raised,
}: { hidden?: boolean; raised?: boolean } = {}) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const { width } = useResponsive();
  // Wide windows keep the tabs in a centred strip instead of spreading them
  // across the whole screen; the bar's background and border still span it.
  const side =
    width > TAB_STRIP_MAX_WIDTH + 16 ? (width - TAB_STRIP_MAX_WIDTH) / 2 : 8;
  const bottom = Math.max(insets.bottom, BAR_MIN_BOTTOM);

  return {
    display: hidden ? ("none" as const) : ("flex" as const),
    height: BAR_CONTENT_HEIGHT + bottom,
    paddingTop: 6,
    paddingHorizontal: side,
    paddingBottom: bottom,
    backgroundColor: colors.card,
    borderTopColor: colors["card-border"],
    borderTopWidth: 1,
    // Let the Cart circle overlap the top edge.
    overflow: raised ? ("visible" as const) : undefined,
    ...SHADOWS.bar,
  };
}

interface TabBarIconProps {
  focused: boolean;
  icon: IconName;
  /** Filled variant shown when active (Ionicons: drop the `-outline`). */
  iconFocused: IconName;
}

/** 56x30 pill with the tab icon; the pill tints when the tab is active. */
export function TabBarIcon({ focused, icon, iconFocused }: TabBarIconProps) {
  const colors = useThemeColors();
  return (
    <View
      style={{
        width: SIZES.tabPill.width,
        height: SIZES.tabPill.height,
      }}
      className={cn(
        "items-center justify-center rounded-full",
        focused && "bg-tint",
      )}
    >
      <Ionicons
        name={focused ? iconFocused : icon}
        size={24}
        color={focused ? colors.primary : colors["muted-foreground"]}
      />
    </View>
  );
}

/** 12px label under the pill; the active tab's is bold brand text. */
export function TabBarLabel({
  focused,
  title,
}: {
  focused: boolean;
  title: string;
}) {
  return (
    <Text
      numberOfLines={1}
      className={cn(
        "mt-1 text-xs leading-[14px]",
        focused
          ? "font-sans-bold text-brand-text"
          : "font-sans-medium text-muted-foreground",
      )}
    >
      {title}
    </Text>
  );
}

interface RaisedTabButtonProps {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** Item count shown on the circle; hidden at 0. */
  badge?: number;
  accessibilityLabel?: string;
}

/**
 * The customer's centre Cart button: a 56px orange circle with a 4px white ring
 * and an orange glow, rising out of the bar, with a muted label beneath. Use it
 * as a screen's `tabBarButton`; it never becomes the "focused" tab, it opens
 * the cart.
 */
export function RaisedTabButton({
  label,
  icon,
  onPress,
  badge,
  accessibilityLabel,
}: RaisedTabButtonProps) {
  const colors = useThemeColors();
  const { pressed, handlers } = usePressed();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={
        accessibilityLabel ??
        (badge ? `${label}, ${badge} ${badge === 1 ? "item" : "items"}` : label)
      }
      {...handlers}
      style={
        pressed ? { transform: [{ scale: MOTION.pressScale }] } : undefined
      }
      className="flex-1 items-center"
    >
      <View
        style={[
          {
            marginTop: -CART_RISE,
            width: SIZES.cartButton,
            height: SIZES.cartButton,
          },
          SHADOWS.cart,
        ]}
        className="items-center justify-center rounded-full border-4 border-background bg-primary"
      >
        <Ionicons name={icon} size={26} color={colors["primary-foreground"]} />
        {badge ? (
          <View className="absolute -right-1.5 -top-1.5 h-[22px] min-w-[22px] items-center justify-center rounded-full border-2 border-background bg-inverse px-1">
            <Text className="font-sans-bold text-[11px] leading-[14px] text-inverse-foreground">
              {badge > 99 ? "99+" : badge}
            </Text>
          </View>
        ) : null}
      </View>
      <Text className="mt-0.5 font-sans-medium text-xs leading-[14px] text-muted-foreground">
        {label}
      </Text>
    </Pressable>
  );
}
