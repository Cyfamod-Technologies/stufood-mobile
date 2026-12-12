import { axiosPrivate } from "~/lib/config/axios";
import type {
  DashboardSummary,
  DeliveryDetail,
  DeliveryItem,
  DeliveryStatusChange,
  DeliveryTab,
  EarningSummary,
  HistoryRow,
} from "./types";
import {
  type RawRiderOrder,
  withDetailDefaults,
  withItemDefaults,
} from "./utils";
import { money } from "~/features/customer-food/mappers";

const withAmounts = (row: HistoryRow): HistoryRow => ({
  ...row,
  earning_amount:
    typeof row.earning_amount === "number"
      ? row.earning_amount
      : money(row.earning),
  collection_amount:
    typeof row.collection_amount === "number"
      ? row.collection_amount
      : money(row.collection),
});

// Routes are the real ones in routes/api.php (`v2/delivery-boy/*`); `{id}` is
// the rider's user id. TODO(backend), extensions the screens rely on:
//  - dashboard-summary: `today_earning`, `today_collection`, `yesterday_earning`
//  - the delivery lists: `pickup_name`, `pickup_logo`, `dropoff_area`, `amount`,
//    `date_label` (vendor and drop-off are not in the product order resource)
//  - the delivery lists and details: `item_type`, `package_count`,
//    `handling_tags`; the details also `size`, `items`, `handling_note`
//    (the rider must be told what is being carried, see
//    docs/architecture.md "Rider delivery item")
//  - purchase-history-details/{id}: the `pickup` and `dropoff` stops
//  - earning/{id}, collection/{id}: numeric `earning_amount`, `collection_amount`
//  - change-delivery-status also takes `delivery_boy_id` (as it does today)

const DeliveriesService = {
  // The real summary has no today/yesterday figures: they come from
  // earning-summary/{id} and collection-summary/{id}.
  dashboard: async (riderId: number): Promise<DashboardSummary> => {
    const { data } = await axiosPrivate.get<DashboardSummary>(
      `/delivery-boy/dashboard-summary/${riderId}`,
    );
    if (data.today_earning !== undefined) return data;
    const [earning, collection] = await Promise.all([
      axiosPrivate.get<EarningSummary>(
        `/delivery-boy/earning-summary/${riderId}`,
      ),
      axiosPrivate.get<{ today_collection: string }>(
        `/delivery-boy/collection-summary/${riderId}`,
      ),
    ]);
    return {
      ...data,
      today_earning: earning.data.today_earning,
      yesterday_earning: earning.data.yesterday_earning,
      today_collection: collection.data.today_collection,
    };
  },

  // Older backends do not send item type, package count or tags: fill them
  // with safe defaults (food, 1 bag, Hot) so every screen can rely on them.
  list: async (riderId: number, tab: DeliveryTab): Promise<DeliveryItem[]> =>
    (
      await axiosPrivate.get<{ data: DeliveryItem[] }>(
        `/delivery-boy/deliveries/${tab}/${riderId}`,
      )
    ).data.data.map(withItemDefaults),

  // purchase-history-details/{id} (empty `data` when the order is not
  // assigned to this rider) + purchase-history-items/{id} for the lines.
  detail: async (id: number): Promise<DeliveryDetail> => {
    const { data } = await axiosPrivate.get<{
      data: (DeliveryDetail & RawRiderOrder)[];
    }>(`/delivery-boy/purchase-history-details/${id}`);
    const raw = data.data[0];
    if (!raw) throw new Error("This delivery is not assigned to you.");
    if (Array.isArray(raw.items)) return withDetailDefaults(raw);
    const lines = await axiosPrivate
      .get<{ data: { product_name: string; quantity: number }[] }>(
        `/delivery-boy/purchase-history-items/${id}`,
      )
      .then((r) =>
        r.data.data.map((l) => ({
          name: l.product_name,
          quantity: l.quantity,
        })),
      )
      .catch(() => []);
    return withDetailDefaults(raw, lines);
  },

  changeStatus: async (input: {
    orderId: number;
    riderId: number;
    status: DeliveryStatusChange;
  }): Promise<void> => {
    await axiosPrivate.post("/delivery-boy/change-delivery-status", {
      order_id: input.orderId,
      delivery_boy_id: input.riderId,
      status: input.status,
    });
  },

  // GET /delivery-boy/cancel-request/{orderId}: the team reviews it.
  requestCancellation: async (orderId: number): Promise<void> => {
    await axiosPrivate.get(`/delivery-boy/cancel-request/${orderId}`);
  },

  earningSummary: async (riderId: number): Promise<EarningSummary> =>
    (
      await axiosPrivate.get<EarningSummary>(
        `/delivery-boy/earning-summary/${riderId}`,
      )
    ).data,

  earnings: async (riderId: number): Promise<HistoryRow[]> =>
    (
      await axiosPrivate.get<{ data: HistoryRow[] }>(
        `/delivery-boy/earning/${riderId}`,
      )
    ).data.data.map(withAmounts),

  collections: async (riderId: number): Promise<HistoryRow[]> =>
    (
      await axiosPrivate.get<{ data: HistoryRow[] }>(
        `/delivery-boy/collection/${riderId}`,
      )
    ).data.data.map(withAmounts),
};

export default DeliveriesService;
