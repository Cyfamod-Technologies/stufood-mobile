import { Pressable, RefreshControl, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { EmptyState } from "~/components/ui/empty-state";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { FormScreen } from "../components/form-screen";
import { useSellerAddresses } from "../hooks";
import type { SellerAddress } from "../types";

function placeLine(address: SellerAddress): string {
  return [address.city, address.state].filter(Boolean).join(", ");
}

// Shop addresses: the seller's saved addresses (GET /seller/addresses), the
// same list the web dashboard's Profile → Addresses card manages and the admin
// seller page shows. A tap opens the editor; the first one is the default.
export function ShopAddressesScreen() {
  const router = useRouter();
  const colors = useThemeColors();
  const addresses = useSellerAddresses();

  const openForm = (id?: number) =>
    router.push(
      id
        ? { pathname: "/(tabs)/more/address-form", params: { id: String(id) } }
        : "/(tabs)/more/address-form",
    );

  return (
    <FormScreen
      title="Shop addresses"
      refreshControl={
        <RefreshControl
          refreshing={addresses.isRefetching}
          onRefresh={() => void addresses.refetch()}
          tintColor={colors.primary}
        />
      }
      footer={<Button onPress={() => openForm()}>Add address</Button>}
    >
      <Text variant="meta" className="text-[13px] leading-[18px]">
        Where you cook or ship from. Your default address shows on your seller
        profile.
      </Text>

      {addresses.isPending ? (
        <>
          <Skeleton className="h-[72px] rounded-card" />
          <Skeleton className="h-[72px] rounded-card" />
        </>
      ) : addresses.isError ? (
        <EmptyState
          kind="error"
          icon="cloud-offline-outline"
          title="Couldn't load your addresses"
          actionLabel="Retry"
          onAction={() => void addresses.refetch()}
        />
      ) : addresses.data.length === 0 ? (
        <EmptyState
          icon="location-outline"
          title="No addresses yet"
          message="Add your shop's address so the Stufood team and riders can find you."
        />
      ) : (
        <>
          {addresses.data.map((address) => (
            <Pressable
              key={address.id}
              onPress={() => openForm(address.id)}
              accessibilityRole="button"
              accessibilityLabel={`${address.address}, ${placeLine(address)}${address.isDefault ? ", default" : ""}`}
              accessibilityHint="Opens the address to edit it"
              style={SHADOWS.field}
              className="flex-row items-center gap-3.5 rounded-card border border-border bg-card p-3.5 active:opacity-90"
            >
              <View className="h-10 w-10 items-center justify-center rounded-tile bg-tint">
                <Ionicons
                  name="location-outline"
                  size={20}
                  color={colors["brand-text"]}
                />
              </View>
              <View className="min-w-0 flex-1 gap-0.5">
                <Text
                  variant="heading"
                  numberOfLines={2}
                  className="text-base leading-[22px]"
                >
                  {address.address}
                </Text>
                <Text variant="meta" numberOfLines={1}>
                  {placeLine(address)}
                </Text>
              </View>
              {address.isDefault ? (
                <Badge label="Default" variant="success" />
              ) : null}
            </Pressable>
          ))}
          <Text variant="meta" className="text-[13px]">
            Tap an address to edit it.
          </Text>
        </>
      )}
    </FormScreen>
  );
}
