// Rider (delivery boy) DTOs. Field names follow the real endpoints in
// routes/api.php (`v2/delivery-boy/*`, DeliveryBoyController); fields marked
// "extension" are not sent by the backend yet (see TODO(backend) in api.ts).

import type { HandlingTagKey } from "~/components/ui/handling-tag";

export type DeliveryTab =
  "assigned" | "picked_up" | "on_the_way" | "completed" | "cancelled";

/** `delivery_status` of an order. A new assignment is `pending`. */
export type DeliveryStatus =
  | "pending"
  | "confirmed"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

/** GET /delivery-boy/dashboard-summary/{id} (+ extensions). */
export interface DashboardSummary {
  completed_delivery: number;
  pending_delivery: number;
  total_collection: string;
  total_earning: string;
  cancelled: number;
  on_the_way: number;
  picked: number;
  assigned: number;
  /** extension: earnings of today, "₦6,400". */
  today_earning: string;
  /** extension: cash collected today, "₦12,500". */
  today_collection: string;
  /** extension: yesterday's earnings. */
  yesterday_earning: string;
}

/** What is being carried. Riders handle both; customers and vendors only ever
 * see food. */
export type DeliveryItemType = "food" | "product";

export type DeliverySize = "small" | "medium" | "large";

/** How the carrier must treat the delivery (see `HANDLING_TAGS`). */
export type HandlingTag = HandlingTagKey;

/** One thing in the delivery, "Jollof rice and chicken" x 2. */
export interface DeliveryLine {
  name: string;
  quantity: number;
}

export interface DeliveryItem {
  id: number;
  code: string;
  payment_type: string;
  payment_status: "paid" | "unpaid";
  delivery_status: DeliveryStatus;
  delivery_status_string: string;
  grand_total: string;
  date: string;
  cancel_request: boolean;
  /** extension */
  amount: number;
  pickup_name: string;
  pickup_logo: string | null;
  dropoff_area: string;
  /** "Placed 02 Jan 2026" or "02 Jan 2026". */
  date_label: string;
  /**
   * extension, TODO(backend): what the rider is picking up. Food comes from
   * the vendor (tags set per dish, pre-filled from its category); a product
   * comes from the website seller dashboard.
   */
  item_type: DeliveryItemType;
  /** extension, TODO(backend): number of bags, boxes or containers. */
  package_count: number;
  /** extension, TODO(backend): the tags, most important first or in any order. */
  handling_tags: HandlingTag[];
  /**
   * extension, TODO(backend), optional: a food order that is still being made
   * says when it is ready and how long the rider has once it is, so the card
   * can show "Ready in 6 min, deliver within 20".
   */
  ready_in_minutes?: number | null;
  deliver_within_minutes?: number | null;
}

export interface DeliveryStop {
  name: string;
  address: string;
  phone: string;
  /** Vendor logo for the pickup stop. */
  logo?: string | null;
}

/** GET /delivery-boy/purchase-history-details/{id} (+ extensions). */
export interface DeliveryDetail extends DeliveryItem {
  pickup: DeliveryStop;
  dropoff: DeliveryStop;
  /** Whether the rider collects cash for this order. */
  cash: boolean;
  /** extension, TODO(backend) */
  size: DeliverySize;
  /** extension, TODO(backend): names and quantities. */
  items: DeliveryLine[];
  /** extension, TODO(backend): optional sender note, up to 140 characters. */
  handling_note: string | null;
}

export type DeliveryStatusChange = "picked_up" | "on_the_way" | "delivered";

/** GET /delivery-boy/earning-summary/{id}. */
export interface EarningSummary {
  today_date: string;
  today_earning: string;
  yesterday_date: string;
  yesterday_earning: string;
}

export interface HistoryRow {
  id: number;
  order_id: number;
  order_code: string;
  delivery_status: string;
  earning: string;
  collection: string;
  payment_type: string;
  date: string;
  /** extension: numbers, so the screens can format "₦800". */
  earning_amount: number;
  collection_amount: number;
}
