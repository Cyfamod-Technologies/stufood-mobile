import { Badge } from "~/components/ui/badge";
import { ITEM_TYPE_LABEL } from "../constants";
import type { DeliveryItemType } from "../types";

// Food is the brand tint, a product the neutral grey, so the two read apart at
// a glance on a list.
export function ItemTypeBadge({ type }: { type: DeliveryItemType }) {
  return (
    <Badge
      label={ITEM_TYPE_LABEL[type]}
      variant={type === "food" ? "default" : "neutral"}
    />
  );
}
