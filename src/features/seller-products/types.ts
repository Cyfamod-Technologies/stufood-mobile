import type { HandlingTagKey } from "~/components/ui/handling-tag";

/**
 * `listing_type` the vendor app handles. The platform is food only for
 * vendors, so the app only ever lists and creates `"food"` rows (non-food
 * products are sold on the website).
 */
export type ListingType = "food";

export type FoodDay =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export type DeliveryOption = "delivery" | "pickup" | "dine_in";
export type PrepTimeUnit = "minutes" | "hours";
export type StockMode = "unlimited" | "limited";
export type AvailabilityMode = "always" | "scheduled";
export type ManualOverride = "auto" | "available" | "sold_out";

export interface TimeSlot {
  /** "HH:mm". */
  start: string;
  end: string;
}

/** `food_meta` as the backend stores and returns it (normalizeFoodMeta). */
export interface FoodMeta {
  short_description?: string;
  ingredients?: string;
  special_instructions?: string;
  /** Configured on the web; kept as-is when the app edits the item. */
  sizes?: unknown[];
  addons?: unknown[];
  combo_deals?: unknown[];
  availability_mode?: AvailabilityMode;
  available_days?: FoodDay[];
  time_slots?: TimeSlot[];
  stock_mode?: StockMode;
  delivery_options?: DeliveryOption[];
  prep_time_value?: number | null;
  prep_time_unit?: PrepTimeUnit;
  auto_time_based?: boolean | number;
  auto_stock_based?: boolean | number;
  manual_override?: ManualOverride;
}

export type FoodAvailabilityStatus =
  "available" | "sold_out" | "unpublished" | "outside_schedule";

export interface FoodAvailabilityInfo {
  is_available: boolean;
  status: FoodAvailabilityStatus;
  timezone: string;
}

/** One row of GET /seller/products/all (Seller\ProductCollection). */
export interface SellerProduct {
  id: number;
  name: string;
  /** Null on legacy rows created before listing types existed. */
  listing_type: ListingType | null;
  /** Empty array / null on legacy rows without food details. */
  food_meta: FoodMeta | [] | null;
  food_availability: FoodAvailabilityInfo | null;
  /** Absolute URL (the server returns a placeholder when there is no photo). */
  thumbnail_img: string;
  /** Formatted money string, e.g. "₦3,000.00". Display as given. */
  price: string;
  current_stock: number;
  /** Published switch. */
  status: boolean;
  /** Main category name. */
  category: string;
  featured: boolean;
  /** Admin approval (false while `product_approve_by_admin` holds it back).
   * Optional only for older backends that did not send it. */
  approved?: boolean;
  num_of_sale?: number;
}

/** Laravel paginator meta (the list uses `paginate(10)`). */
export interface ListMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface SellerProductsPage {
  data: SellerProduct[];
  meta?: ListMeta;
}

export interface ListProductsParams {
  listing_type: ListingType;
  search?: string;
  page: number;
}

/**
 * Node of GET /seller/products/categories (children nest under `child`).
 * TODO(backend): the tree still holds non-food categories; the vendor app
 * needs a food-only tree (or a `listing_type` filter) so shops only pick food
 * categories.
 */
export interface CategoryNode {
  id: number;
  parent_id: number;
  level: number;
  name: string;
  child: CategoryNode[];
}

export interface CategoryOption {
  id: number;
  /** Name indented by depth, for the picker. */
  label: string;
  name: string;
  depth: number;
}

/** food_meta sent on create. */
export interface FoodMetaPayload {
  short_description: string;
  /** Kept from the stored item on edit (not editable in the app). */
  ingredients?: string;
  special_instructions?: string;
  sizes?: unknown[];
  addons?: unknown[];
  combo_deals?: unknown[];
  delivery_options: DeliveryOption[];
  prep_time_value: number;
  prep_time_unit: PrepTimeUnit;
  stock_mode: StockMode;
  availability_mode: AvailabilityMode;
  available_days?: FoodDay[];
  time_slots?: TimeSlot[];
  /** True when scheduled so the schedule actually hides the item. */
  auto_time_based: boolean;
  /** True when stock is limited so zero quantity marks it sold out. */
  auto_stock_based: boolean;
  manual_override: ManualOverride;
  /**
   * How riders carry it. TODO(backend): store and return handling tags on food
   * items (today only the rider app's deliveries carry them).
   */
  handling_tags: HandlingTagKey[];
}

/** Body of POST /seller/products/add. */
export interface CreateProductPayload {
  listing_type: ListingType;
  name: string;
  category_ids: number[];
  category_id: number;
  unit_price: number;
  unit?: string;
  current_stock?: number;
  /** Comma-separated upload ids. */
  photos?: string;
  thumbnail_img?: string;
  /** Food: plain tag names (or the Tagify "[]" for none). */
  tags: string[];
  /** Hidden field: publish | unpublish | draft. */
  button: "publish" | "unpublish" | "draft";
  food_meta?: FoodMetaPayload;
}

/** One upload of `photos.data` / `thumbnail_img.data` in the edit resource. */
export interface RawUpload {
  id: number;
  url: string;
}

/**
 * `data` of GET /seller/products/edit/{id} (Seller\ProductDetailsCollection),
 * the fields the food form reads.
 */
export interface ProductForEdit {
  id: number;
  lang: string;
  product_name: string;
  product_unit: string | null;
  description: string | null;
  category_id: number;
  category_ids: number[];
  listing_type: string | null;
  food_meta: FoodMeta | [] | null;
  photos: { data: RawUpload[] };
  thumbnail_img: { data: RawUpload[] };
  /** Comma-separated tag names, e.g. "spicy,rice". */
  tags: string | null;
  unit_price: number | string;
  current_stock: number | string | null;
  stocks?: { data: { qty: number | string; variant: string }[] };
  variant_product: number | boolean;
  published: number | boolean;
  approved: number | boolean;
}

/** Body of POST /seller/products/update/{id}: the full create body + `lang`. */
export interface UpdateProductPayload extends CreateProductPayload {
  lang: string;
  description?: string;
}

export interface UpdateProductInput {
  id: number;
  payload: UpdateProductPayload;
}

export interface ChangeStatusInput {
  id: number;
  status: boolean;
}

/** HTTP 422 body for failed validation. */
export interface ValidationErrorBody {
  message?: string;
  errors?: Record<string, string[]>;
}
