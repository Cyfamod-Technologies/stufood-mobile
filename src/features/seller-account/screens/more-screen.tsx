import { useState } from "react";
import { RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { Screen } from "~/components/screen";
import { QueryErrorState } from "~/components/query-error-state";
import { Badge } from "~/components/ui/badge";
import { Card } from "~/components/ui/card";
import { Dialog } from "~/components/ui/dialog";
import { ListRow } from "~/components/ui/list-row";
import { ScreenHeader } from "~/components/ui/screen-header";
import { useLogout } from "~/features/auth/hooks";
import { useShopInfo } from "~/features/seller-shop/hooks";
import { isSupportTicketsEnabled } from "~/features/seller-support/constants";
import { useThemeColors } from "~/lib/colors";
import { isThemeSwitchEnabled } from "~/lib/config/features";
import { DemoTools } from "../components/demo-tools";
import {
  ProfileCard,
  ProfileCardSkeleton,
  verificationStatus,
  type VerificationStatus,
} from "../components/profile-card";

const VERIFICATION_SUBTITLE: Record<VerificationStatus, string> = {
  verified: "Your shop is verified",
  review: "Documents under review",
  unverified: "Submit your documents",
};

export function MoreScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const shop = useShopInfo();
  const { mutate: logout, isPending: loggingOut } = useLogout();
  const [confirming, setConfirming] = useState(false);

  return (
    <Screen
      className="bg-transparent"
      refreshControl={
        <RefreshControl
          refreshing={shop.isRefetching}
          onRefresh={() => {
            void shop.refetch();
          }}
          tintColor={colors.primary}
        />
      }
    >
      <ScreenHeader title="More" />

      {shop.isPending ? (
        <ProfileCardSkeleton />
      ) : shop.isError ? (
        <QueryErrorState what="your shop" onRetry={() => shop.refetch()} />
      ) : (
        <ProfileCard shop={shop.data} />
      )}

      <Card className="overflow-hidden p-0">
        <ListRow
          icon="storefront-outline"
          title="Shop settings"
          subtitle="Name, logo, address, hours"
          onPress={() => router.push("/(tabs)/more/shop-settings")}
        />
        <ListRow
          icon="images-outline"
          title="Shop banners"
          subtitle="Up to 5 banners"
          onPress={() => router.push("/(tabs)/more/shop-banners")}
        />
        <ListRow
          icon="shield-checkmark-outline"
          title="Verification"
          subtitle={
            shop.data
              ? VERIFICATION_SUBTITLE[verificationStatus(shop.data)]
              : undefined
          }
          right={
            shop.data && verificationStatus(shop.data) === "unverified" ? (
              <Badge label="Start" />
            ) : undefined
          }
          onPress={() => router.push("/(tabs)/more/verification")}
        />
        <ListRow
          icon="card-outline"
          title="Payout details"
          subtitle="Bank account and payment options"
          onPress={() => router.push("/(tabs)/more/payout")}
          last
        />
      </Card>

      <Card className="overflow-hidden p-0">
        <ListRow
          icon="notifications-outline"
          title="Notifications"
          onPress={() => router.push("/notifications")}
        />
        <ListRow
          icon="chatbubble-outline"
          title="Messages"
          onPress={() => router.push("/messages")}
          last={!isSupportTicketsEnabled}
        />
        {isSupportTicketsEnabled ? (
          <ListRow
            icon="headset-outline"
            title="Support tickets"
            onPress={() => router.push("/(tabs)/more/support")}
            last
          />
        ) : null}
      </Card>

      <Card className="overflow-hidden p-0">
        {isThemeSwitchEnabled ? (
          <ListRow
            icon="color-palette-outline"
            title="Appearance"
            subtitle="Light, dark or system"
            onPress={() => router.push("/(tabs)/more/settings")}
          />
        ) : null}
        <ListRow
          icon="document-text-outline"
          title="Terms"
          onPress={() => router.push("/legal/terms")}
        />
        <ListRow
          icon="lock-closed-outline"
          title="Privacy policy"
          onPress={() => router.push("/legal/privacy")}
          last
        />
      </Card>

      <DemoTools />

      <Card className="overflow-hidden p-0">
        <ListRow
          icon="log-out-outline"
          title="Log out"
          danger
          right={null}
          onPress={loggingOut ? undefined : () => setConfirming(true)}
          last
        />
      </Card>

      <Dialog
        visible={confirming}
        onClose={() => setConfirming(false)}
        title="Log out of Stufood Vendor?"
        message="You will need your password or fingerprint to log in again."
        icon="log-out-outline"
        tone="error"
        destructive
        primaryLabel="Log out"
        primaryLoading={loggingOut}
        onPrimary={() => logout()}
        secondaryLabel="Cancel"
        onSecondary={() => setConfirming(false)}
      />
    </Screen>
  );
}
