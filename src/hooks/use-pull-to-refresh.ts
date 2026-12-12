import { useState } from "react";

/**
 * Wraps one or more TanStack Query `refetch` functions into a `refreshing`
 * flag and `onRefresh` handler for `RefreshControl`. The spinner stays up
 * until every refetch settles, so screens backed by several queries show one
 * accurate refreshing state (and polling refetches do not spin it).
 */
export function usePullToRefresh(refetchers: (() => Promise<unknown>)[]) {
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all(refetchers.map((refetch) => refetch()));
    } finally {
      setRefreshing(false);
    }
  };

  return { refreshing, onRefresh };
}
