import type { HandlingTagKey } from "~/components/ui/handling-tag";

// ---- Plate requests --------------------------------------------------------

/**
 * Where a plate request is in its life (docs/redesign/build-your-plate.md).
 * After `awaiting_payment` the plate becomes a normal order, so only the
 * request statuses are modelled here.
 */
export type PlateRequestStatus =
  | "awaiting_vendor"
  | "awaiting_payment"
  | "confirmed"
  | "declined"
  | "expired"
  | "payment_expired"
  | "cancelled";

export type PlateMode = "delivery" | "pickup" | "dine_in";

export type PlateCategoryKey = "base" | "stew" | "protein" | "sides" | "drinks";

export interface PlateLine {
  itemId: number;
  name: string;
  /** "1 scoop", "1 piece". */
  portion: string;
  quantity: number;
  /** Naira per portion, locked when the customer sent the plate. */
  unitPrice: number;
  category: PlateCategoryKey;
  photoUri: string | null;
}

/** The reasons the vendor gave when declining (or cancelling an order). */
export type DeclineReasonKey =
  | "item_unavailable"
  | "too_busy"
  | "closing_soon"
  | "cannot_deliver"
  | "combination"
  | "other";

export interface DeclineDetails {
  reason: DeclineReasonKey;
  /** Item ids ticked as unavailable (reason `item_unavailable` only). */
  itemIds: number[];
  /** Up to 140 characters (reason `other`) or an optional note. */
  note: string;
}

export interface PlateRequest {
  id: number;
  customerName: string;
  /** What the customer called the plate: "Ada's lunch". */
  plateName: string;
  mode: PlateMode;
  /** The customer's note to the vendor. */
  note: string | null;
  lines: PlateLine[];
  /** Sum of the lines in naira (delivery fee and coupons come at payment). */
  total: number;
  status: PlateRequestStatus;
  /** ms timestamp the request was sent. */
  sentAt: number;
  /** ms timestamp the vendor must answer by (sentAt + 10 minutes). */
  respondBy: number;
  /** ms timestamp the customer must pay by, once accepted. */
  payBy: number | null;
  /** ms timestamp of the last status change (accepted, declined...). */
  updatedAt: number;
  decline: DeclineDetails | null;
  /** The order the plate became once paid (status `confirmed`). */
  orderId: number | null;
}

export interface DeclineInput extends DeclineDetails {
  id: number;
}

// ---- Build your own --------------------------------------------------------

export interface PlateItem {
  id: number;
  name: string;
  category: PlateCategoryKey;
  /** Naira per portion. */
  price: number;
  portionLabel: string;
  maxQuantity: number;
  available: boolean;
  photoUri: string | null;
  handlingTags: HandlingTagKey[];
}

/** Create (no id) or update (id) a plate item. */
export interface PlateItemInput {
  id?: number;
  name: string;
  category: PlateCategoryKey;
  price: number;
  portionLabel: string;
  maxQuantity: number;
  available: boolean;
  photoUri: string | null;
  handlingTags: HandlingTagKey[];
}

export interface PlateSettings {
  /** The shop-level on/off switch for "Build your own". */
  enabled: boolean;
  /** Minimum number of items on a plate. */
  minItems: number;
  /** Categories a plate must include at least one item from. */
  requiredCategories: PlateCategoryKey[];
}

/** The service the hooks call: mocked today, REST when the backend is ready. */
export interface PlateApi {
  listRequests(): Promise<PlateRequest[]>;
  getRequest(id: number): Promise<PlateRequest>;
  accept(id: number): Promise<PlateRequest>;
  decline(input: DeclineInput): Promise<PlateRequest>;
  listItems(): Promise<PlateItem[]>;
  saveItem(input: PlateItemInput): Promise<PlateItem>;
  setItemAvailable(id: number, available: boolean): Promise<PlateItem>;
  deleteItem(id: number): Promise<void>;
  getSettings(): Promise<PlateSettings>;
  updateSettings(patch: Partial<PlateSettings>): Promise<PlateSettings>;
}
