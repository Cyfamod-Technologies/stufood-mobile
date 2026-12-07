import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import ShopService from "./api";

/** The signed-in seller's shop (name, logo, balance, verification, bank…). */
export function useShopInfo() {
  return useQuery({
    queryKey: QUERY_KEYS.seller.shop,
    queryFn: ShopService.getInfo,
  });
}
