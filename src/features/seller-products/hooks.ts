import { useEffect, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { handleApiError } from "~/lib/utils/error-handler";
import { notifyError } from "~/lib/utils/toast";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import SellerProductService from "./api";
import {
  getApiMessage,
  getValidationErrors,
  isPackageLimitError,
} from "./errors";
import type { ChangeStatusInput, SellerProductsPage } from "./types";
import { flattenCategories } from "./utils";

/** Package-limit failures get a clear message; everything else the default. */
export function reportError(error: unknown) {
  if (isPackageLimitError(error)) {
    notifyError({
      message: "Package limit reached",
      description:
        getApiMessage(error) ?? "Please upgrade your package to continue.",
    });
    return;
  }
  handleApiError(error);
}

/** Value that only updates after `delay` ms without changes (search box). */
export function useDebouncedValue<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/** Infinite list of the shop's food items (10 per page, server-side search). */
export function useMenuItems(search: string) {
  return useInfiniteQuery({
    queryKey: QUERY_KEYS.seller.products.list({
      listing_type: "food",
      search,
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      SellerProductService.list({
        listing_type: "food",
        search: search || undefined,
        page: pageParam,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.meta) {
        return lastPage.meta.current_page < lastPage.meta.last_page
          ? lastPage.meta.current_page + 1
          : undefined;
      }
      // Paginator meta missing: assume a full page means there may be more.
      return lastPage.data.length >= 10 ? allPages.length + 1 : undefined;
    },
  });
}

/** Header count. There is no counts endpoint, so read `meta.total` of the
 * first page. */
export function useMenuCount() {
  return useQuery({
    // `view: "count"` keeps this apart from the infinite list.
    queryKey: QUERY_KEYS.seller.products.list({
      listing_type: "food",
      view: "count",
    }),
    queryFn: () => SellerProductService.list({ listing_type: "food", page: 1 }),
    select: (page) => page.meta?.total,
  });
}

/** Category tree flattened for the picker. */
export function useProductCategories() {
  return useQuery({
    queryKey: QUERY_KEYS.seller.products.categories,
    queryFn: SellerProductService.categories,
    staleTime: 1000 * 60 * 30,
    select: flattenCategories,
  });
}

function isInfinite(data: unknown): data is InfiniteData<SellerProductsPage> {
  return Boolean(
    data &&
    typeof data === "object" &&
    "pages" in data &&
    Array.isArray((data as { pages: unknown }).pages),
  );
}

function isPage(data: unknown): data is SellerProductsPage {
  return Boolean(
    data &&
    typeof data === "object" &&
    "data" in data &&
    Array.isArray((data as { data: unknown }).data),
  );
}

function patchStatus(
  page: SellerProductsPage,
  { id, status }: ChangeStatusInput,
): SellerProductsPage {
  return {
    ...page,
    data: page.data.map((product) =>
      product.id === id ? { ...product, status } : product,
    ),
  };
}

/** Applies the new Published state to every cached list/count page. */
function patchCache(old: unknown, input: ChangeStatusInput): unknown {
  if (isInfinite(old)) {
    return { ...old, pages: old.pages.map((page) => patchStatus(page, input)) };
  }
  if (isPage(old)) return patchStatus(old, input);
  return old;
}

/** Published switch with optimistic update and rollback. */
export function useChangeProductStatus() {
  const queryClient = useQueryClient();
  const listKey = QUERY_KEYS.seller.products.all;

  return useMutation({
    mutationFn: SellerProductService.changeStatus,
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueriesData<unknown>({
        queryKey: listKey,
      });
      queryClient.setQueriesData<unknown>(
        { queryKey: listKey },
        (old: unknown) => patchCache(old, input),
      );
      return { previous };
    },
    onError: (error, _input, context) => {
      context?.previous.forEach(([key, data]) =>
        queryClient.setQueryData(key, data),
      );
      reportError(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listKey }),
  });
}

/**
 * Creates a food item. Validation (422) errors are left for the
 * form to map onto its fields; everything else is reported here.
 */
export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: SellerProductService.create,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.seller.products.all,
      }),
    onError: (error) => {
      if (getValidationErrors(error)) return;
      reportError(error);
    },
  });
}

/** One food item loaded for the edit form (fresh on every open). */
export function useProductForEdit(id: number | null) {
  return useQuery({
    queryKey: QUERY_KEYS.seller.products.detail(id ?? 0),
    queryFn: () => SellerProductService.getForEdit(id as number),
    enabled: id !== null && Number.isFinite(id),
    staleTime: 0,
    gcTime: 0,
    meta: { suppressGlobalError: true },
  });
}

/**
 * Saves an edited food item. Like create, 422 errors are left for the form;
 * the list, count and the item itself are refetched afterwards.
 */
export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: SellerProductService.update,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.seller.products.all,
      }),
    onError: (error) => {
      if (getValidationErrors(error)) return;
      reportError(error);
    },
  });
}

/** Deletes a dish from the menu, then refreshes the list and the count. */
export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: SellerProductService.remove,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.seller.products.all,
      }),
    onError: reportError,
  });
}
