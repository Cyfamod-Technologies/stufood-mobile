import { useRouter } from "expo-router";
import { SectionHeader } from "~/components/ui/section-header";
import type { ShopInfo } from "~/features/seller-shop/types";
import { HOME_LINKS } from "../constants";
import { AttentionList } from "./attention-list";
import { CounterTiles } from "./counter-tiles";
import { HomeHeader } from "./home-header";
import { QuickActions } from "./quick-actions";
import { SalesHero } from "./sales-hero";

interface LayoutProps {
  shop: ShopInfo;
}

// The one Home of the vendor app (every shop is a food shop): sales summary,
// order counters, what needs attention and food quick actions.
export function FoodHome({ shop }: LayoutProps) {
  const router = useRouter();

  return (
    <>
      <HomeHeader shop={shop} />
      <SalesHero allTimeSales={shop.sales} />
      <CounterTiles delivered={shop.orders} />
      <AttentionList shop={shop} />
      <SectionHeader title="Quick actions" />
      <QuickActions
        actions={[
          {
            label: "Add new food",
            icon: "add",
            onPress: () =>
              router.push({
                pathname: "/menu/add-food",
                params: { from: "home" },
              }),
          },
          {
            label: "Manage menu",
            icon: "restaurant-outline",
            onPress: () => router.navigate(HOME_LINKS.menu),
          },
          {
            label: "Track orders",
            icon: "receipt-outline",
            onPress: () => router.navigate(HOME_LINKS.orders),
          },
          {
            label: "Shop settings",
            icon: "storefront-outline",
            onPress: () => router.push(HOME_LINKS.shopSettings),
          },
        ]}
      />
    </>
  );
}
