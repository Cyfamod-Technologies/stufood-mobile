import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiMessage } from "~/features/auth/errors";
import { handleApiError } from "~/lib/utils/error-handler";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import { notifyInfo } from "~/lib/utils/toast";
import { isBuildPlateEnabled } from "./flag";
import PlateService from "./service";
import type { PlatePayment, PlateRequest, SendPlateInput } from "./types";
import { isTerminal } from "./utils";

/** The request screen polls while the vendor or the customer still has to act. */
const REQUEST_POLL_MS = 3_000;
const LIST_POLL_MS = 8_000;

/** The shop's plate items and rules. Does nothing when the feature is off. */
export function usePlateConfig(vendorId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.customer.plate.config(vendorId),
    queryFn: () => PlateService.config(vendorId),
    enabled: isBuildPlateEnabled && Number.isFinite(vendorId),
    // A shop without the feature answers 404: hide the button, don't retry.
    retry: false,
    meta: { suppressGlobalError: true },
  });
}

export function usePlateRequest(id: number) {
  return useQuery({
    queryKey: QUERY_KEYS.customer.plate.detail(id),
    queryFn: () => PlateService.get(id),
    enabled: isBuildPlateEnabled && Number.isFinite(id),
    refetchInterval: (query) =>
      query.state.data && isTerminal(query.state.data.status)
        ? false
        : REQUEST_POLL_MS,
  });
}

/** Every plate request, newest first (Orders and Notifications). */
export function usePlateRequests() {
  return useQuery({
    queryKey: QUERY_KEYS.customer.plate.list,
    queryFn: PlateService.list,
    enabled: isBuildPlateEnabled,
    refetchInterval: LIST_POLL_MS,
    meta: { suppressGlobalError: true },
  });
}

function useRequestMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<PlateRequest>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (request) => {
      queryClient.setQueryData(
        QUERY_KEYS.customer.plate.detail(request.id),
        request,
      );
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.plate.list,
      });
      if (request.status === "confirmed") {
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.customer.orders.all,
        });
      }
    },
    onError: (error) => {
      const text = getApiMessage(error) ?? (error as Error).message;
      if (text) notifyInfo({ message: text });
      else handleApiError(error);
    },
    meta: { suppressGlobalError: true },
  });
}

export const useSendPlate = () =>
  useRequestMutation((input: SendPlateInput) => PlateService.send(input));

export const useCancelPlate = () =>
  useRequestMutation((id: number) => PlateService.cancel(id));

export const usePayPlate = () =>
  useRequestMutation(({ id, payment }: { id: number; payment: PlatePayment }) =>
    PlateService.pay(id, payment),
  );
