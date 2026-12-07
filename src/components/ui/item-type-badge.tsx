import { Badge } from "~/components/ui/badge";

export type DeliveryItemKind = "food" | "product";

// What a rider is picking up: Food (brand tint, utensils) or a website Product
// (outlined, box). The customer and vendor apps are food only and never show
// this; it exists for the rider mode.
export function ItemTypeBadge({ type }: { type: DeliveryItemKind }) {
  return type === "food" ? (
    <Badge label="Food" variant="default" icon="restaurant-outline" />
  ) : (
    <Badge label="Product" variant="outline" icon="cube-outline" />
  );
}
