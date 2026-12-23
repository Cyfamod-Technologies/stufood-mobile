import { axiosPrivate } from "~/lib/config/axios";
import { isDemoMode } from "~/demo/flag";
import type { Cart } from "~/features/customer-cart/types";
import type { RawPage } from "~/features/customer-food/types";
import {
  isFinished,
  orderStatus,
  toNotification,
  toOrderDetail,
  toOrderSummary,
} from "./mappers";
import type {
  AppNotification,
  ChatThread,
  OrderDetail,
  OrderSummary,
  RawNotification,
  RawOrder,
  RawOrderLine,
  ReviewInput,
  TrackStep,
  Tracking,
} from "./types";

// Two sources, one seam (see docs/customer-api-integration.md):
// - Demo mode answers the proposed food order routes (TODO(backend)):
//     GET  /food/orders?tab, /food/orders/{id}, /food/orders/{id}/tracking
//     GET/POST /food/orders/{id}/messages
//     POST /food/orders/{id}/review, /food/orders/{id}/reorder
//     GET  /food/notifications, POST /food/notifications/read
// - The real API: purchase-history(-details/-items), re-order, reviews/submit,
//   all-notification and notifications/mark-as-read. Tracking is built from
//   the order status only (no rider or map feed). Order chat uses
//   GET/POST /orders/{id}/messages (OrderInteractionController), which writes
//   the conversation the vendor reads in seller Messages.

/** purchase-history pages (5 orders each) read for the Orders tab. */
const HISTORY_PAGES = 4;

async function history(pages: number): Promise<RawOrder[]> {
  const rows: RawOrder[] = [];
  for (let page = 1; page <= pages; page += 1) {
    const { data } = await axiosPrivate.get<RawPage<RawOrder>>(
      "/purchase-history",
      { params: { page } },
    );
    rows.push(...data.data);
    if (page >= (data.meta?.last_page ?? page)) break;
  }
  return rows;
}

async function orderWithLines(id: number) {
  const [order, lines] = await Promise.all([
    axiosPrivate.get<{ data: RawOrder[] }>(`/purchase-history-details/${id}`),
    axiosPrivate.get<{ data: RawOrderLine[] }>(`/purchase-history-items/${id}`),
  ]);
  const raw = order.data.data[0];
  if (!raw) throw new Error("This order could not be found.");
  return { raw, lines: lines.data.data };
}

const STEPS: { key: TrackStep["key"]; title: string }[] = [
  { key: "confirmed", title: "Order confirmed" },
  { key: "ready", title: "Ready for pickup" },
  { key: "picked_up", title: "Picked up" },
  { key: "on_the_way", title: "On the way" },
  { key: "delivered", title: "Delivered" },
];
const STEP_RANK: Record<string, number> = {
  pending: -1,
  confirmed: 0,
  preparing: 0,
  ready: 1,
  picked_up: 2,
  on_the_way: 3,
  delivered: 4,
  cancelled: -1,
};

const real = {
  list: async (tab: "active" | "past"): Promise<OrderSummary[]> =>
    (await history(HISTORY_PAGES))
      .map((raw) => toOrderSummary(raw))
      .filter((order) =>
        tab === "past" ? isFinished(order.status) : !isFinished(order.status),
      ),

  /** Newest orders first (used after placing one). */
  recent: async (): Promise<OrderSummary[]> =>
    (await history(1)).map((raw) => toOrderSummary(raw)),

  detail: async (id: number): Promise<OrderDetail> => {
    const { raw, lines } = await orderWithLines(id);
    return toOrderDetail(raw, lines);
  },

  // Status-only tracking: steps from `delivery_status`; no rider, ETA or map
  // (TODO(backend): rider assignment and location feed).
  tracking: async (id: number): Promise<Tracking> => {
    const { raw, lines } = await orderWithLines(id);
    const order = toOrderSummary(raw, lines);
    const rank = STEP_RANK[orderStatus(raw.delivery_status)] ?? -1;
    const home = { x: 0.8, y: 0.8 };
    return {
      order,
      steps: STEPS.map((step, index) => ({
        key: step.key,
        title: step.title,
        subtitle: null,
        state:
          index < rank || (index === rank && order.status === "delivered")
            ? "done"
            : index === rank
              ? "current"
              : "todo",
      })),
      rider: null,
      etaMinutes: null,
      riderPosition: null,
      vendorPosition: { x: 0.2, y: 0.2 },
      homePosition: home,
      route: [],
      mapImage: null,
      finished: isFinished(order.status),
      itemsLabel: lines
        .map((line) => `${line.quantity}x ${line.product_name}`)
        .join(", "),
    };
  },

  thread: async (id: number): Promise<ChatThread> =>
    (await axiosPrivate.get<ChatThread>(`/orders/${id}/messages`)).data,

  sendMessage: async (id: number, text: string): Promise<void> => {
    await axiosPrivate.post(`/orders/${id}/messages`, { text });
  },

  // POST /reviews/submit is per product: every reviewable line of the order
  // gets the same rating and comment.
  review: async (input: ReviewInput): Promise<void> => {
    const { data } = await axiosPrivate.get<{ data: RawOrderLine[] }>(
      `/purchase-history-items/${input.orderId}`,
    );
    const products = Array.from(
      new Set(data.data.filter((l) => l.reviewable).map((l) => l.product_id)),
    );
    if (products.length === 0) {
      throw new Error("This order has nothing left to review.");
    }
    for (const productId of products) {
      await axiosPrivate.post("/reviews/submit", {
        product_id: productId,
        rating: input.rating,
        comment: input.comment,
      });
    }
  },

  // GET /re-order/{id} fills the cart; the cart is read again by the caller.
  reorder: async (id: number): Promise<Cart | null> => {
    await axiosPrivate.get(`/re-order/${id}`);
    return null;
  },

  notifications: async (): Promise<AppNotification[]> =>
    (
      await axiosPrivate.get<{ data: RawNotification[] }>("/all-notification")
    ).data.data.map(toNotification),

  // GET /notifications/mark-as-read (marks all).
  markNotificationsRead: async (): Promise<void> => {
    await axiosPrivate.get("/notifications/mark-as-read");
  },
};

const demo = {
  list: async (tab: "active" | "past"): Promise<OrderSummary[]> =>
    (
      await axiosPrivate.get<{ data: OrderSummary[] }>("/food/orders", {
        params: { tab },
      })
    ).data.data,

  recent: async (): Promise<OrderSummary[]> => demo.list("active"),

  detail: async (id: number): Promise<OrderDetail> =>
    (await axiosPrivate.get<OrderDetail>(`/food/orders/${id}`)).data,

  tracking: async (id: number): Promise<Tracking> =>
    (await axiosPrivate.get<Tracking>(`/food/orders/${id}/tracking`)).data,

  thread: async (id: number): Promise<ChatThread> =>
    (await axiosPrivate.get<ChatThread>(`/food/orders/${id}/messages`)).data,

  sendMessage: async (id: number, text: string): Promise<void> => {
    await axiosPrivate.post(`/food/orders/${id}/messages`, { text });
  },

  review: async (input: ReviewInput): Promise<void> => {
    await axiosPrivate.post(`/food/orders/${input.orderId}/review`, {
      rating: input.rating,
      comment: input.comment,
    });
  },

  reorder: async (id: number): Promise<Cart | null> =>
    (await axiosPrivate.post<Cart>(`/food/orders/${id}/reorder`)).data,

  notifications: async (): Promise<AppNotification[]> =>
    (await axiosPrivate.get<{ data: AppNotification[] }>("/food/notifications"))
      .data.data,

  markNotificationsRead: async (): Promise<void> => {
    await axiosPrivate.post("/food/notifications/read");
  },
};

const OrdersService: typeof real = isDemoMode ? demo : real;

export default OrdersService;
