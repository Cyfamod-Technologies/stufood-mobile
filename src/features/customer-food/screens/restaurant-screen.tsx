import { ResponsiveGrid } from "~/components/content-column";
import { useResponsive } from "~/hooks/use-responsive";
import { useState } from "react";
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  View,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ShopLogo } from "~/components/shop-logo";
import { Badge } from "~/components/ui/badge";
import { BackButton } from "~/components/ui/back-button";
import { CartBar } from "~/components/ui/cart-bar";
import { DeliveryPill } from "~/components/ui/delivery-pill";
import { EmptyState } from "~/components/ui/empty-state";
import { Notice } from "~/components/ui/notice";
import { RoundIconButton } from "~/components/ui/round-icon-button";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useCart } from "~/features/customer-cart/hooks";
// DISABLED(plate): "Build your plate" is switched off. To re-enable,
// uncomment these imports and every DISABLED(plate) block below, use the
// commented `plateOffered` instead of `false`, and add `useEffect` (react),
// `router` (expo-router) and the `NativeScrollEvent` / `NativeSyntheticEvent`
// types back.
// import {
//   PlateDraftChip,
//   PlateFab,
// } from "~/features/customer-plate/components/plate-parts";
// import { useDraftStore } from "~/features/customer-plate/draft-store";
// import { isBuildPlateEnabled } from "~/features/customer-plate/flag";
// import { usePlateConfig } from "~/features/customer-plate/hooks";
// import { countItems } from "~/features/customer-plate/utils";
import { usePullToRefresh } from "~/hooks/use-pull-to-refresh";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira, itemsLabel } from "~/lib/utils/format";
import { DishRow } from "../components/dish-row";
import { MODE_LABEL } from "../components/vendor-row";
import { useMenu, useToggleVendorFavourite } from "../hooks";
import { etaLabel } from "../mappers";
import { useFoodNav } from "../navigation";

const COVER = 230;
// Taller cover on tablets, so the wide photo keeps a sane aspect ratio.
const COVER_TABLET = 320;

// Restaurant board: a full-width cover with back, heart and share floating on
// it, the logo tile and name overlapping its edge, rating line and mode
// badges, the delivery pill, underline section tabs, the dishes, and floating
// at the bottom the "Build your plate" button (when the shop offers it) above
// the cart bar. States: loading skeleton, error with Retry, closed.
export function RestaurantScreen() {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const cover = useResponsive().isTablet ? COVER_TABLET : COVER;
  const nav = useFoodNav();
  const { id } = useLocalSearchParams<{ id: string }>();
  const vendorId = Number(id);
  const menu = useMenu(vendorId);
  const pull = usePullToRefresh([menu.refetch]);
  const cart = useCart();
  const favourite = useToggleVendorFavourite();
  // DISABLED(plate):
  // const plate = usePlateConfig(vendorId);
  // const draft = useDraftStore((s) => s.drafts[vendorId]);
  // const hydrateDrafts = useDraftStore((s) => s.hydrate);
  const [section, setSection] = useState<string | null>(null);
  // DISABLED(plate):
  // const [scrolled, setScrolled] = useState(false);
  //
  // useEffect(() => {
  //   void hydrateDrafts();
  // }, [hydrateDrafts]);

  const vendor = menu.data?.vendor;
  const sections = menu.data?.sections ?? [];
  const active = sections.find((s) => s.id === section) ?? sections[0];
  const group = cart.data?.groups.find((g) => g.vendor.id === vendorId);
  const count = group?.items.length ?? 0;
  // DISABLED(plate):
  // const draftCount = countItems(draft?.quantities ?? {});
  // const plateOffered =
  //   isBuildPlateEnabled &&
  //   plate.data?.enabled === true &&
  //   plate.data.items.some((i) => i.available);
  //
  // const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
  //   const next = e.nativeEvent.contentOffset.y > 60;
  //   if (next !== scrolled) setScrolled(next);
  // };
  // const openBuilder = () =>
  //   router.push({
  //     pathname: "/plate/builder",
  //     params: { vendorId: String(vendorId) },
  //   });
  const plateOffered = false;

  const overlay = vendor && (plateOffered || (count > 0 && group)) && (
    <View
      pointerEvents="box-none"
      className="absolute left-5 right-5 gap-3"
      style={{ bottom: Math.max(insets.bottom, 12) + 12 }}
    >
      {/* DISABLED(plate): see the imports above.
      {plateOffered ? (
        <>
          {vendor.isOpen && draftCount > 0 ? (
            <PlateDraftChip count={draftCount} onPress={openBuilder} />
          ) : null}
          <PlateFab
            collapsed={scrolled && count > 0}
            closedLabel={vendor.isOpen ? undefined : vendor.opensLabel}
            onPress={openBuilder}
          />
        </>
      ) : null}
      */}
      {count > 0 && group ? (
        <CartBar
          summary={`${itemsLabel(count)} · ${formatNaira(group.subtotal)}`}
          onPress={nav.openCart}
        />
      ) : null}
    </View>
  );

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1 bg-transparent"
        refreshControl={
          <RefreshControl
            refreshing={pull.refreshing}
            onRefresh={() => void pull.onRefresh()}
          />
        }
        // DISABLED(plate): only the plate button used the scroll position.
        // onScroll={onScroll}
        // scrollEventThrottle={64}
        contentContainerStyle={{
          paddingBottom: plateOffered || count > 0 ? 190 : 32,
        }}
      >
        {menu.isLoading ? (
          <View className="gap-3">
            <Skeleton className="rounded-none" style={{ height: cover }} />
            <View className="gap-3 px-5">
              <Skeleton className="h-7 w-3/5 rounded-md" />
              <Skeleton className="h-4 w-2/5 rounded-md" />
              <Skeleton className="h-14 rounded-pill" />
              {[0, 1, 2].map((i) => (
                <View key={i} className="flex-row gap-3">
                  <Skeleton className="h-20 w-20 rounded-[14px]" />
                  <View className="flex-1 gap-2">
                    <Skeleton className="h-4 w-3/4 rounded-md" />
                    <Skeleton className="h-3 w-full rounded-md" />
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : menu.isError || !vendor ? (
          <View style={{ paddingTop: insets.top + 12 }}>
            <View className="px-5">
              <BackButton />
            </View>
            <EmptyState
              kind="error"
              icon="cloud-offline-outline"
              title="Could not load this menu"
              message="Check your connection and try again."
              actionLabel="Retry"
              onAction={() => void menu.refetch()}
            />
          </View>
        ) : (
          <>
            <View style={{ height: cover }} className="bg-tint-deep">
              {vendor.cover ? (
                <Image
                  source={{ uri: vendor.cover }}
                  resizeMode="cover"
                  style={{
                    width: "100%",
                    height: "100%",
                    opacity: vendor.isOpen ? 1 : 0.55,
                  }}
                />
              ) : null}
              <View
                className="absolute left-5 right-5 flex-row items-center justify-between"
                style={{ top: insets.top + 8 }}
              >
                <BackButton />
                <View className="flex-row gap-2">
                  <RoundIconButton
                    icon={vendor.isFavourite ? "heart" : "heart-outline"}
                    iconColor={
                      vendor.isFavourite ? colors.destructive : undefined
                    }
                    label={
                      vendor.isFavourite
                        ? "Remove from favourites"
                        : "Add to favourites"
                    }
                    onPress={() =>
                      favourite.mutate({
                        id: vendor.id,
                        isFavourite: vendor.isFavourite,
                      })
                    }
                  />
                  <RoundIconButton
                    icon="share-outline"
                    label="Share"
                    onPress={() =>
                      void Share.share({ message: vendor.name }).catch(
                        () => undefined,
                      )
                    }
                  />
                </View>
              </View>
            </View>

            <View className="-mt-[34px] gap-1 px-5">
              <View
                style={SHADOWS.thumb}
                className="h-[68px] w-[68px] items-center justify-center rounded-[20px] border border-card-border bg-card"
              >
                <ShopLogo uri={vendor.logo} name={vendor.name} size={56} />
              </View>
              <Text
                accessibilityRole="header"
                className="mt-2.5 font-sans-bold text-[24px] leading-[30px]"
              >
                {vendor.name}
              </Text>
              {vendor.address || vendor.school ? (
                <View className="flex-row items-center gap-1.5">
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={colors["muted-foreground"]}
                  />
                  <Text variant="meta" numberOfLines={2} className="flex-1">
                    {[vendor.address, vendor.school]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              ) : null}
              <View className="flex-row flex-wrap items-center gap-1.5">
                <Ionicons name="star" size={16} color={colors.star} />
                <Text className="font-sans-bold text-label">
                  {vendor.rating.toFixed(1)}
                </Text>
                <Text variant="meta">{`(${vendor.reviewCount.toLocaleString("en-NG")}) · ${vendor.categories.slice(0, 2).join(" · ")}`}</Text>
                {vendor.modes
                  .filter((m) => m !== "dine_in")
                  .map((m) => (
                    <Badge key={m} label={MODE_LABEL[m]} variant="neutral" />
                  ))}
              </View>
            </View>

            <View className="gap-3 px-5 pt-3">
              {vendor.isOpen ? (
                etaLabel(vendor) !== null || vendor.deliveryFee !== null ? (
                  <DeliveryPill
                    title={
                      etaLabel(vendor)
                        ? `Delivery time: ${etaLabel(vendor)}`
                        : "Delivery"
                    }
                    subtitle={[
                      vendor.deliveryFee !== null
                        ? `Fee ${formatNaira(vendor.deliveryFee)}`
                        : "Fee shown at checkout",
                      vendor.minOrder
                        ? `Min order ${formatNaira(vendor.minOrder)}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  />
                ) : null
              ) : (
                <Notice tone="info" title="Closed right now">
                  {`${vendor.opensLabel ?? "Check back later"}. Browse the menu for later.`}
                </Notice>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 22, paddingHorizontal: 20 }}
              className="mt-3.5 grow-0 border-b border-divider"
            >
              {sections.map((s) => {
                const on = active?.id === s.id;
                return (
                  <Pressable
                    key={s.id}
                    onPress={() => setSection(s.id)}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: on }}
                    className={cn(
                      "min-h-11 justify-center border-b-[3px] pb-0.5",
                      on ? "border-primary" : "border-transparent",
                    )}
                  >
                    <Text
                      className={cn(
                        "text-[15px]",
                        on
                          ? "font-sans-bold"
                          : "font-sans-medium text-muted-foreground",
                      )}
                    >
                      {s.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View className="px-5">
              <ResponsiveGrid gap={20} rowGap={0}>
                {active?.dishes.map((dish) => (
                  <DishRow
                    key={dish.id}
                    dish={dish}
                    closed={!vendor.isOpen}
                    onPress={() => nav.openDish(dish.id)}
                  />
                ))}
              </ResponsiveGrid>
            </View>
          </>
        )}
      </ScrollView>
      {overlay || null}
    </View>
  );
}
