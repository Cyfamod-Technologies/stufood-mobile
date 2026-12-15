import { useRouter } from "expo-router";
import { useShopInfo } from "~/features/seller-shop/hooks";
import { useMenuItems } from "../hooks";
import { SavedScreen } from "./saved-screen";

/**
 * What still stands between the new dish and customers. Admin approval only
 * applies when the backend's `product_approve_by_admin` setting is on: the
 * backend then saves new dishes with `approved: false`. The setting itself is
 * not readable from the app (it is not a public business setting), so the
 * newest dish's flag stands in for it. Customers only see verified shops.
 */
function savedMessage(
  needsApproval: boolean,
  shopVerified: boolean | undefined,
): string {
  const needsVerification = shopVerified === false;
  if (needsApproval && needsVerification) {
    return "Your dish goes live once it has been approved and your shop is verified. You can check its status on your menu.";
  }
  if (needsApproval) {
    return "Your dish goes live once the Stufood team approves it. You can check its status on your menu.";
  }
  if (needsVerification) {
    return "Your dish goes live once your shop is verified. You can check its status on your menu.";
  }
  return "Your dish is live on your menu. Customers can order it now.";
}

// Shown after a successful create. The list is refetched after the save and
// is newest first, so its first item is the dish just created.
export function ItemSavedScreen() {
  const router = useRouter();
  const menu = useMenuItems("");
  const shop = useShopInfo();
  const newest = menu.data?.pages[0]?.data[0];

  return (
    <SavedScreen
      message={savedMessage(newest?.approved === false, shop.data?.verified)}
      primaryLabel="Add another"
      onPrimary={() => router.replace("/menu/add-food")}
      secondaryLabel="View menu"
      onSecondary={() => router.dismissTo("/menu")}
    />
  );
}
