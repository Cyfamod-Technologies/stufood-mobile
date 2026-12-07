import { axiosPrivate } from "~/lib/config/axios";
import { PLATE_API_SOURCE } from "./config";
import { mockPlateApi } from "./mock-store";
import type {
  PlateApi,
  PlateItem,
  PlateItemInput,
  PlateRequest,
  PlateSettings,
} from "./types";

// Assumed backend contract (docs/redesign/build-your-plate.md, "Proposed
// backend contract"). None of these routes exist yet, so PLATE_API_SOURCE is
// "mock". Responses are assumed to be `{ data: <resource> }` in the shapes of
// `types.ts` (camelCase, money in naira, timestamps in ms). If the Laravel
// resources come back in snake_case, add the mapping here, in this one file.
//
//   GET    /seller/plate-requests            list, newest first
//   GET    /seller/plate-requests/{id}       one request
//   POST   /seller/plate-requests/{id}/accept
//   POST   /seller/plate-requests/{id}/decline   { reason, item_ids, note }
//   GET    /seller/plate-items
//   POST   /seller/plate-items               create
//   PUT    /seller/plate-items/{id}          update (also the sold-out switch)
//   DELETE /seller/plate-items/{id}
//   GET    /seller/plate-settings
//   PUT    /seller/plate-settings            { enabled, min_items, required_categories }
const remotePlateApi: PlateApi = {
  // TODO(backend): GET /seller/plate-requests
  async listRequests() {
    const { data } = await axiosPrivate.get<{ data: PlateRequest[] }>(
      "/seller/plate-requests",
    );
    return data.data;
  },
  // TODO(backend): GET /seller/plate-requests/{id}
  async getRequest(id) {
    const { data } = await axiosPrivate.get<{ data: PlateRequest }>(
      `/seller/plate-requests/${id}`,
    );
    return data.data;
  },
  // TODO(backend): POST /seller/plate-requests/{id}/accept (locks the price)
  async accept(id) {
    const { data } = await axiosPrivate.post<{ data: PlateRequest }>(
      `/seller/plate-requests/${id}/accept`,
    );
    return data.data;
  },
  // TODO(backend): POST /seller/plate-requests/{id}/decline. The server also
  // marks `item_ids` sold out when the reason is item_unavailable.
  async decline({ id, reason, itemIds, note }) {
    const { data } = await axiosPrivate.post<{ data: PlateRequest }>(
      `/seller/plate-requests/${id}/decline`,
      { reason, item_ids: itemIds, note },
    );
    return data.data;
  },
  // TODO(backend): GET /seller/plate-items
  async listItems() {
    const { data } = await axiosPrivate.get<{ data: PlateItem[] }>(
      "/seller/plate-items",
    );
    return data.data;
  },
  // TODO(backend): POST /seller/plate-items, PUT /seller/plate-items/{id}
  async saveItem(input: PlateItemInput) {
    const { id, ...body } = input;
    const { data } =
      id === undefined
        ? await axiosPrivate.post<{ data: PlateItem }>(
            "/seller/plate-items",
            body,
          )
        : await axiosPrivate.put<{ data: PlateItem }>(
            `/seller/plate-items/${id}`,
            body,
          );
    return data.data;
  },
  // TODO(backend): PUT /seller/plate-items/{id} { available }
  async setItemAvailable(id, available) {
    const { data } = await axiosPrivate.put<{ data: PlateItem }>(
      `/seller/plate-items/${id}`,
      { available },
    );
    return data.data;
  },
  // TODO(backend): DELETE /seller/plate-items/{id}
  async deleteItem(id) {
    await axiosPrivate.delete(`/seller/plate-items/${id}`);
  },
  // TODO(backend): GET /seller/plate-settings
  async getSettings() {
    const { data } = await axiosPrivate.get<{ data: PlateSettings }>(
      "/seller/plate-settings",
    );
    return data.data;
  },
  // TODO(backend): PUT /seller/plate-settings
  async updateSettings(patch) {
    const { data } = await axiosPrivate.put<{ data: PlateSettings }>(
      "/seller/plate-settings",
      {
        enabled: patch.enabled,
        min_items: patch.minItems,
        required_categories: patch.requiredCategories,
      },
    );
    return data.data;
  },
};

const PlatesService: PlateApi =
  PLATE_API_SOURCE === "remote" ? remotePlateApi : mockPlateApi;

export default PlatesService;
