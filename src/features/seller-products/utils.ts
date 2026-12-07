import type { HandlingTagKey } from "~/components/ui/handling-tag";
import { DAYS, LOW_STOCK_THRESHOLD } from "./constants";
import { normaliseNumber } from "./schemas";
import type { FoodFormValues } from "./schemas";
import type {
  CategoryNode,
  CategoryOption,
  CreateProductPayload,
  FoodMeta,
  SellerProduct,
} from "./types";

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------

const INDENT = "    ";

/** Flattens the category tree depth-first; children are indented by depth. */
export function flattenCategories(
  nodes: CategoryNode[],
  depth = 0,
): CategoryOption[] {
  return nodes.flatMap((node) => [
    {
      id: node.id,
      name: node.name,
      depth,
      label: `${INDENT.repeat(depth)}${depth > 0 ? "↳ " : ""}${node.name}`,
    },
    ...(node.child?.length ? flattenCategories(node.child, depth + 1) : []),
  ]);
}

// ---------------------------------------------------------------------------
// List row display
// ---------------------------------------------------------------------------

/** "₦3,000.00" -> "₦3,000" (whole amounts drop the .00; others stay as given). */
export function formatListPrice(price: string): string {
  return price.replace(/\.00$/, "");
}

export function foodMetaOf(product: SellerProduct): FoodMeta | null {
  const meta = product.food_meta;
  return meta && !Array.isArray(meta) ? meta : null;
}

export type BadgeTone = "outline" | "warning" | "destructive" | "success";

export interface RowBadge {
  label: string;
  tone: BadgeTone;
}

/** Food is sold out by the manual switch, by status, or by limited stock at 0. */
export function isFoodSoldOut(product: SellerProduct): boolean {
  const meta = foodMetaOf(product);
  return (
    meta?.manual_override === "sold_out" ||
    product.food_availability?.status === "sold_out" ||
    (meta?.stock_mode !== "unlimited" && product.current_stock <= 0)
  );
}

function stockBadge(stock: number, emptyLabel: string): RowBadge {
  if (stock <= 0) return { label: emptyLabel, tone: "destructive" };
  if (stock <= LOW_STOCK_THRESHOLD) {
    return { label: `${stock} left`, tone: "warning" };
  }
  return { label: `${stock} in stock`, tone: "outline" };
}

/** The badge next to the price. Admin approval wins when it is known. */
export function rowBadge(product: SellerProduct): RowBadge {
  if (product.approved === false) {
    return { label: "Awaiting approval", tone: "warning" };
  }
  const meta = foodMetaOf(product);
  if (meta?.manual_override === "sold_out") {
    return { label: "Sold out", tone: "destructive" };
  }
  if (meta?.stock_mode === "unlimited") {
    return { label: "Unlimited", tone: "success" };
  }
  return stockBadge(product.current_stock, "Sold out");
}

/** "Scheduled, 12:00 to 15:00" / "Always available" (food rows only). */
export function availabilityLine(product: SellerProduct): string {
  const meta = foodMetaOf(product);
  if (meta?.availability_mode !== "scheduled") return "Always available";
  const slot = meta.time_slots?.[0];
  return slot?.start && slot.end
    ? `Scheduled, ${slot.start} to ${slot.end}`
    : "Scheduled";
}

// ---------------------------------------------------------------------------
// Client-side list filters
// TODO(backend): replace with server params (`published`, `featured`,
// `availability`) once the list endpoint supports them. Until then these only
// filter the pages loaded so far, so counts and results are partial.
// ---------------------------------------------------------------------------

export type FoodFilter = "all" | "always" | "scheduled" | "sold_out";

export const FOOD_FILTERS: { value: FoodFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "always", label: "Always available" },
  { value: "scheduled", label: "Scheduled" },
  { value: "sold_out", label: "Sold out" },
];

export function matchesFoodFilter(
  product: SellerProduct,
  filter: FoodFilter,
): boolean {
  switch (filter) {
    case "always":
      return foodMetaOf(product)?.availability_mode !== "scheduled";
    case "scheduled":
      return foodMetaOf(product)?.availability_mode === "scheduled";
    case "sold_out":
      return isFoodSoldOut(product);
    default:
      return true;
  }
}

/** "24 food items" once the total is known. */
export function menuSummary(food: number | undefined): string | undefined {
  if (food === undefined) return undefined;
  return `${food} ${food === 1 ? "food item" : "food items"}`;
}

// ---------------------------------------------------------------------------
// Form helpers
// ---------------------------------------------------------------------------

/** Formats typing as 24-hour "HH:mm" ("1230" -> "12:30"). */
export function formatTimeInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2
    ? `${digits.slice(0, 2)}:${digits.slice(2)}`
    : digits;
}

// ---------------------------------------------------------------------------
// Handling tags
// ---------------------------------------------------------------------------

/**
 * Handling tags a food item starts with, from its category name: soups and
 * stews travel hot, liquid and upright; drinks liquid and upright; snacks and
 * pastries need none; everything else is hot food. The vendor can change them.
 */
export function defaultHandlingTags(categoryName: string): HandlingTagKey[] {
  const name = categoryName.toLowerCase();
  if (/(soup|stew|sauce|pepper|broth)/.test(name)) {
    return ["hot", "liquid", "upright"];
  }
  if (
    /(drink|juice|smoothie|beverage|zobo|water|shake|tea|coffee)/.test(name)
  ) {
    return ["liquid", "upright"];
  }
  if (/(snack|pastry|pastries|bread|cake|cookie|biscuit|dessert)/.test(name)) {
    return [];
  }
  return ["hot"];
}

// ---------------------------------------------------------------------------
// Create payloads
// ---------------------------------------------------------------------------

function photoFields(photoIds: number[]) {
  return photoIds.length > 0
    ? { photos: photoIds.join(","), thumbnail_img: String(photoIds[0]) }
    : {};
}

export function buildFoodPayload(
  values: FoodFormValues,
  photoIds: number[],
): CreateProductPayload {
  const categoryId = Number(values.category_id);
  const scheduled = values.availability_mode === "scheduled";
  const limited = values.stock_mode === "limited";

  return {
    listing_type: "food",
    name: values.name.trim(),
    category_ids: [categoryId],
    category_id: categoryId,
    unit_price: Number(normaliseNumber(values.unit_price)),
    unit: values.unit.trim(),
    // Unlimited: omit it, the server stores the 999999 sentinel.
    ...(limited ? { current_stock: Number(values.current_stock) } : {}),
    ...photoFields(photoIds),
    tags: ["[]"],
    button: "publish",
    food_meta: {
      short_description: values.short_description.trim(),
      delivery_options: values.delivery_options,
      prep_time_value: Number(values.prep_time_value),
      prep_time_unit: values.prep_time_unit,
      stock_mode: values.stock_mode,
      availability_mode: values.availability_mode,
      ...(scheduled
        ? {
            available_days: DAYS.map((d) => d.value).filter((d) =>
              values.available_days.includes(d),
            ),
            time_slots: [{ start: values.time_from, end: values.time_to }],
          }
        : {}),
      // Without these flags the schedule and zero stock have no visible effect.
      auto_time_based: scheduled,
      auto_stock_based: limited,
      manual_override: values.sold_out ? "sold_out" : "auto",
      handling_tags: values.handling_tags,
    },
  };
}
