import { useRouter } from "expo-router";
import { SavedScreen } from "./saved-screen";

// Shown after a successful create. New food items stay hidden from customers until
// admin approval and shop verification, so the copy sets that expectation.
export function ItemSavedScreen() {
  const router = useRouter();

  return (
    <SavedScreen
      message="Your item goes live once it has been approved and your shop is verified. You can check its status on your menu."
      primaryLabel="View menu"
      onPrimary={() => router.dismissTo("/menu")}
      secondaryLabel="Add another food item"
      onSecondary={() => router.replace("/menu/add-food")}
    />
  );
}
