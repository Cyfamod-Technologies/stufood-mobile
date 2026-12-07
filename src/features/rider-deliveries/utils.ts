import type { VehicleKind } from "~/features/rider-account/types";
import { HANDLING_PRIORITY, HANDLING_TAGS, SIZE_LABEL } from "./constants";
import type {
  DeliveryDetail,
  DeliveryItem,
  DeliveryItemType,
  DeliveryLine,
  HandlingTag,
} from "./types";

/** The `count` most important tags, in priority order. */
export function topHandlingTags(tags: HandlingTag[], count = 2): HandlingTag[] {
  return HANDLING_PRIORITY.filter((tag) => tags.includes(tag)).slice(0, count);
}

/** Every tag in priority order (the detail card lists them all). */
export function sortHandlingTags(tags: HandlingTag[]): HandlingTag[] {
  return topHandlingTags(tags, HANDLING_PRIORITY.length);
}

/** "1 bag", "2 bags", "1 box", "3 boxes" (a food order is bags, a product a box). */
export function packageLabel(type: DeliveryItemType, count: number): string {
  if (type === "food") return `${count} bag${count === 1 ? "" : "s"}`;
  return `${count} ${count === 1 ? "box" : "boxes"}`;
}

const LIQUID_WORDS =
  /soup|stew|drink|juice|zobo|water|smoothie|chapman|pap|tea/i;

// Until the backend sends handling tags, food falls back to Hot, and soup or
// drinks add Liquid and Keep upright. Products get no default tags: the seller
// must set them, so none are invented.
export function defaultHandlingTags(
  type: DeliveryItemType,
  names: string[] = [],
): HandlingTag[] {
  if (type !== "food") return [];
  const tags: HandlingTag[] = ["hot"];
  if (names.some((name) => LIQUID_WORDS.test(name))) {
    tags.push("liquid", "upright");
  }
  return tags;
}

/** Fills the item-type, package-count and tag fields an older backend omits. */
export function withItemDefaults<T extends DeliveryItem>(raw: T): T {
  const item_type = raw.item_type ?? "food";
  const tags = raw.handling_tags;
  return {
    ...raw,
    item_type,
    package_count: raw.package_count > 0 ? raw.package_count : 1,
    handling_tags:
      Array.isArray(tags) && tags.length > 0
        ? tags
        : defaultHandlingTags(item_type),
  };
}

/** The same for a detail, which also knows the item names (for Liquid) and size. */
export function withDetailDefaults(raw: DeliveryDetail): DeliveryDetail {
  const base = withItemDefaults(raw);
  const items: DeliveryLine[] = Array.isArray(raw.items) ? raw.items : [];
  const names = items.map((line) => line.name);
  return {
    ...base,
    size: raw.size ?? "medium",
    items,
    handling_note: raw.handling_note ?? null,
    handling_tags:
      Array.isArray(raw.handling_tags) && raw.handling_tags.length > 0
        ? raw.handling_tags
        : defaultHandlingTags(base.item_type, names),
  };
}

/** Food first (time sensitive), then products; the order inside each is kept. */
export function foodFirst<T extends { item_type: DeliveryItemType }>(
  items: T[],
): T[] {
  return [
    ...items.filter((i) => i.item_type === "food"),
    ...items.filter((i) => i.item_type !== "food"),
  ];
}

/** "Ready in 6 min, deliver within 20" for a food order that has the timings. */
export function timingLabel(item: DeliveryItem): string | null {
  if (item.item_type !== "food") return null;
  const ready = item.ready_in_minutes;
  const within = item.deliver_within_minutes;
  if (within == null) return null;
  return ready && ready > 0
    ? `Ready in ${ready} min, deliver within ${within}`
    : `Deliver within ${within} min`;
}

/**
 * A warning when the delivery is large, heavy or bulky and the rider is on a
 * bicycle or on foot ("Large and heavy. Your vehicle is Bicycle."); null when
 * it should fit. A motorbike is never warned.
 */
export function vehicleFitWarning(
  delivery: Pick<DeliveryDetail, "size" | "handling_tags">,
  vehicle: VehicleKind | undefined,
): string | null {
  if (!vehicle || vehicle === "motorbike") return null;
  const reasons: string[] = [];
  if (delivery.size === "large") reasons.push(SIZE_LABEL.large);
  if (delivery.handling_tags.includes("heavy")) {
    reasons.push(HANDLING_TAGS.heavy.label);
  }
  if (delivery.handling_tags.includes("bulky")) {
    reasons.push(HANDLING_TAGS.bulky.label);
  }
  if (reasons.length === 0) return null;
  const text = reasons
    .map((r, i) => (i === 0 ? r : r.toLowerCase()))
    .join(" and ");
  return `${text}. Your vehicle is ${vehicle === "foot" ? "on foot" : "a bicycle"}.`;
}

/** Title and subtitle of the new-assignment alert on Home. */
export function assignmentCopy(item: DeliveryItem): {
  title: string;
  subtitle: string;
} {
  const kind = item.item_type === "food" ? "Food" : "Product";
  const top = topHandlingTags(item.handling_tags, 1)[0];
  const parts = [
    "New delivery",
    kind,
    ...(top ? [HANDLING_TAGS[top].label] : []),
    packageLabel(item.item_type, item.package_count),
  ];
  return {
    title: parts.join(" · "),
    subtitle: `${item.pickup_name} → ${item.dropoff_area}`,
  };
}
