import type { DeliveryStatus } from "~/features/seller-orders/types";
import { daysAgo, ymd } from "../format";
import type { DemoListing, DemoOrder, DemoOrderItem } from "../types";

type Line = [name: string, quantity: number, variation?: string];

/** [customer index, days ago, hour, minute, lines, delivery, paid, payment type, shipping] */
type Seed = [
  customer: number,
  days: number,
  hour: number,
  minute: number,
  lines: Line[],
  delivery: DeliveryStatus,
  paid: boolean,
  paymentType: string,
  shipping?: number,
];

const CUSTOMER_IDS = [9001, 9002, 9003, 9004, 9005];

const COD = "cash_on_delivery";
const CARD = "paystack";
const BANK = "manual_payment_2";

const SEEDS: Seed[] = [
  [
    0,
    0,
    12,
    10,
    [
      ["Jollof rice and chicken", 2],
      ["Strawberry smoothie", 1],
    ],
    "pending",
    false,
    COD,
    500,
  ],
  [1, 0, 11, 30, [["Chicken suya", 3]], "confirmed", true, CARD, 500],
  [2, 0, 9, 55, [["Chicken shawarma", 1]], "picked_up", true, CARD, 500],
  [
    3,
    1,
    19,
    20,
    [["Jollof rice, family tray", 1]],
    "on_the_way",
    true,
    CARD,
    1000,
  ],
  [4, 1, 13, 5, [["Pounded yam and egusi", 1]], "delivered", true, CARD, 500],
  [0, 2, 20, 15, [["Fried rice and plantain", 2]], "delivered", true, COD, 500],
  [
    2,
    3,
    12,
    40,
    [
      ["Meat pie", 4],
      ["Puff puff (10 pieces)", 1],
    ],
    "delivered",
    true,
    CARD,
    500,
  ],
  [1, 3, 18, 0, [["Beef suya, large", 1]], "cancelled", false, COD, 500],
  [3, 4, 14, 22, [["Chicken pie", 3]], "delivered", true, CARD, 500],
  [4, 5, 11, 11, [["Mango smoothie", 2]], "delivered", true, CARD, 500],
  [0, 6, 19, 45, [["Jollof rice and chicken", 1]], "delivered", true, COD, 500],
  [2, 9, 13, 30, [["Chicken shawarma", 2]], "delivered", true, BANK, 500],
];

/** Order total, shared by the list and detail endpoints. */
export function orderSubtotal(order: DemoOrder): number {
  return order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
}

export function orderTotal(order: DemoOrder): number {
  return orderSubtotal(order) + order.shipping + order.tax - order.coupon;
}

/** The shop's orders, oldest first, priced from its menu. */
export function buildOrders(now: Date, listings: DemoListing[]): DemoOrder[] {
  const seeds = [...SEEDS].reverse();
  return seeds.map(
    (
      [
        customer,
        days,
        hour,
        minute,
        lines,
        delivery,
        paid,
        paymentType,
        shipping,
      ],
      index,
    ) => {
      const id = 5000 + index + 1;
      const createdAt = daysAgo(now, days, hour, minute);
      const items = lines.map(([name, quantity, variation]): DemoOrderItem => ({
        name,
        quantity,
        variation: variation ?? null,
        unitPrice: listings.find((l) => l.name === name)?.unitPrice ?? 1000,
      }));
      return {
        id,
        code: `${ymd(createdAt)}-${String(12345000 + id * 37).padStart(8, "0")}`,
        createdAt,
        customerId: CUSTOMER_IDS[customer],
        items,
        deliveryStatus: delivery,
        paymentStatus: paid ? "paid" : "unpaid",
        paymentType,
        shipping: shipping ?? 0,
        tax: 0,
        coupon: 0,
      };
    },
  );
}

export const PAYMENT_LABELS: Record<string, string> = {
  cash_on_delivery: "Cash On Delivery",
  paystack: "Paystack",
  manual_payment_2: "Bank Transfer",
};
