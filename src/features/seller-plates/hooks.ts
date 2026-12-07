import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { handleApiError } from "~/lib/utils/error-handler";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import PlatesService from "./api";
import { isPlateRequestsEnabled } from "./config";
import type {
  DeclineInput,
  PlateItem,
  PlateItemInput,
  PlateRequest,
  PlateSettings,
} from "./types";
import { pendingRequests } from "./utils";

/** Poll while the app is open: a new request must reach the vendor quickly.
 * Push notifications (TODO(backend)) make this a fallback, not the channel. */
const REQUESTS_POLL_MS = 15_000;

export function usePlateRequests() {
  return useQuery({
    queryKey: QUERY_KEYS.seller.plates.requests,
    queryFn: PlatesService.listRequests,
    enabled: isPlateRequestsEnabled,
    refetchInterval: REQUESTS_POLL_MS,
    meta: { suppressGlobalError: true },
  });
}

/** Requests waiting for the vendor's answer, soonest deadline first. */
export function useNeedsResponse() {
  const query = usePlateRequests();
  return { ...query, pending: pendingRequests(query.data ?? []) };
}

export function usePlateRequest(id: number) {
  return useQuery({
    queryKey: QUERY_KEYS.seller.plates.request(id),
    queryFn: () => PlatesService.getRequest(id),
    enabled: isPlateRequestsEnabled && Number.isFinite(id),
    meta: { suppressGlobalError: true },
  });
}

function syncRequest(queryClient: QueryClient, next: PlateRequest) {
  queryClient.setQueryData(QUERY_KEYS.seller.plates.request(next.id), next);
  queryClient.setQueryData<PlateRequest[]>(
    QUERY_KEYS.seller.plates.requests,
    (old) => old?.map((r) => (r.id === next.id ? next : r)),
  );
  queryClient.invalidateQueries({
    queryKey: QUERY_KEYS.seller.plates.requests,
  });
}

export function useAcceptPlate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => PlatesService.accept(id),
    meta: { suppressGlobalError: true },
    onSuccess: (next) => syncRequest(queryClient, next),
    onError: (error) => handleApiError(error),
  });
}

export function useDeclinePlate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DeclineInput) => PlatesService.decline(input),
    meta: { suppressGlobalError: true },
    onSuccess: (next) => {
      syncRequest(queryClient, next);
      // Ticked items were also marked sold out.
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.seller.plates.items,
      });
    },
    onError: (error) => handleApiError(error),
  });
}

export function usePlateItems() {
  return useQuery({
    queryKey: QUERY_KEYS.seller.plates.items,
    queryFn: PlatesService.listItems,
    enabled: isPlateRequestsEnabled,
    meta: { suppressGlobalError: true },
  });
}

export function useSavePlateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: PlateItemInput) => PlatesService.saveItem(input),
    meta: { suppressGlobalError: true },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.seller.plates.items,
      }),
    onError: (error) => handleApiError(error),
  });
}

/** The sold-out switch on a plate item. Optimistic (docs/optimistic-updates.md). */
export function useSetPlateItemAvailable() {
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.seller.plates.items;

  return useMutation({
    mutationFn: ({ id, available }: { id: number; available: boolean }) =>
      PlatesService.setItemAvailable(id, available),
    meta: { suppressGlobalError: true },
    onMutate: async ({ id, available }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const snapshot = queryClient.getQueryData<PlateItem[]>(key);
      queryClient.setQueryData<PlateItem[]>(key, (old) =>
        old?.map((i) => (i.id === id ? { ...i, available } : i)),
      );
      return { snapshot };
    },
    onError: (error, _input, context) => {
      queryClient.setQueryData(key, context?.snapshot);
      handleApiError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useDeletePlateItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => PlatesService.deleteItem(id),
    meta: { suppressGlobalError: true },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.seller.plates.items,
      }),
    onError: (error) => handleApiError(error),
  });
}

export function usePlateSettings() {
  return useQuery({
    queryKey: QUERY_KEYS.seller.plates.settings,
    queryFn: PlatesService.getSettings,
    enabled: isPlateRequestsEnabled,
    meta: { suppressGlobalError: true },
  });
}

/** Shop toggle and rules. Optimistic: the switch must feel instant. */
export function useUpdatePlateSettings() {
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.seller.plates.settings;

  return useMutation({
    mutationFn: (patch: Partial<PlateSettings>) =>
      PlatesService.updateSettings(patch),
    meta: { suppressGlobalError: true },
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: key });
      const snapshot = queryClient.getQueryData<PlateSettings>(key);
      queryClient.setQueryData<PlateSettings>(key, (old) =>
        old ? { ...old, ...patch } : old,
      );
      return { snapshot };
    },
    onError: (error, _patch, context) => {
      queryClient.setQueryData(key, context?.snapshot);
      handleApiError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
