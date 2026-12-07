import { formatNaira } from "~/lib/utils/format";
import type {
  PlateConfig,
  PlateItem,
  PlateLine,
  PlateRequest,
  PlateStatus,
} from "./types";

/** The vendor's response window and the customer's payment window. */
export const PLATE_WINDOW_SECONDS = 10 * 60;

/** Quantities keyed by item id, as the builder and the draft hold them. */
export type Quantities = Record<number, number>;

export function countItems(quantities: Quantities): number {
  return Object.values(quantities).reduce((sum, q) => sum + q, 0);
}

export function plateTotal(quantities: Quantities, items: PlateItem[]): number {
  return items.reduce(
    (sum, item) => sum + item.price * (quantities[item.id] ?? 0),
    0,
  );
}

export function plateLines(
  quantities: Quantities,
  items: PlateItem[],
): PlateLine[] {
  return items
    .filter((item) => (quantities[item.id] ?? 0) > 0)
    .map((item) => ({
      itemId: item.id,
      name: item.name,
      portion: item.portion,
      unitPrice: item.price,
      quantity: quantities[item.id] ?? 0,
      category: item.category,
    }));
}

export interface PlateCheck {
  ok: boolean;
  /** One line per problem, in the voice of the screen ("Add a base..."). */
  problems: string[];
  /** Picked items that are sold out or no longer sold. */
  unavailableIds: number[];
}

// Checks a plate against the shop's rules (at least one item, the required
// categories, the minimum item count) and against availability. The same check
// runs while building and again on "Send to vendor".
export function checkPlate(
  config: PlateConfig,
  quantities: Quantities,
): PlateCheck {
  const picked = config.items.filter((i) => (quantities[i.id] ?? 0) > 0);
  const unavailableIds = picked.filter((i) => !i.available).map((i) => i.id);
  const problems: string[] = [];

  for (const id of unavailableIds) {
    const item = config.items.find((i) => i.id === id);
    if (item) problems.push(`${item.name} is no longer available.`);
  }
  if (picked.length === 0) problems.push("Add at least one item.");
  for (const category of config.rules.requiredCategories) {
    if (!picked.some((i) => i.category === category)) {
      problems.push(`Add ${category.toLowerCase()} to continue.`);
    }
  }
  if (countItems(quantities) < config.rules.minItems && picked.length > 0) {
    problems.push(`Add at least ${config.rules.minItems} items.`);
  }
  return { ok: problems.length === 0, problems, unavailableIds };
}

export const isTerminal = (status: PlateStatus): boolean =>
  status === "confirmed" ||
  status === "declined" ||
  status === "expired" ||
  status === "payment_expired" ||
  status === "cancelled";

/**
 * The status a request has at `now`: a request nobody answered in time is
 * `expired`, an accepted one nobody paid for is `payment_expired`. The server
 * is the source of truth (it runs the job that expires them); the screens use
 * this so a countdown that reaches 0:00 changes the screen at once.
 */
export function resolveStatus(
  request: PlateRequest,
  now: number = Date.now(),
): PlateStatus {
  if (request.status === "awaiting_vendor" && now >= request.respondBy) {
    return "expired";
  }
  if (
    request.status === "awaiting_payment" &&
    request.payBy !== null &&
    now >= request.payBy
  ) {
    return "payment_expired";
  }
  return request.status;
}

export const STATUS_LABEL: Record<PlateStatus, string> = {
  awaiting_vendor: "Awaiting vendor",
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  declined: "Declined",
  expired: "Expired",
  payment_expired: "Payment expired",
  cancelled: "Cancelled",
};

export const STATUS_VARIANT: Record<
  PlateStatus,
  "neutral" | "warning" | "success" | "destructive"
> = {
  awaiting_vendor: "neutral",
  awaiting_payment: "warning",
  confirmed: "success",
  declined: "destructive",
  expired: "neutral",
  payment_expired: "neutral",
  cancelled: "neutral",
};

/** "3 items · ₦4,200". */
export function plateSummary(request: PlateRequest): string {
  const count = request.lines.reduce((s, l) => s + l.quantity, 0);
  return `${count} ${count === 1 ? "item" : "items"} · ${formatNaira(request.subtotal)}`;
}

/** "Jollof rice · 2 scoops": the quantity in the item's own portion word. */
export function lineLabel(line: PlateLine): string {
  const unit = line.portion.replace(/^1\s+/, "");
  const noun = line.quantity === 1 ? unit : `${unit}s`;
  return `${line.name} · ${line.quantity} ${noun}`;
}
