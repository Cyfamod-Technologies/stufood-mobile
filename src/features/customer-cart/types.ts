import type { FulfilmentMode } from "~/features/customer-food/types";

export interface CartItem {
  id: number;
  dishId: number;
  name: string;
  image: string | null;
  /** "Large · Extra chicken, Fried plantain" or a size such as "500 ml". */
  variation: string | null;
  quantity: number;
  /** Price of one unit with the size and add-ons. */
  unitPrice: number;
  lineTotal: number;
  note: string | null;
}

export interface CartCoupon {
  code: string;
  /** "10% off food, up to ₦500. You save ₦430 on this order." */
  message: string;
  amount: number;
}

export interface CartGroup {
  vendor: {
    id: number;
    name: string;
    logo: string | null;
    prepMinutes: number;
    arriveMinutes: number;
  };
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  coupon: CartCoupon | null;
}

export interface Cart {
  groups: CartGroup[];
  count: number;
}

export interface AddToCartInput {
  dishId: number;
  sizeId: string | null;
  addOnIds: string[];
  quantity: number;
  note?: string | null;
  /** Empty the cart first (the user chose to start a new one). */
  replace?: boolean;
}

export interface AddressView {
  id: number;
  label: string;
  address: string;
  phone: string;
  isDefault: boolean;
  stateId: number;
  cityId: number;
  areaId: number | null;
  /** Real API only (the address routes require it). */
  countryId?: number;
  /** Place names (address list and checkout preview), used for a title when
   * the label is empty or repeats the street. */
  area?: string;
  city?: string;
  state?: string;
}

export interface AddressInput {
  label: string;
  address: string;
  stateId: number;
  cityId: number;
  areaId: number | null;
  phone: string;
  makeDefault?: boolean;
}

export type PaymentChoice = "online" | "cash";

export interface CheckoutPreview {
  vendor: CartGroup["vendor"];
  itemCount: number;
  modes: FulfilmentMode[];
  mode: FulfilmentMode;
  address: AddressView | null;
  phone: string;
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  /** Food checkout only (GET /checkout/preview): the methods the vendor and
   * platform really accept, from `paystack | wallet | cash_on_delivery`.
   * Absent for non-food carts. */
  payment_methods?: string[];
}

export interface PlaceOrderInput {
  vendorId: number;
  mode: FulfilmentMode;
  addressId: number | null;
  phone: string;
  payment: PaymentChoice;
}

export interface Option {
  id: number;
  name: string;
  /** States only: the country the state belongs to. */
  countryId?: number;
}

// ---------------------------------------------------------------------------
// Backend shapes (real API): CartController, ShippingController, OrderController.
// The cart routes are not behind auth and take `user_id` in the body.
// ---------------------------------------------------------------------------

/** POST /carts line. `price` is the formatted line total (unit x quantity). */
export interface RawCartLine {
  id: number;
  owner_id: number;
  product_id: number;
  product_name: string;
  product_thumbnail_image: string | null;
  variation: string | null;
  price: string;
  shipping_cost: number;
  quantity: number;
}

/** POST /carts: active lines grouped by seller (`owner_id` = seller user id). */
export interface RawCartList {
  grand_total: string;
  data: {
    name: string;
    owner_id: number;
    sub_total: string;
    cart_items: RawCartLine[];
  }[];
}

/** POST /cart-summary (bare object). */
export interface RawCartSummary {
  sub_total: string;
  tax: string;
  shipping_cost: string;
  discount: string;
  grand_total: string;
  grand_total_value: number;
  coupon_code: string | null;
  coupon_applied: boolean;
  total_items: number;
}
