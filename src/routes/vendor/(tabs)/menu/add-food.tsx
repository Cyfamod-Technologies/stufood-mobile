import { useLocalSearchParams } from "expo-router";
import { AddFoodScreen } from "~/features/seller-products/components/add-food-screen";

// `/menu/add-food` adds a dish; `/menu/add-food?id=<product id>` edits one.
export default function AddFoodRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const productId = id && /^\d+$/.test(id) ? Number(id) : null;
  return <AddFoodScreen key={productId ?? "new"} productId={productId} />;
}
