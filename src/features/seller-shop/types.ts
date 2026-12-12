/**
 * `data` of GET /seller/shop/info (Seller\ShopSettingsResource: the public
 * ShopDetailsCollection fields plus the private settings and balances).
 */
export interface ShopInfo {
  id: number;
  user_id: number;
  name: string;
  title: string | null;
  description: string | null;
  logo: string;
  /** Upload id of the logo (what shop-update expects). */
  upload_id: string | null;
  sliders: string[];
  sliders_id: string | null;
  address: string | null;
  phone: string | null;
  email: string;
  rating: number;
  verified: boolean;
  /** True once the verification form has been submitted. */
  is_submitted_form: boolean;
  verify_text: string;
  package_invalid_at: string;
  product_upload_limit: number | null;
  seller_package: string;
  /** Formatted money string, e.g. "₦86,400.00". */
  admin_to_pay: string;
  cash_on_delivery_status: number;
  bank_payment_status: number;
  bank_name: string | null;
  bank_acc_name: string | null;
  bank_acc_no: string | null;
  /** Integer column: may arrive as a number. */
  bank_routing_no: string | number | null;
  /** Number of listings (the food items on the menu). */
  products: number;
  /** Delivered orders. */
  orders: number;
  /** Formatted money string of paid sales. */
  sales: string;
  /** Shop followers (ShopSettingsResource). */
  followers?: number;
  /** `admin_to_pay` minus pending withdrawal requests, in naira (numeric). */
  available_balance?: number;
  /** Sum of the pending withdrawal requests, in naira. */
  pending_withdrawal?: number;
  /** `minimum_seller_amount_withdraw` business setting (default 5000). */
  minimum_withdrawal?: number;
  /**
   * TODO(backend V-03): proposed. False until an admin (or the bank lookup)
   * has verified the payout account; withdrawals are refused until true. Not
   * returned today: absent means "unknown", and the app behaves as before.
   */
  bank_verified?: boolean;
}
