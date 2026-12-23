import { parseMoney } from "~/features/seller-money/utils";
import type {
  Dish,
  DishAddOn,
  DishSize,
  DishStatus,
  DishSummary,
  FoodCategory,
  FulfilmentMode,
  RawCategory,
  RawFollowedShop,
  RawFoodMeta,
  RawProductDetail,
  RawProductMini,
  RawShop,
  VendorSummary,
} from "./types";

// Mappers from the backend's product/shop resources to the customer food view
// models. Only `listing_type === "food"` rows are dishes.

/** "₦2,500.00" -> 2500; 0 when unreadable. */
export function money(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const n = parseMoney(value ?? "");
  return Number.isFinite(n) ? n : 0;
}

export const isFood = (row: { listing_type?: string | null }) =>
  row.listing_type === "food";

// The product and shop detail routes take slugs (`products/{slug}/{user_id}`,
// `shops/details/{slug}`) while the app navigates by numeric id, and there is
// no lookup by id (`GET /products/{id}` ignores the id). Every slug seen in a
// response is remembered here. TODO(backend): detail routes by id.
const productSlugs = new Map<number, string>();
const shopSlugs = new Map<number, string>();

export const rememberProduct = (id: number, slug: string) => {
  if (slug) productSlugs.set(id, slug);
};
export const rememberShop = (id: number, slug: string) => {
  if (slug) shopSlugs.set(id, slug);
};
export const productSlug = (id: number) => productSlugs.get(id) ?? null;
export const shopSlug = (id: number) => shopSlugs.get(id) ?? null;

/** Stable id of a size or add-on (they have none): the name without spaces,
 * which is also how product_stocks spell a variant ("Large", "ExtraLarge"). */
export const optionId = (name: string) => name.replace(/\s+/g, "");

const MODES: FulfilmentMode[] = ["delivery", "pickup", "dine_in"];

export function foodModes(meta: RawFoodMeta | null): FulfilmentMode[] {
  const modes = (meta?.delivery_options ?? []).filter(
    (m): m is FulfilmentMode => (MODES as string[]).includes(m),
  );
  return modes.length > 0 ? modes : ["delivery"];
}

export function prepMinutes(meta: RawFoodMeta | null): number {
  const value = Number(meta?.prep_time_value ?? 0) || 0;
  return meta?.prep_time_unit === "hours" ? value * 60 : value;
}

function dishStatus(row: RawProductMini): DishStatus {
  const status = row.food_availability?.status;
  if (status === "sold_out" || status === "unpublished") return "sold_out";
  if (status === "outside_schedule") return "scheduled";
  return "available";
}

function availableWindow(meta: RawFoodMeta | null): string | null {
  const slot = meta?.time_slots?.find((s) => s.start && s.end);
  return slot ? `${slot.start} to ${slot.end}` : null;
}

function options(
  rows: RawFoodMeta["sizes"],
): { id: string; label: string; price: number }[] {
  return (rows ?? [])
    .filter((row) => typeof row.name === "string" && row.name.trim() !== "")
    .map((row) => ({
      id: optionId(row.name as string),
      label: (row.name as string).trim(),
      price: money(row.price ?? 0),
    }));
}

/** food_meta.sizes (absolute prices). */
export const foodSizes = (meta: RawFoodMeta | null): DishSize[] =>
  options(meta?.sizes);
/** food_meta.addons. */
export const foodAddOns = (meta: RawFoodMeta | null): DishAddOn[] =>
  options(meta?.addons);

/** The API sends its generic placeholder.jpg for a shop with no logo; treat
 * it as no logo so the tile shows the shop's initials instead. */
export function shopLogo(url: string | null | undefined): string | null {
  return url && !url.includes("/assets/img/placeholder") ? url : null;
}

export function toDishSummary(
  row: RawProductMini,
  vendor: { id: number; name: string; logo: string | null } | null,
  favourites: ReadonlySet<number> = new Set(),
): DishSummary {
  rememberProduct(row.id, row.slug);
  // List rows (search, best-seller) carry their shop: use it when the caller
  // has no vendor, so search shows "Hen Kitchen · 20 min" and the right logo.
  if (!vendor && row.shop) rememberShop(row.shop.id, row.shop.slug);
  const owner = vendor ?? row.shop ?? null;
  const meta = row.food_meta;
  return {
    id: row.id,
    vendorId: owner?.id ?? 0,
    vendorName: owner?.name ?? "",
    vendorLogo: shopLogo(owner?.logo),
    name: row.name,
    description: meta?.short_description ?? "",
    price: money(row.main_price),
    image: row.thumbnail_image || null,
    section: "Menu",
    prepMinutes: prepMinutes(meta),
    status: dishStatus(row),
    availableWindow: availableWindow(meta),
    isFavourite: favourites.has(row.id),
  };
}

/**
 * A dish with its options. `carts/add` charges a stock variant
 * (product_stocks, one choice option such as Size: Small, Large) and stores
 * nothing else, so the sizes offered are the variants, priced from
 * food_meta.sizes when a size of the same name exists (absolute prices) and
 * otherwise left at 0 for the caller to price with `products/variant/price`.
 * Add-ons cannot be charged or stored, so they are left out. TODO(backend).
 */
export function toDish(row: RawProductDetail, isFavourite: boolean): Dish {
  rememberShop(row.shop_id, row.shop_slug);
  const summary = toDishSummary(row, {
    id: row.shop_id,
    name: row.shop_name,
    logo: shopLogo(row.shop_logo),
  });
  const priced = new Map(foodSizes(row.food_meta).map((s) => [s.id, s]));
  const variants =
    row.choice_options.length === 1 ? row.choice_options[0].options : [];
  return {
    ...summary,
    price: money(row.calculable_price) || summary.price,
    description:
      row.food_meta?.short_description ?? stripHtml(row.description ?? ""),
    isFavourite,
    modes: foodModes(row.food_meta),
    sizes: variants.map((label) => ({
      id: optionId(label),
      label: label.trim(),
      price: priced.get(optionId(label))?.price ?? 0,
    })),
    addOns: [],
  };
}

const stripHtml = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Vendor card fields the shop resources do not have are null/defaults. */
export function toVendor(
  shop: RawShop,
  extra: Partial<VendorSummary> = {},
): VendorSummary {
  rememberShop(shop.id, shop.slug);
  return {
    id: shop.id,
    name: shop.name,
    logo: shopLogo(shop.logo),
    cover: null,
    rating: Number(shop.rating ?? 0),
    reviewCount: Number(shop.review_count ?? 0),
    etaMinutes: null,
    prepMinutes: 0,
    deliveryFee: null,
    isOpen: true,
    opensLabel: null,
    school: shop.school?.name ?? "",
    modes: ["delivery"],
    categories: [],
    address: shop.address?.trim() || null,
    isFavourite: Boolean(shop.is_following),
    ...extra,
  };
}

export const toFollowedVendor = (row: RawFollowedShop): VendorSummary =>
  toVendor(
    {
      id: row.shop_id,
      slug: row.shop_slug,
      name: row.shop_name,
      logo: shopLogo(row.shop_logo),
      rating: row.shop_rating,
      is_following: true,
    },
    { reviewCount: row.shop_num_of_reviews ?? 0 },
  );

export const toCategory = (row: RawCategory): FoodCategory => ({
  id: row.id,
  name: row.name,
  image: row.icon || row.cover_image || row.banner || null,
});

/** "20-35 min", or null when the vendor has no estimate. */
export function etaLabel(vendor: Pick<VendorSummary, "etaMinutes">) {
  const eta = vendor.etaMinutes;
  return eta === null ? null : `${Math.max(5, eta - 10)}-${eta + 5} min`;
}
