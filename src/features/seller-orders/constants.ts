import type { CancelReasonKey, DeliveryStatus, PaymentStatus } from "./types";

export const ORDERS_PER_PAGE = 10;

export const CANCEL_NOTE_MAX = 140;

/** The reasons offered when a vendor cancels an order. */
export const CANCEL_REASONS: { key: CancelReasonKey; label: string }[] = [
  { key: "item_unavailable", label: "Item not available" },
  { key: "too_busy", label: "Shop is too busy" },
  { key: "closing_soon", label: "Closing soon or closed" },
  { key: "cannot_deliver", label: "Can't deliver to that area" },
  { key: "combination", label: "Combination not possible" },
  { key: "other", label: "Other" },
];

export const DELIVERY_LABELS: Record<DeliveryStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  ready_to_deliver: "Ready",
  picked_up: "Picked up",
  on_the_way: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

/** Order of the stepper on the detail screen (cancelled is shown separately). */
export const DELIVERY_STEPS: DeliveryStatus[] = [
  "pending",
  "confirmed",
  "ready_to_deliver",
  "picked_up",
  "on_the_way",
  "delivered",
];

/** Options of the status sheet (the last one cancels the order). */
export const STATUS_OPTIONS: { value: DeliveryStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "ready_to_deliver", label: "Ready for pickup" },
  { value: "picked_up", label: "Picked up" },
  { value: "on_the_way", label: "On the way" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancel order" },
];

/**
 * The only moves the backend accepts for a food order (Seller OrderController
 * status graph): one step forward, or cancel while the order is open.
 */
export const NEXT_STATUS: Partial<Record<DeliveryStatus, DeliveryStatus>> = {
  pending: "confirmed",
  confirmed: "ready_to_deliver",
  ready_to_deliver: "picked_up",
  picked_up: "on_the_way",
  on_the_way: "delivered",
};

/** Chips of the orders list. "" means no delivery_status filter. */
export const DELIVERY_FILTERS: { value: DeliveryStatus | ""; label: string }[] =
  [
    { value: "", label: "All" },
    { value: "pending", label: "Pending" },
    { value: "confirmed", label: "Confirmed" },
    { value: "ready_to_deliver", label: "Ready" },
    { value: "picked_up", label: "Picked up" },
    { value: "on_the_way", label: "On the way" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

export const PAYMENT_FILTERS: { value: PaymentStatus | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
];
