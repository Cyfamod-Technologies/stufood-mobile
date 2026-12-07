import type { HandlingTagKey } from "~/components/ui/handling-tag";
import type { FulfilmentMode } from "~/features/customer-food/types";

// "Build your plate" (customer side). The backend has no plate endpoints yet:
// these types are the proposed contract from docs/redesign/build-your-plate.md,
// served by `mock-service.ts` until `api.ts` can be switched on (see
// `service.ts`).

/** Plate categories in menu order; the vendor can name its own. */
export const PLATE_CATEGORIES = [
  "Base",
  "Stew or soup",
  "Protein",
  "Sides",
  "Drinks",
] as const;

export interface PlateItem {
  id: number;
  name: string;
  category: string;
  /** "1 scoop", "1 piece". */
  portion: string;
  /** Naira per portion. */
  price: number;
  /** The most of this item one plate may hold. */
  maxQuantity: number;
  image: string | null;
  available: boolean;
  /** Rider handling tags of the item; merged when the plate is delivered. */
  handlingTags: HandlingTagKey[];
}

export interface PlateRules {
  /** Fewest items (counting quantities) a plate needs. */
  minItems: number;
  /** Categories that need at least one item ("Base"). */
  requiredCategories: string[];
}

/** What the builder needs to know about one vendor. */
export interface PlateConfig {
  vendorId: number;
  vendorName: string;
  vendorLogo: string | null;
  /** The vendor switched Build your plate on and has an item available. */
  enabled: boolean;
  isOpen: boolean;
  /** "Opens 11:00" when closed. */
  opensLabel: string | null;
  modes: FulfilmentMode[];
  prepMinutes: number;
  categories: string[];
  items: PlateItem[];
  rules: PlateRules;
}

export interface PlateLine {
  itemId: number;
  name: string;
  portion: string;
  /** Price locked when the plate was sent. */
  unitPrice: number;
  quantity: number;
  category: string;
}

export type PlateStatus =
  | "awaiting_vendor"
  | "awaiting_payment"
  | "confirmed"
  | "declined"
  | "expired"
  | "payment_expired"
  | "cancelled";

export interface PlateDecline {
  /** "Item not available", "Shop is too busy"... */
  reason: string;
  /** Names of the items the vendor ticked as unavailable. */
  itemNames: string[];
  /** Optional short vendor note. */
  note: string | null;
}

export type PlatePayment = "online" | "cash";

export interface PlateRequest {
  id: number;
  vendor: { id: number; name: string; logo: string | null };
  status: PlateStatus;
  lines: PlateLine[];
  /** What the customer called the plate: "Ada's lunch". */
  name: string;
  note: string | null;
  mode: FulfilmentMode;
  address: string | null;
  /** Sum of the lines in naira; delivery fee and coupons come at payment. */
  subtotal: number;
  deliveryFee: number;
  /** ms timestamps. */
  sentAt: number;
  respondBy: number;
  payBy: number | null;
  decline: PlateDecline | null;
  payment: PlatePayment | null;
  /** The normal order the plate became once confirmed. */
  orderId: number | null;
}

export interface SendPlateInput {
  vendorId: number;
  lines: { itemId: number; quantity: number }[];
  name: string;
  note: string;
  mode: FulfilmentMode;
  addressId: number | null;
}

/** An unfinished plate, kept per shop on the device. */
export interface PlateDraft {
  vendorId: number;
  /** itemId -> quantity (zero entries are removed). */
  quantities: Record<number, number>;
  updatedAt: number;
}

export interface PlateApi {
  config: (vendorId: number) => Promise<PlateConfig>;
  list: () => Promise<PlateRequest[]>;
  get: (id: number) => Promise<PlateRequest>;
  send: (input: SendPlateInput) => Promise<PlateRequest>;
  cancel: (id: number) => Promise<PlateRequest>;
  pay: (id: number, payment: PlatePayment) => Promise<PlateRequest>;
}
