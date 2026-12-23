import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import { handleApiError } from "~/lib/utils/error-handler";
import FoodService from "./api";
import type { Dish, SearchParams, VendorMenu } from "./types";

export function useHome() {
  return useQuery({
    queryKey: QUERY_KEYS.customer.home,
    queryFn: FoodService.home,
    staleTime: 60_000,
  });
}

export function useCategories() {
  return useQuery({
    queryKey: QUERY_KEYS.customer.categories,
    queryFn: FoodService.categories,
    staleTime: 10 * 60_000,
  });
}

export function useMenu(vendorId: number) {
  return useQuery({
    queryKey: QUERY_KEYS.customer.menu(vendorId),
    queryFn: () => FoodService.menu(vendorId),
    enabled: Number.isFinite(vendorId),
    staleTime: 60_000,
  });
}

export function useDish(id: number) {
  return useQuery({
    queryKey: QUERY_KEYS.customer.dish(id),
    queryFn: () => FoodService.dish(id),
    enabled: Number.isFinite(id),
    staleTime: 60_000,
  });
}

export function useSearch(params: SearchParams) {
  return useQuery({
    queryKey: QUERY_KEYS.customer.search(params),
    queryFn: () => FoodService.search(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** Every food vendor of the chosen school (Home "See all"). */
export function useVendors() {
  return useQuery({
    queryKey: QUERY_KEYS.customer.vendors,
    queryFn: FoodService.vendors,
    staleTime: 60_000,
  });
}

export function useTrending() {
  return useQuery({
    queryKey: QUERY_KEYS.customer.trending,
    queryFn: FoodService.trending,
    staleTime: 10 * 60_000,
  });
}

interface FavouriteInput {
  id: number;
  /** Current state; the real API has separate add and remove routes. */
  isFavourite: boolean;
}

/**
 * Heart toggles. Optimistic on the screen that shows the heart (the dish or
 * the vendor menu), rolled back on error, then everything that shows hearts
 * is refetched (docs/optimistic-updates.md).
 */
function useFavouriteToggle(
  call: (id: number, isFavourite: boolean) => Promise<boolean>,
  kind: "dish" | "vendor",
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isFavourite }: FavouriteInput) => call(id, isFavourite),
    meta: { suppressGlobalError: true },
    onMutate: async ({ id, isFavourite }: FavouriteInput) => {
      const key =
        kind === "dish"
          ? QUERY_KEYS.customer.dish(id)
          : QUERY_KEYS.customer.menu(id);
      await queryClient.cancelQueries({ queryKey: key });
      if (kind === "dish") {
        const previous = queryClient.getQueryData<Dish>(key);
        if (previous) {
          queryClient.setQueryData<Dish>(key, {
            ...previous,
            isFavourite: !isFavourite,
          });
        }
        return { key, previous };
      }
      const previous = queryClient.getQueryData<VendorMenu>(key);
      if (previous) {
        queryClient.setQueryData<VendorMenu>(key, {
          ...previous,
          vendor: { ...previous.vendor, isFavourite: !isFavourite },
        });
      }
      return { key, previous };
    },
    onError: (error, _input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(context.key, context.previous);
      }
      handleApiError(error);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.menus,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.dishes,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.home,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.searches,
      });
    },
  });
}

export const useToggleVendorFavourite = () =>
  useFavouriteToggle(FoodService.toggleVendorFavourite, "vendor");
export const useToggleDishFavourite = () =>
  useFavouriteToggle(FoodService.toggleDishFavourite, "dish");
