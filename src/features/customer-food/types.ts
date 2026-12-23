// Customer-app food catalogue view models. Demo mode serves them from the
// proposed `/food/*` contract; against the real API they are mapped from the
// product/shop resources (mappers.ts, raw shapes at the end of this file).

export type FulfilmentMode = "delivery" | "pickup" | "dine_in";

export type DishStatus = "available" | "sold_out" | "scheduled";

export interface FoodCategory {
  id: number;
  name: string;
  /** Optional (extension, TODO(backend)): round photo shown on the Home tile. */
  image?: string | null;
}

export interface VendorSummary {
  id: number;
  name: string;
  /** Shop logo URL; the ShopLogo tile falls back to initials when null. */
  logo: string | null;
  cover: string | null;
  rating: number;
  reviewCount: number;
  /** Minutes from order to the door; null when unknown (real API, TODO(backend)). */
  etaMinutes: number | null;
  /** Minutes the kitchen needs. */
  prepMinutes: number;
  /** Null when unknown (real API: the fee is computed at checkout). */
  deliveryFee: number | null;
  isOpen: boolean;
  /** "Opens 11:00" when closed. */
  opensLabel: string | null;
  school: string;
  modes: FulfilmentMode[];
  categories: string[];
  /** The shop's address from Shop settings, e.g. "Lagos Nigeria"; null when unset. */
  address?: string | null;
  isFavourite: boolean;
  /**
   * Optional (extension, TODO(backend)): the vendor's current offer shown as a
   * badge on its photo, e.g. "15% off: NEW15". Absent means no badge.
   */
  offer?: string | null;
  /** Optional (extension, TODO(backend)): minimum order for delivery. */
  minOrder?: number | null;
  /**
   * Optional (extension, TODO(backend)): whether the vendor has "Build your
   * plate" switched on and at least one plate item available.
   */
  platesEnabled?: boolean;
}

export interface DishSize {
  id: string;
  label: string;
  price: number;
}

export interface DishAddOn {
  id: string;
  label: string;
  price: number;
}

export interface DishSummary {
  id: number;
  vendorId: number;
  vendorName: string;
  vendorLogo: string | null;
  name: string;
  description: string;
  /** Base price (the cheapest size). */
  price: number;
  image: string | null;
  section: string;
  prepMinutes: number;
  status: DishStatus;
  /** "12:00 to 15:00" for scheduled dishes. */
  availableWindow: string | null;
  isFavourite: boolean;
}

export interface Dish extends DishSummary {
  modes: FulfilmentMode[];
  sizes: DishSize[];
  addOns: DishAddOn[];
}

export interface MenuSection {
  id: string;
  name: string;
  dishes: DishSummary[];
}

export interface VendorMenu {
  vendor: VendorSummary;
  sections: MenuSection[];
}

export interface HomeData {
  school: string;
  categories: FoodCategory[];
  popular: DishSummary[];
  vendors: VendorSummary[];
  favourites: VendorSummary[];
  cartCount: number;
  unreadNotifications: number;
}

export interface SearchParams {
  q: string;
  mode?: FulfilmentMode | null;
  maxPrice?: number | null;
  category?: number | null;
}

export interface SearchResults {
  dishes: DishSummary[];
  vendors: VendorSummary[];
}

// ---------------------------------------------------------------------------
// Backend shapes (real API). The customer food catalogue is read from the
// generic product/shop endpoints; dishes are the rows with
// `listing_type === "food"`. See docs/customer-api-integration.md.
// ---------------------------------------------------------------------------

/** `food_meta` of a food listing (FoodListingRules). Sizes and add-ons have no ids. */
export interface RawFoodMeta {
  short_description?: string | null;
  ingredients?: string | null;
  availability_mode?: "always" | "scheduled" | null;
  available_days?: string[] | null;
  time_slots?: { start?: string | null; end?: string | null }[] | null;
  stock_mode?: "limited" | "unlimited" | null;
  /** Absolute prices (Large 3500 against a 2500 base), not deltas. */
  sizes?: { name?: string | null; price?: number | string | null }[] | null;
  addons?: { name?: string | null; price?: number | string | null }[] | null;
  delivery_options?: string[] | null;
  prep_time_value?: number | string | null;
  prep_time_unit?: "minutes" | "hours" | null;
}

/** FoodAvailability::forProduct. */
export interface RawFoodAvailability {
  is_available: boolean;
  status:
    "available" | "sold_out" | "unpublished" | "outside_schedule" | string;
  timezone?: string;
}

/** ProductMiniCollection item (products/search, best-seller, products/seller/{id}…). */
export interface RawProductMini {
  id: number;
  slug: string;
  name: string;
  listing_type: "food" | "product" | "service" | string | null;
  food_meta: RawFoodMeta | null;
  food_availability: RawFoodAvailability | null;
  thumbnail_image: string | null;
  main_price: string;
  stroked_price: string;
  rating: number;
  review_count: number;
  /** The dish's shop (search, best-seller and list rows). */
  shop?: { id: number; slug: string; name: string; logo: string | null } | null;
}

/** ProductDetailCollection item (GET /products/{slug}/{user_id}). */
export interface RawProductDetail extends RawProductMini {
  seller_id: number;
  shop_id: number;
  shop_slug: string;
  shop_name: string;
  shop_logo: string | null;
  description: string | null;
  calculable_price: number;
  choice_options: { name: string; title: string; options: string[] }[];
}

/** ShopCollection item (GET /shops, /shop/user/{id}). */
export interface RawShop {
  id: number;
  slug: string;
  name: string;
  logo: string | null;
  rating: number | null;
  review_count?: number;
  followers?: number;
  address?: string | null;
  /** The shop's campus (null for non-student kitchens). */
  school?: { id: number; name: string } | null;
  is_following?: boolean;
}

/** ShopDetailsCollection (GET /shops/details/{slug}); display fields only. */
export interface RawShopDetails extends RawShop {
  user_id: number;
  address?: string | null;
  sliders?: string[];
}

/** FollowSellerResource (GET /followed-seller). */
export interface RawFollowedShop {
  shop_id: number;
  shop_slug: string;
  shop_name: string;
  shop_logo: string | null;
  shop_rating: number | null;
  shop_num_of_reviews: number | null;
}

/** CategoryCollection item. */
export interface RawCategory {
  id: number;
  slug: string;
  name: string;
  icon?: string | null;
  banner?: string | null;
  cover_image?: string | null;
}

/** GET /wishlists item. */
export interface RawWishlistItem {
  id: number;
  product: { id: number; slug: string };
}

/** Laravel paginated resource. */
export interface RawPage<T> {
  data: T[];
  meta?: { current_page: number; last_page: number };
  links?: { next: string | null };
}
