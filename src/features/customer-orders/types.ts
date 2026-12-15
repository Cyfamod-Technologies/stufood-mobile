import type { FulfilmentMode } from "~/features/customer-food/types";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "picked_up"
  | "on_the_way"
  | "delivered"
  | "cancelled";

export interface OrderVendor {
  id: number;
  name: string;
  logo: string | null;
}

export interface OrderSummary {
  id: number;
  code: string;
  vendor: OrderVendor;
  status: OrderStatus;
  itemCount: number;
  total: number;
  placedAt: string;
  /** Delivered and not rated yet. */
  canRate: boolean;
  paymentType: "online" | "cash";
  /** Minutes from placing to the door (vendor estimate); null when unknown. */
  etaMinutes: number | null;
}

export interface OrderLine {
  name: string;
  variation: string | null;
  quantity: number;
  lineTotal: number;
}

export interface OrderDetail extends OrderSummary {
  items: OrderLine[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  paymentStatus: "paid" | "unpaid";
  mode: FulfilmentMode;
  address: string | null;
  rated: boolean;
}

export type StepState = "done" | "current" | "todo";

export interface TrackStep {
  key: "confirmed" | "ready" | "picked_up" | "on_the_way" | "delivered";
  title: string;
  subtitle: string | null;
  state: StepState;
}

export interface TrackRider {
  name: string;
  phone: string;
  avatar: string | null;
  vehicle: string;
}

/** Map positions are fractions (0 to 1) of the map illustration. */
export interface TrackPoint {
  x: number;
  y: number;
}

export interface Tracking {
  order: OrderSummary;
  steps: TrackStep[];
  rider: TrackRider | null;
  etaMinutes: number | null;
  riderPosition: TrackPoint | null;
  vendorPosition: TrackPoint;
  homePosition: TrackPoint;
  route: TrackPoint[];
  /** Map illustration (static in demo mode). TODO(backend): live map data. */
  mapImage: string | null;
  /** True once the order reached a final status. */
  finished: boolean;
  itemsLabel: string;
}

export interface ChatMessage {
  id: number;
  mine: boolean;
  text: string;
  createdAt: string;
}

export interface ChatThread {
  vendor: OrderVendor;
  orderCode: string;
  messages: ChatMessage[];
}

export interface ReviewInput {
  orderId: number;
  rating: number;
  comment: string;
}

export interface AppNotification {
  /** Database notifications use uuid strings in the real API. */
  id: number | string;
  title: string;
  body: string;
  /** "2m", "20m", "3d". */
  ago: string;
  unread: boolean;
  kind:
    | "on_the_way"
    | "confirmed"
    | "delivered"
    | "cancelled"
    | "message"
    | "assigned"
    | "approved"
    | "info"
    | "plate_accepted"
    | "plate_declined"
    | "plate_expired";
  orderId: number | null;
  vendorLogo: string | null;
  /** Set on "Build your plate" events: opens that plate request. */
  plateId?: number | null;
}

// ---------------------------------------------------------------------------
// Backend shapes (real API): PurchaseHistoryController, NotificationController.
// ---------------------------------------------------------------------------

/** PurchaseHistoryItemsCollection item. */
export interface RawOrderLine {
  id: number;
  product_id: number;
  product_name: string;
  variation: string | null;
  price: string;
  quantity: number;
  reviewed: boolean;
  reviewable: boolean;
}

/** PurchaseHistoryCollection item (customer orders, rider order details). */
export interface RawOrder {
  id: number;
  code: string;
  shop_name: string;
  shop_slug?: string;
  shop_logo: string | null;
  items?: RawOrderLine[];
  shipping_address: {
    name?: string | null;
    address?: string | null;
    city?: string | null;
    phone?: string | null;
  } | null;
  seller_address?: unknown;
  payment_type: string;
  shipping_type: string | null;
  payment_status: "paid" | "unpaid" | string;
  delivery_status: string;
  delivery_status_string?: string;
  grand_total: string;
  plane_grand_total?: number;
  coupon_discount: string;
  shipping_cost: string;
  subtotal: string;
  /** "d-m-Y". */
  date: string;
}

/** GET /all-notification item. `data` depends on the notification class. */
export interface RawNotification {
  id: string;
  read_at: string | null;
  type?: string;
  data: { order_id?: number; order_code?: string; status?: string } | null;
  notification_text: string;
  image: string | null;
  /** "December 12 2026, 10:15 am". */
  date: string;
}
