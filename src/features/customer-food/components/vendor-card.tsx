import { Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge } from "~/components/ui/badge";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "~/lib/utils/format";
import type { VendorSummary } from "../types";
import { useToggleVendorFavourite } from "../hooks";
import { etaLabel } from "../mappers";

interface VendorCardProps {
  vendor: VendorSummary;
  onPress: () => void;
  /** Photo height. */
  photoHeight?: number;
}

// Vendor card on Home (board "Open now near you"): a white card with a rounded
// photo, an offer badge top left, a heart top right, then name and rating, the
// cuisine line and "20-35 min · ₦500 delivery". Closed vendors are dimmed and
// say when they open on the photo.
export function VendorCard({
  vendor,
  onPress,
  photoHeight = 150,
}: VendorCardProps) {
  const colors = useThemeColors();
  const favourite = useToggleVendorFavourite();
  const open = vendor.isOpen;
  const eta = etaLabel(vendor);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${vendor.name}${open ? "" : ", closed"}`}
      style={SHADOWS.card}
      className="gap-3 rounded-card border border-card-border bg-card p-2 active:opacity-90"
    >
      <View
        className="overflow-hidden rounded-[16px] bg-tint-deep"
        style={{ height: photoHeight }}
      >
        {vendor.cover || vendor.logo ? (
          <Image
            source={{ uri: (vendor.cover ?? vendor.logo) as string }}
            resizeMode="cover"
            style={{
              width: "100%",
              height: "100%",
              opacity: open ? 1 : 0.55,
            }}
          />
        ) : (
          <View className="flex-1 items-center justify-center">
            <Ionicons
              name="restaurant-outline"
              size={36}
              color={colors["brand-text"]}
            />
          </View>
        )}
        {vendor.offer && open ? (
          <View className="absolute left-3 top-3">
            <Badge label={vendor.offer} variant="solid" icon="pricetag" />
          </View>
        ) : null}
        {!open ? (
          <View className="absolute bottom-3 left-3">
            <Badge
              label={vendor.opensLabel ?? "Closed"}
              variant="dark"
              icon="time-outline"
            />
          </View>
        ) : null}
        <Pressable
          onPress={() =>
            favourite.mutate({ id: vendor.id, isFavourite: vendor.isFavourite })
          }
          accessibilityRole="button"
          accessibilityLabel={
            vendor.isFavourite ? "Remove from favourites" : "Add to favourites"
          }
          hitSlop={6}
          style={SHADOWS.pill}
          className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full bg-card"
        >
          <Ionicons
            name={vendor.isFavourite ? "heart" : "heart-outline"}
            size={20}
            color={vendor.isFavourite ? colors.destructive : colors.foreground}
          />
        </Pressable>
      </View>
      <View className={cn("gap-1.5 px-1.5 pb-2", !open && "opacity-70")}>
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="heading" numberOfLines={1} className="flex-1">
            {vendor.name}
          </Text>
          <View className="flex-row items-center gap-1">
            <Ionicons name="star" size={16} color={colors.star} />
            <Text className="font-sans-bold text-label">
              {vendor.rating.toFixed(1)}
            </Text>
            <Text variant="meta">{`(${vendor.reviewCount.toLocaleString("en-NG")})`}</Text>
          </View>
        </View>
        {vendor.address ? (
          <View className="flex-row items-center gap-1.5">
            <Ionicons
              name="location-outline"
              size={16}
              color={colors["muted-foreground"]}
            />
            <Text variant="meta" numberOfLines={1} className="flex-1">
              {vendor.address}
            </Text>
          </View>
        ) : null}
        {vendor.categories.length > 0 ? (
          <Text variant="meta" numberOfLines={1}>
            {vendor.categories.join(" · ")}
          </Text>
        ) : null}
        {eta !== null || vendor.deliveryFee !== null ? (
          <View className="flex-row items-center gap-1.5">
            {eta !== null ? (
              <>
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={colors["muted-foreground"]}
                />
                <Text variant="meta">{eta}</Text>
              </>
            ) : null}
            {eta !== null && vendor.deliveryFee !== null ? (
              <Text variant="meta">·</Text>
            ) : null}
            {vendor.deliveryFee !== null ? (
              <>
                <Ionicons
                  name="bicycle-outline"
                  size={16}
                  color={colors["muted-foreground"]}
                />
                <Text variant="meta">{`${formatNaira(vendor.deliveryFee)} delivery`}</Text>
              </>
            ) : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}
