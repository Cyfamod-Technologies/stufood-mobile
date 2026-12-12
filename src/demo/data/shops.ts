import type { ShopInfo } from "~/features/seller-shop/types";
import { demoImage } from "../images";
import { dmy } from "../format";

type ShopSeed = Omit<
  ShopInfo,
  "products" | "orders" | "sales" | "admin_to_pay" | "package_invalid_at"
> & { balance: number };

/** The demo vendor: a food shop. */
export const FOOD_SHOP_SEED: ShopSeed = {
  id: 302,
  user_id: 4022,
  name: "Mama Ngozi's Kitchen",
  title: "Mama Ngozi's Kitchen | Home-style Nigerian food",
  description: "Jollof, soups, suya and snacks cooked fresh every morning.",
  logo: demoImage("shop/logo-kitchen"),
  upload_id: "9004",
  sliders: [demoImage("shop/banner-3")],
  sliders_id: "9103",
  address: "14 Moremi Road, Akoka, Lagos",
  phone: "08052345678",
  email: "kitchen@mamangozi.com",
  rating: 4.8,
  verified: true,
  is_submitted_form: true,
  verify_text: "Verified",
  product_upload_limit: 30,
  seller_package: "Starter",
  cash_on_delivery_status: 1,
  bank_payment_status: 1,
  bank_name: "GTBank",
  bank_acc_name: "NGOZI EZE",
  bank_acc_no: "0456789123",
  bank_routing_no: "058",
  // Proposed field (V-03): the main demo shop's bank details are verified.
  bank_verified: true,
  balance: 34200,
};

/** Packages renew a year after the demo starts. */
export function packageExpiry(now: Date): string {
  const next = new Date(now);
  next.setFullYear(next.getFullYear() + 1);
  return dmy(next);
}
