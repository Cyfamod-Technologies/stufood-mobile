import { useLocalSearchParams } from "expo-router";
import { AddFoodScreen } from "~/features/seller-products/components/add-food-screen";

// `/menu/add-food` adds a dish; `/menu/add-food?id=<product id>` edits one.
// `from=home` marks the Home quick action, so Back returns to Home.
export default function AddFoodRoute() {
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const productId = id && /^\d+$/.test(id) ? Number(id) : null;
  return (
    <AddFoodScreen
      key={productId ?? "new"}
      productId={productId}
      fromHome={from === "home"}
    />
  );
}
