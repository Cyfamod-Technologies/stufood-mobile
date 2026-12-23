import { Linking } from "react-native";
import { axiosPrivate } from "~/lib/config/axios";
import { isDemoMode } from "~/demo/flag";
import AuthService from "~/features/auth/api";
import AccountService from "~/features/customer-account/api";
import { rememberVendor } from "~/features/customer-food/api";
import { money } from "~/features/customer-food/mappers";
import type { FulfilmentMode, RawShop } from "~/features/customer-food/types";
import OrdersService from "~/features/customer-orders/api";
import type { OrderSummary } from "~/features/customer-orders/types";
import type {
  AddToCartInput,
  Cart,
  CartGroup,
  CheckoutPreview,
  PlaceOrderInput,
  RawCartList,
  RawCartSummary,
} from "./types";

// Two sources, one seam (see docs/customer-api-integration.md):
// - Demo mode answers the proposed food cart (TODO(backend), none exist):
//     GET    /food/cart                        -> Cart
//     POST   /food/cart/items                  -> Cart   (409 `different_vendor` unless `replace`)
//     POST   /food/cart/items/{id}             -> Cart   ({ quantity?, note? })
//     DELETE /food/cart/items/{id}, /food/cart/vendors/{vendorId}
//     POST   /food/cart/coupon, DELETE /food/cart/coupon/{vendorId}
//     GET    /food/checkout?vendorId&mode&addressId -> CheckoutPreview
//     POST   /food/orders                      -> OrderSummary
// - The real API uses the generic cart: carts/add, carts, cart-summary,
//   carts/change-quantity, DELETE carts/{id}, coupon-apply/-remove,
//   update-address-in-cart, shipping_cost, updateCartStatus, order/store and
//   order/pay. Not supported there (TODO(backend)): add-ons, per-line notes,
//   pickup / dine in, a per-vendor coupon, and the different-vendor check.

/** `carts/add` adds the line, then answers "Cost matrix error" without it. */
const CART_COST_MATRIX = "stuqet-mobile";

// Seller user id (`owner_id` on cart lines) -> shop. GET /shop/user/{id}.
const shopsByOwner = new Map<number, RawShop>();

async function shopOfOwner(ownerId: number): Promise<RawShop | null> {
  const known = shopsByOwner.get(ownerId);
  if (known) return known;
  try {
    const { data } = await axiosPrivate.get<{ data: RawShop[] }>(
      `/shop/user/${ownerId}`,
    );
    const shop = data.data[0] ?? null;
    if (shop) {
      shopsByOwner.set(ownerId, shop);
      rememberVendor(shop);
    }
    return shop;
  } catch {
    return null;
  }
}

interface RealGroup extends CartGroup {
  ownerId: number;
  productIds: number[];
  /** Food lines: the backend's FoodCart owns pricing, preview and checkout. */
  food?: boolean;
}

/**
 * When the cart holds food, POST /carts answers `{ result, food_cart }` from
 * the backend's FoodCart, already in the app's Cart shape, and the generic
 * `cart-summary`, `update-address-in-cart` and `shipping_cost` routes cannot
 * price those lines (cart-summary answers 500).
 */
interface RawFoodCartList {
  result: boolean;
  food_cart: Cart;
}

const isFoodCartList = (
  list: RawCartList | RawFoodCartList,
): list is RawFoodCartList => "food_cart" in list && Boolean(list.food_cart);

async function readCart(userId: number): Promise<RealGroup[]> {
  const { data: list } = await axiosPrivate.post<RawCartList | RawFoodCartList>(
    "/carts",
    { user_id: userId },
  );
  if (isFoodCartList(list)) {
    return list.food_cart.groups.map((group) => ({
      ...group,
      items: group.items.map((item) => ({
        ...item,
        variation: item.variation || null,
      })),
      ownerId: 0,
      productIds: group.items.map((item) => item.dishId),
      food: true,
    }));
  }
  const { data: summary } = await axiosPrivate.post<RawCartSummary>(
    "/cart-summary",
    { user_id: userId },
  );
  const groups = await Promise.all(
    list.data.map(async (group, index): Promise<RealGroup> => {
      const shop = await shopOfOwner(group.owner_id);
      const items = group.cart_items.map((line) => {
        const lineTotal = money(line.price);
        return {
          id: line.id,
          dishId: line.product_id,
          name: line.product_name,
          image: line.product_thumbnail_image || null,
          variation: line.variation || null,
          quantity: line.quantity,
          unitPrice: line.quantity > 0 ? lineTotal / line.quantity : lineTotal,
          lineTotal,
          note: null,
        };
      });
      const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
      const deliveryFee = group.cart_items.reduce(
        (sum, line) => sum + (Number(line.shipping_cost) || 0),
        0,
      );
      // cart-summary is for the whole cart; with one vendor (the usual food
      // cart) its coupon and discount belong to that vendor.
      const ownsCoupon =
        index === 0 && summary.coupon_applied && Boolean(summary.coupon_code);
      const discount = ownsCoupon ? money(summary.discount) : 0;
      return {
        ownerId: group.owner_id,
        productIds: group.cart_items.map((line) => line.product_id),
        vendor: {
          id: shop?.id ?? 0,
          name: shop?.name ?? group.name,
          logo: shop?.logo || null,
          prepMinutes: 0,
          arriveMinutes: 0,
        },
        items,
        subtotal,
        deliveryFee,
        discount,
        total: subtotal + deliveryFee - discount,
        coupon: ownsCoupon
          ? {
              code: summary.coupon_code ?? "",
              message: `You save ${summary.discount} on this order.`,
              amount: discount,
            }
          : null,
      };
    }),
  );
  return groups;
}

const toCart = (groups: RealGroup[]): Cart => ({
  groups: groups.map(
    ({ ownerId: _o, productIds: _p, food: _f, ...group }) => group,
  ),
  count: groups.reduce(
    (sum, g) => sum + g.items.reduce((n, item) => n + item.quantity, 0),
    0,
  ),
});

async function currentCart(): Promise<Cart> {
  return toCart(await readCart(await AuthService.currentUserId()));
}

async function groupOf(userId: number, vendorId: number): Promise<RealGroup> {
  const groups = await readCart(userId);
  const group = groups.find((g) => g.vendor.id === vendorId);
  if (!group) throw new Error("This vendor is no longer in your cart.");
  return group;
}

/**
 * Attaches the address and the delivery choice to the vendor's lines.
 * `update-address-in-cart` and `shipping_cost` act on the ACTIVE lines, so the
 * vendor's lines are selected first (`updateCartStatus`) when the cart holds
 * more than one vendor; `restoreSelection` re-activates the rest.
 */
async function prepareVendor(
  userId: number,
  vendorId: number,
  addressId: number | null,
): Promise<{
  group: RealGroup;
  shipping: number;
  restore: () => Promise<void>;
}> {
  const groups = await readCart(userId);
  const group = groups.find((g) => g.vendor.id === vendorId);
  if (!group) throw new Error("This vendor is no longer in your cart.");
  const all = groups.flatMap((g) => g.productIds);
  const several = groups.length > 1;
  if (several) {
    await axiosPrivate.post("/updateCartStatus", {
      user_id: userId,
      product_ids: group.productIds,
    });
  }
  const restore = async () => {
    if (!several) return;
    await axiosPrivate
      .post("/updateCartStatus", { user_id: userId, product_ids: all })
      .catch(() => undefined);
  };
  let shipping = 0;
  if (addressId) {
    await axiosPrivate.post("/update-address-in-cart", {
      user_id: userId,
      address_id: addressId,
    });
    const { data } = await axiosPrivate.post<{ value: number }>(
      "/shipping_cost",
      {
        user_id: userId,
        seller_list: [
          {
            seller_id: group.ownerId,
            shipping_type: "home_delivery",
            shipping_id: 0,
          },
        ],
      },
    );
    shipping = Number(data.value) || 0;
  }
  return { group, shipping, restore };
}

const real = {
  cart: currentCart,

  // POST /carts/add. A size is sent as the stock variant ("Large"); add-ons
  // and notes cannot be stored (TODO(backend)). The real cart may hold
  // several vendors, so `replace` empties it first and no 409 is raised.
  addItem: async (input: AddToCartInput): Promise<Cart> => {
    const userId = await AuthService.currentUserId();
    if (input.replace) {
      const groups = await readCart(userId);
      await Promise.all(
        groups
          .flatMap((g) => g.items)
          .map((item) => axiosPrivate.delete(`/carts/${item.id}`)),
      );
    }
    await axiosPrivate.post("/carts/add", {
      id: input.dishId,
      variant: input.sizeId ?? "",
      // Food dishes go to the backend's FoodCart, which reads the size name.
      ...(input.sizeId ? { size: input.sizeId } : {}),
      quantity: input.quantity,
      user_id: userId,
      cost_matrix: CART_COST_MATRIX,
    });
    return currentCart();
  },

  // POST /carts/change-quantity. Notes are not stored (TODO(backend)).
  updateItem: async (
    id: number,
    input: { quantity?: number; note?: string | null },
  ): Promise<Cart> => {
    if (input.quantity !== undefined) {
      await axiosPrivate.post("/carts/change-quantity", {
        id,
        quantity: input.quantity,
      });
    }
    return currentCart();
  },

  // DELETE /carts/{id}.
  removeItem: async (id: number): Promise<Cart> => {
    await axiosPrivate.delete(`/carts/${id}`);
    return currentCart();
  },

  removeVendor: async (vendorId: number): Promise<Cart> => {
    const group = await groupOf(await AuthService.currentUserId(), vendorId);
    await Promise.all(
      group.items.map((item) => axiosPrivate.delete(`/carts/${item.id}`)),
    );
    return currentCart();
  },

  // POST /coupon-apply: applies to the coupon owner's lines (whichever vendor
  // that is); failures are HTTP 200 `{ result: false }`.
  applyCoupon: async (_vendorId: number, code: string): Promise<Cart> => {
    const userId = await AuthService.currentUserId();
    await axiosPrivate.post("/coupon-apply", {
      coupon_code: code,
      user_id: userId,
    });
    return toCart(await readCart(userId));
  },

  // POST /coupon-remove: clears the coupon on every line.
  removeCoupon: async (_vendorId: number): Promise<Cart> => {
    const userId = await AuthService.currentUserId();
    await axiosPrivate.post("/coupon-remove", { user_id: userId });
    return toCart(await readCart(userId));
  },

  // Checkout preview: attaches the address, prices home delivery
  // (`shipping_cost`) and reads the totals. Only delivery is offered:
  // pickup and dine in have no backend equivalent (TODO(backend)).
  checkout: async (params: {
    vendorId: number;
    mode: FulfilmentMode;
    addressId: number | null;
  }): Promise<CheckoutPreview> => {
    const userId = await AuthService.currentUserId();
    const addresses = await AccountService.addresses();
    const address =
      addresses.find((a) => a.id === params.addressId) ??
      addresses.find((a) => a.isDefault) ??
      addresses[0] ??
      null;
    const groups = await readCart(userId);
    if (groups.some((g) => g.food)) {
      // GET /checkout/preview (FoodCheckout::preview): prices the food cart
      // for the chosen mode and lists the modes every dish allows.
      const { data } = await axiosPrivate.get<CheckoutPreview>(
        "/checkout/preview",
        {
          params: {
            delivery_option: params.mode,
            ...(address ? { address_id: address.id } : {}),
          },
        },
      );
      // Dine in has no flow yet (bug sheet TSK 00280): offer delivery and
      // pickup only.
      return {
        ...data,
        modes: data.modes.filter((mode) => mode !== "dine_in"),
      };
    }
    const { group, shipping, restore } = await prepareVendor(
      userId,
      params.vendorId,
      address?.id ?? null,
    );
    await restore();
    const profile = await AccountService.profile();
    return {
      vendor: group.vendor,
      itemCount: group.items.reduce((n, item) => n + item.quantity, 0),
      modes: ["delivery"],
      mode: "delivery",
      address,
      phone: address?.phone ?? profile.phone ?? "",
      subtotal: group.subtotal,
      deliveryFee: shipping,
      discount: group.discount,
      total: group.subtotal + shipping - group.discount,
    };
  },

  // POST /order/store (one order per seller from the ACTIVE lines), then the
  // new order from GET /purchase-history (order/store returns only the
  // combined order id). "Pay online" starts Paystack with POST /order/pay and
  // opens its page; the backend settles it in its callback/webhook, which
  // redirects to the web app, not back to this app (TODO(backend)).
  placeOrder: async (input: PlaceOrderInput): Promise<OrderSummary> => {
    const userId = await AuthService.currentUserId();
    const food = (await readCart(userId)).some((g) => g.food);
    const { restore } = food
      ? { restore: async () => undefined }
      : await prepareVendor(userId, input.vendorId, input.addressId);
    try {
      // A food cart goes through the backend's FoodCheckout, which requires
      // `delivery_option` and reads the delivery address from `address_id`.
      await axiosPrivate.post("/order/store", {
        payment_type:
          input.payment === "cash" ? "cash_on_delivery" : "paystack",
        delivery_option: input.mode,
        ...(input.addressId != null ? { address_id: input.addressId } : {}),
      });
    } finally {
      await restore();
    }
    const [order] = await OrdersService.recent();
    if (!order) throw new Error("Your order was placed. Pull to refresh.");
    if (input.payment === "online") {
      const { data } = await axiosPrivate.post<{ redirect_url: string | null }>(
        "/order/pay",
        { order_id: order.id, payment_type: "paystack" },
      );
      if (data.redirect_url) await Linking.openURL(data.redirect_url);
    }
    return order;
  },
};

const demo = {
  cart: async (): Promise<Cart> =>
    (await axiosPrivate.get<Cart>("/food/cart")).data,

  addItem: async (input: AddToCartInput): Promise<Cart> =>
    (await axiosPrivate.post<Cart>("/food/cart/items", input)).data,

  updateItem: async (
    id: number,
    input: { quantity?: number; note?: string | null },
  ): Promise<Cart> =>
    (await axiosPrivate.post<Cart>(`/food/cart/items/${id}`, input)).data,

  removeItem: async (id: number): Promise<Cart> =>
    (await axiosPrivate.delete<Cart>(`/food/cart/items/${id}`)).data,

  removeVendor: async (vendorId: number): Promise<Cart> =>
    (await axiosPrivate.delete<Cart>(`/food/cart/vendors/${vendorId}`)).data,

  applyCoupon: async (vendorId: number, code: string): Promise<Cart> =>
    (await axiosPrivate.post<Cart>("/food/cart/coupon", { vendorId, code }))
      .data,

  removeCoupon: async (vendorId: number): Promise<Cart> =>
    (await axiosPrivate.delete<Cart>(`/food/cart/coupon/${vendorId}`)).data,

  checkout: async (params: {
    vendorId: number;
    mode: FulfilmentMode;
    addressId: number | null;
  }): Promise<CheckoutPreview> =>
    (
      await axiosPrivate.get<CheckoutPreview>("/food/checkout", {
        params: { ...params, addressId: params.addressId ?? undefined },
      })
    ).data,

  placeOrder: async (input: PlaceOrderInput): Promise<OrderSummary> =>
    (await axiosPrivate.post<OrderSummary>("/food/orders", input)).data,
};

const CartService: typeof real = isDemoMode ? demo : real;

export default CartService;
