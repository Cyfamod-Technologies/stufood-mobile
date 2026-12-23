import { axiosInstance, axiosPrivate } from "~/lib/config/axios";
import { isDemoMode } from "~/demo/flag";
import AuthService from "~/features/auth/api";
import AccountService from "~/features/customer-account/api";
import {
  foodModes,
  isFood,
  money,
  prepMinutes,
  productSlug,
  rememberShop,
  shopSlug,
  toCategory,
  toDish,
  toDishSummary,
  toFollowedVendor,
  toVendor,
} from "./mappers";
import type {
  Dish,
  FoodCategory,
  HomeData,
  RawCategory,
  RawFollowedShop,
  RawPage,
  RawProductDetail,
  RawProductMini,
  RawShop,
  RawShopDetails,
  RawWishlistItem,
  SearchParams,
  SearchResults,
  VendorMenu,
  VendorSummary,
} from "./types";

// Two sources, one seam (see docs/customer-api-integration.md):
// - Demo mode answers the proposed food contract below from src/demo/customer.
//   TODO(backend): none of these `/food/*` routes exist.
//     GET  /food/home, /food/categories, /food/vendors/{id}/menu,
//          /food/dishes/{id}, /food/search, /food/search/trending
//     POST /food/favourites/vendors/{id}/toggle, /food/favourites/dishes/{id}/toggle
// - The real API is read through the generic catalogue: dishes are products
//   with `listing_type === "food"`, vendors are shops, dish favourites are the
//   wishlist and vendor favourites are followed sellers. The catalogue routes
//   have no `listing_type` (or school) filter, so food is filtered here, which
//   thins out their 10-per-page pages. TODO(backend): a server-side filter.

/** Pages read from a paginated list before giving up (10 rows a page). */
const MAX_PAGES = 5;

async function allPages<T>(url: string, params: object = {}): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const { data } = await axiosPrivate.get<RawPage<T>>(url, {
      params: { ...params, page },
    });
    rows.push(...data.data);
    const last = data.meta?.last_page ?? page;
    if (page >= last || !data.links?.next) break;
  }
  return rows;
}

/** Product ids in the wishlist (empty when it cannot be read). */
async function wishlistIds(): Promise<Set<number>> {
  try {
    const { data } = await axiosPrivate.get<{ data: RawWishlistItem[] }>(
      "/wishlists",
    );
    return new Set(data.data.map((row) => row.product.id));
  } catch {
    return new Set();
  }
}

/** Followed shops (customers only: 403 for other accounts). */
async function followedShops(): Promise<VendorSummary[]> {
  try {
    const { data } =
      await axiosPrivate.get<RawPage<RawFollowedShop>>("/followed-seller");
    return data.data.map(toFollowedVendor);
  } catch {
    return [];
  }
}

/**
 * The customer's chosen school id, sent as `school_id` to `GET /shops`. Saves
 * made before the id was stored only have the name, so it is looked up in
 * `GET /schools`. Undefined (no filter) when no school is chosen or unknown.
 */
async function schoolIdOf(
  profile: Awaited<ReturnType<typeof AccountService.profile>>,
): Promise<number | undefined> {
  if (profile.schoolId) return profile.schoolId;
  if (!profile.school) return undefined;
  try {
    const rows = await AccountService.schools(profile.school);
    return rows.find((row) => row.name === profile.school)?.id;
  } catch {
    return undefined;
  }
}

const real = {
  // GET /categories?listing_type=food: admin-flagged food categories
  // (backend TSK 00190), whether or not they have dishes yet.
  categories: async (): Promise<FoodCategory[]> =>
    (
      await axiosInstance.get<{ data: RawCategory[] }>("/categories", {
        params: { listing_type: "food" },
      })
    ).data.data.map(toCategory),

  home: async (): Promise<HomeData> => {
    const profile = await AccountService.profile();
    const schoolId = await schoolIdOf(profile);
    const [categories, popular, shops, favourites, counters] =
      await Promise.all([
        real.categories(),
        // GET /products/best-seller?listing_type=food&school_id: the chosen
        // school's best-selling dishes (every school when none is chosen).
        axiosPrivate.get<{ data: RawProductMini[] }>("/products/best-seller", {
          params: { listing_type: "food", school_id: schoolId },
        }),
        // GET /shops?business_category=food&school_id (first page): food
        // vendors of the chosen school (no school_id when none is chosen).
        axiosPrivate.get<RawPage<RawShop>>("/shops", {
          params: { business_category: "food", school_id: schoolId },
        }),
        followedShops(),
        // GET /profile/counters: cart and unread notification badges.
        axiosPrivate.get<{
          cart_item_count: number;
          unread_notifications: number;
        }>("/profile/counters"),
      ]);
    const favouriteIds = await wishlistIds();
    return {
      school: profile.school,
      categories,
      popular: popular.data.data
        .filter(isFood)
        .map((row) => toDishSummary(row, null, favouriteIds)),
      vendors: shops.data.data.map((shop) => toVendor(shop)),
      favourites,
      cartCount: counters.data.cart_item_count,
      unreadNotifications: counters.data.unread_notifications,
    };
  },

  // GET /shops/details/{slug} + GET /products/seller/{shopId} (food rows).
  menu: async (vendorId: number): Promise<VendorMenu> => {
    const slug = shopSlug(vendorId);
    if (!slug) throw new Error("This vendor could not be found.");
    const [details, products, favourites] = await Promise.all([
      axiosPrivate.get<{ data: RawShopDetails }>(`/shops/details/${slug}`),
      allPages<RawProductMini>(`/products/seller/${vendorId}`),
      wishlistIds(),
    ]);
    const shop = details.data.data;
    const dishes = products.filter(isFood);
    const vendor = toVendor(shop, {
      reviewCount: shop.review_count ?? 0,
      cover: shop.sliders?.[0] ?? null,
      prepMinutes: Math.max(0, ...dishes.map((d) => prepMinutes(d.food_meta))),
      modes: Array.from(new Set(dishes.flatMap((d) => foodModes(d.food_meta)))),
    });
    const info = { id: vendor.id, name: vendor.name, logo: vendor.logo };
    return {
      vendor,
      sections:
        dishes.length > 0
          ? [
              {
                id: "menu",
                name: "Menu",
                dishes: dishes.map((d) => toDishSummary(d, info, favourites)),
              },
            ]
          : [],
    };
  },

  // GET /products/{slug}/{user_id} + /wishlists-check-product/{slug}.
  dish: async (id: number): Promise<Dish> => {
    const slug = productSlug(id);
    if (!slug) throw new Error("This dish could not be found.");
    const userId = await AuthService.currentUserId();
    const [{ data }, saved] = await Promise.all([
      axiosPrivate.get<{ data: RawProductDetail[] }>(
        `/products/${slug}/${userId}`,
      ),
      axiosPrivate
        .get<{ is_in_wishlist: boolean }>(`/wishlists-check-product/${slug}`)
        .then((r) => r.data.is_in_wishlist)
        .catch(() => false),
    ]);
    const row = data.data[0];
    if (!row || !isFood(row)) throw new Error("This dish could not be found.");
    const dish = toDish(row, saved);
    // Price the sizes food_meta does not price: POST /products/variant/price.
    const sizes = await Promise.all(
      dish.sizes.map(async (size) => {
        if (size.price > 0) return size;
        const price = await axiosInstance
          .post<{ data: { price: string } }>("/products/variant/price", {
            slug,
            variants: size.label,
            quantity: 1,
          })
          .then((r) => money(r.data.data.price))
          .catch(() => dish.price);
        return { ...size, price };
      }),
    );
    return { ...dish, sizes };
  },

  // GET /products/search?name&categories&max&listing_type=food&school_id +
  // GET /shops?name: both limited to the chosen school.
  search: async (params: SearchParams): Promise<SearchResults> => {
    const q = params.q.trim();
    const schoolId = await schoolIdOf(await AccountService.profile());
    const [products, shops, favourites] = await Promise.all([
      axiosPrivate.get<RawPage<RawProductMini>>("/products/search", {
        params: {
          listing_type: "food",
          school_id: schoolId,
          name: q || undefined,
          categories: params.category ?? undefined,
          max: params.maxPrice ?? undefined,
        },
      }),
      q
        ? axiosPrivate.get<RawPage<RawShop>>("/shops", {
            params: {
              name: q,
              business_category: "food",
              school_id: schoolId,
            },
          })
        : Promise.resolve(null),
      wishlistIds(),
    ]);
    const mode = params.mode ?? null;
    return {
      dishes: products.data.data
        .filter(isFood)
        .filter((row) => !mode || foodModes(row.food_meta).includes(mode))
        .map((row) => toDishSummary(row, null, favourites)),
      vendors: (shops?.data.data ?? []).map((shop) => toVendor(shop)),
    };
  },

  // GET /shops?business_category=food&school_id (every page): all food
  // vendors of the chosen school, for Home's "See all".
  vendors: async (): Promise<VendorSummary[]> => {
    const schoolId = await schoolIdOf(await AccountService.profile());
    const shops = await allPages<RawShop>("/shops", {
      business_category: "food",
      school_id: schoolId,
    });
    return shops.map((shop) => toVendor(shop));
  },

  // GET /get-search-suggestions: past searches (bare array).
  trending: async (): Promise<string[]> => {
    const { data } = await axiosInstance.get<{ query: string; type: string }[]>(
      "/get-search-suggestions",
      { params: { query_key: "", listing_type: "food" } },
    );
    return data.filter((row) => row.type === "search").map((r) => r.query);
  },

  // GET /followed-seller/store/{id} or /remove/{id} (customers only).
  toggleVendorFavourite: async (
    id: number,
    isFavourite: boolean,
  ): Promise<boolean> =>
    (
      await axiosPrivate.get<{ is_following: boolean }>(
        `/followed-seller/${isFavourite ? "remove" : "store"}/${id}`,
      )
    ).data.is_following,

  // GET /wishlists-add-product/{slug} or /wishlists-remove-product/{slug}.
  toggleDishFavourite: async (
    id: number,
    isFavourite: boolean,
  ): Promise<boolean> => {
    const slug = productSlug(id);
    if (!slug) throw new Error("This dish could not be found.");
    return (
      await axiosPrivate.get<{ is_in_wishlist: boolean }>(
        `/wishlists-${isFavourite ? "remove" : "add"}-product/${slug}`,
      )
    ).data.is_in_wishlist;
  },
};

const demo = {
  home: async (): Promise<HomeData> =>
    (await axiosPrivate.get<HomeData>("/food/home")).data,

  categories: async (): Promise<FoodCategory[]> =>
    (await axiosPrivate.get<{ data: FoodCategory[] }>("/food/categories")).data
      .data,

  menu: async (vendorId: number): Promise<VendorMenu> =>
    (await axiosPrivate.get<VendorMenu>(`/food/vendors/${vendorId}/menu`)).data,

  dish: async (id: number): Promise<Dish> =>
    (await axiosPrivate.get<Dish>(`/food/dishes/${id}`)).data,

  search: async (params: SearchParams): Promise<SearchResults> =>
    (
      await axiosPrivate.get<SearchResults>("/food/search", {
        params: {
          q: params.q,
          mode: params.mode ?? undefined,
          maxPrice: params.maxPrice ?? undefined,
          category: params.category ?? undefined,
        },
      })
    ).data,

  trending: async (): Promise<string[]> =>
    (await axiosPrivate.get<{ data: string[] }>("/food/search/trending")).data
      .data,

  // The demo home already lists every vendor of the chosen school.
  vendors: async (): Promise<VendorSummary[]> =>
    (await axiosPrivate.get<HomeData>("/food/home")).data.vendors,

  toggleVendorFavourite: async (id: number): Promise<boolean> =>
    (
      await axiosPrivate.post<{ isFavourite: boolean }>(
        `/food/favourites/vendors/${id}/toggle`,
      )
    ).data.isFavourite,

  toggleDishFavourite: async (id: number): Promise<boolean> =>
    (
      await axiosPrivate.post<{ isFavourite: boolean }>(
        `/food/favourites/dishes/${id}/toggle`,
      )
    ).data.isFavourite,
};

const FoodService: typeof real = isDemoMode ? demo : real;

/** Remembers a shop's slug from another resource (cart, orders). */
export const rememberVendor = (shop: RawShop) =>
  rememberShop(shop.id, shop.slug);

export default FoodService;
