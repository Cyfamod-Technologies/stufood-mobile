import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { ShopLogo } from "~/components/shop-logo";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { withApiBase } from "~/lib/utils/helpers";
import { useUnreadNotificationCount } from "~/features/seller-notifications/hooks";
import type { ShopInfo } from "~/features/seller-shop/types";
import { greeting } from "../format";

// Shop logo + greeting + shop name (with a verified shield), then the round
// Messages and Notifications buttons. The bell carries the unread count.
export function HomeHeader({ shop }: { shop: ShopInfo }) {
  const router = useRouter();
  const colors = useThemeColors();
  const unread = useUnreadNotificationCount();
  const count = unread.data ?? 0;

  return (
    <View className="flex-row items-center gap-3">
      <ShopLogo uri={withApiBase(shop.logo)} name={shop.name} size={48} />
      <View className="min-w-0 flex-1">
        <Text variant="meta">{greeting()}</Text>
        <View className="flex-row items-center gap-1.5">
          <Text
            className="shrink font-sans-bold text-xl leading-6"
            numberOfLines={1}
          >
            {shop.name}
          </Text>
          {shop.verified ? (
            <Ionicons
              name="shield-checkmark"
              size={18}
              color={colors["success-text"]}
              accessibilityLabel="Verified shop"
            />
          ) : null}
        </View>
      </View>
      <RoundIconButton
        icon="chatbubble-outline"
        label="Messages"
        onPress={() => router.push("/messages")}
      />
      <RoundIconButton
        icon="notifications-outline"
        label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        count={count}
        onPress={() => router.push("/notifications")}
      />
    </View>
  );
}
