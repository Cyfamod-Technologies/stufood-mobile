import type {
  DeclineReasonKey,
  PlateCategoryKey,
  PlateMode,
  PlateRequestStatus,
} from "./types";

/** The vendor has 10 minutes to answer, the customer 10 to pay. */
export const RESPOND_WINDOW_SECONDS = 10 * 60;
export const PAY_WINDOW_SECONDS = 10 * 60;
/** The countdown turns amber at or below this many seconds. */
export const WARN_SECONDS = 60;

export const OTHER_REASON_MAX = 140;

/** One reason list for declining a plate and for cancelling any order. */
export const DECLINE_REASONS: { key: DeclineReasonKey; label: string }[] = [
  { key: "item_unavailable", label: "Item not available" },
  { key: "too_busy", label: "Shop is too busy" },
  { key: "closing_soon", label: "Closing soon or closed" },
  { key: "cannot_deliver", label: "Can't deliver to that area" },
  { key: "combination", label: "Combination not possible" },
  { key: "other", label: "Other" },
];

export const PLATE_CATEGORIES: { key: PlateCategoryKey; label: string }[] = [
  { key: "base", label: "Base" },
  { key: "stew", label: "Stew or soup" },
  { key: "protein", label: "Protein" },
  { key: "sides", label: "Sides" },
  { key: "drinks", label: "Drinks" },
];

export const PLATE_MODE_LABELS: Record<PlateMode, string> = {
  delivery: "Delivery",
  pickup: "Pickup",
  dine_in: "Dine-in",
};

export const REQUEST_STATUS_LABELS: Record<PlateRequestStatus, string> = {
  awaiting_vendor: "Needs response",
  awaiting_payment: "Awaiting payment",
  confirmed: "Confirmed",
  declined: "Declined",
  expired: "Expired",
  payment_expired: "Payment expired",
  cancelled: "Cancelled",
};

export const MIN_ITEMS_RANGE = { min: 1, max: 10 } as const;
export const MAX_QUANTITY_RANGE = { min: 1, max: 20 } as const;
