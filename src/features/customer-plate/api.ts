import { axiosPrivate } from "~/lib/config/axios";
import type {
  PlateApi,
  PlateConfig,
  PlatePayment,
  PlateRequest,
  SendPlateInput,
} from "./types";

// TODO(backend): none of the plate endpoints exist yet. This is the contract
// proposed in docs/redesign/build-your-plate.md (customer side), all
// authenticated. Switch the app to it with EXPO_PUBLIC_PLATE_API="live" once
// they ship; until then `service.ts` hands out `mock-service.ts`.
//   GET  /food/vendors/{id}/plate-items       -> PlateConfig
//   GET  /food/plate-requests                 -> { data: PlateRequest[] }
//   POST /food/plate-requests                 -> PlateRequest (status awaiting_vendor)
//   GET  /food/plate-requests/{id}            -> PlateRequest (status, decline, timers)
//   POST /food/plate-requests/{id}/cancel     -> PlateRequest (only before the vendor accepts)
//   POST /food/plate-requests/{id}/pay        -> PlateRequest ({ payment }, becomes a normal order)
// Server side: expire requests and payment windows after 10 minutes, push both
// sides, re-check availability and prices on send.

export const LivePlateService: PlateApi = {
  config: async (vendorId: number): Promise<PlateConfig> =>
    (
      await axiosPrivate.get<PlateConfig>(
        `/food/vendors/${vendorId}/plate-items`,
      )
    ).data,

  list: async (): Promise<PlateRequest[]> =>
    (await axiosPrivate.get<{ data: PlateRequest[] }>("/food/plate-requests"))
      .data.data,

  get: async (id: number): Promise<PlateRequest> =>
    (await axiosPrivate.get<PlateRequest>(`/food/plate-requests/${id}`)).data,

  send: async (input: SendPlateInput): Promise<PlateRequest> =>
    (await axiosPrivate.post<PlateRequest>("/food/plate-requests", input)).data,

  cancel: async (id: number): Promise<PlateRequest> =>
    (await axiosPrivate.post<PlateRequest>(`/food/plate-requests/${id}/cancel`))
      .data,

  pay: async (id: number, payment: PlatePayment): Promise<PlateRequest> =>
    (
      await axiosPrivate.post<PlateRequest>(`/food/plate-requests/${id}/pay`, {
        payment,
      })
    ).data,
};
