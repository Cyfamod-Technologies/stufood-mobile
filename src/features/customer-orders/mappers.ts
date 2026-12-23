import { money } from "~/features/customer-food/mappers";
import {
  parseNotificationDate,
  shortTimeAgo,
} from "~/features/seller-notifications/utils";
import type {
  AppNotification,
  OrderDetail,
  OrderLine,
  OrderStatus,
  OrderSummary,
  RawNotification,
  RawOrder,
  RawOrderLine,
} from "./types";

const STATUS: Record<string, OrderStatus> = {
  pending: "pending",
  confirmed: "confirmed",
  ready_to_deliver: "ready",
  picked_up: "picked_up",
  on_the_way: "on_the_way",
  delivered: "delivered",
  cancelled: "cancelled",
};

export const orderStatus = (raw: string): OrderStatus =>
  STATUS[raw] ?? STATUS[raw.replace(/\s+/g, "_")] ?? "pending";

export const isFinished = (status: OrderStatus) =>
  status === "delivered" || status === "cancelled";

/** "12-12-2026" (d-m-Y) -> "2026-12-12". */
export function isoFromDmy(value: string): string {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value.trim());
  return match ? `${match[3]}-${match[2]}-${match[1]}` : value;
}

const isCash = (paymentType: string) => /cash/i.test(paymentType);

export function toOrderSummary(
  raw: RawOrder,
  lines: RawOrderLine[] = raw.items ?? [],
): OrderSummary {
  const status = orderStatus(raw.delivery_status);
  return {
    id: raw.id,
    code: raw.code,
    // TODO(backend): the order resource has the shop's name, slug and logo but
    // not its id, so an order cannot open the vendor's menu.
    vendor: { id: 0, name: raw.shop_name, logo: raw.shop_logo || null },
    status,
    itemCount: lines.reduce((n, line) => n + line.quantity, 0),
    total: raw.plane_grand_total ?? money(raw.grand_total),
    placedAt: isoFromDmy(raw.date),
    canRate: status === "delivered" && lines.some((line) => line.reviewable),
    paymentType: isCash(raw.payment_type) ? "cash" : "online",
    etaMinutes: null,
  };
}

const toLine = (line: RawOrderLine): OrderLine => ({
  name: line.product_name,
  variation: line.variation || null,
  quantity: line.quantity,
  lineTotal: money(line.price),
});

export function toOrderDetail(
  raw: RawOrder,
  lines: RawOrderLine[],
): OrderDetail {
  const summary = toOrderSummary(raw, lines);
  const address = raw.shipping_address;
  return {
    ...summary,
    items: lines.map(toLine),
    subtotal: money(raw.subtotal),
    deliveryFee: money(raw.shipping_cost),
    discount: money(raw.coupon_discount),
    paymentStatus: raw.payment_status === "paid" ? "paid" : "unpaid",
    // Food checkout saves "pickup"; older Stuqet orders use "pickup_point".
    mode:
      raw.shipping_type === "pickup" || raw.shipping_type === "pickup_point"
        ? "pickup"
        : "delivery",
    address:
      [address?.address, address?.city].filter(Boolean).join(", ") || null,
    rated:
      summary.status === "delivered" &&
      lines.length > 0 &&
      lines.every((line) => line.reviewed),
  };
}

const KIND: Record<string, AppNotification["kind"]> = {
  confirmed: "confirmed",
  picked_up: "on_the_way",
  on_the_way: "on_the_way",
  delivered: "delivered",
  cancelled: "cancelled",
};

/** GET /all-notification row. TODO(backend): no documented payload per type. */
export function toNotification(raw: RawNotification): AppNotification {
  const status = raw.data?.status ?? "";
  const text = raw.notification_text ?? "";
  return {
    id: raw.id,
    title: text.split(/[.!]/)[0] || "Update",
    body: text,
    ago: shortTimeAgo(parseNotificationDate(raw.date)),
    unread: raw.read_at === null,
    kind: KIND[status] ?? "info",
    orderId: typeof raw.data?.order_id === "number" ? raw.data.order_id : null,
    vendorLogo: raw.image || null,
  };
}
