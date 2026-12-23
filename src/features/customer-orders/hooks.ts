import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { useIsFocused } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getApiMessage } from "~/features/auth/errors";
import type { ChatMessage, ChatThread } from "./types";
import { handleApiError } from "~/lib/utils/error-handler";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import { notifyInfo, notifySuccess } from "~/lib/utils/toast";
import OrdersService from "./api";
import { isFinished } from "./mappers";

/** Notifications refresh while their screen is open. */
const LIST_POLL_MS = 8_000;
/** Orders poll this often, only while an order is still in progress. */
const ACTIVE_ORDERS_POLL_MS = 25_000;
/** Tracking polls faster than the list so the steps follow the order. Each
 * poll is two requests (details + items) and steps change minutes apart, so
 * 10 s is live enough; it was 3 s (F-068). Revisit when a live rider map
 * ships. */
const TRACKING_POLL_MS = 10_000;
const CHAT_POLL_MS = 3_000;

/** True while the app is in the foreground. */
function useAppActive() {
  const [active, setActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) =>
      setActive(state === "active"),
    );
    return () => sub.remove();
  }, []);
  return active;
}

export function useOrders(tab: "active" | "past") {
  const focused = useIsFocused();
  const appActive = useAppActive();
  return useQuery({
    queryKey: QUERY_KEYS.customer.orders.list(tab),
    queryFn: () => OrdersService.list(tab),
    // The active list only holds open orders (not delivered or cancelled), so
    // poll only while it has one and the screen and app are in front. An idle
    // list does not poll; pull to refresh or refocus still refetches.
    refetchInterval: (query) =>
      tab === "active" &&
      focused &&
      appActive &&
      (query.state.data?.length ?? 0) > 0
        ? ACTIVE_ORDERS_POLL_MS
        : false,
  });
}

export function useOrder(id: number) {
  const focused = useIsFocused();
  const appActive = useAppActive();
  return useQuery({
    queryKey: QUERY_KEYS.customer.orders.detail(id),
    queryFn: () => OrdersService.detail(id),
    enabled: Number.isFinite(id),
    // The vendor can mark the order paid or move it on at any time: read it
    // again on every visit and poll while it is open and on screen.
    refetchOnMount: "always",
    refetchInterval: (query) =>
      focused &&
      appActive &&
      query.state.data &&
      !isFinished(query.state.data.status)
        ? TRACKING_POLL_MS
        : false,
  });
}

export function useTracking(id: number) {
  return useQuery({
    queryKey: QUERY_KEYS.customer.orders.tracking(id),
    queryFn: () => OrdersService.tracking(id),
    enabled: Number.isFinite(id),
    // Stop polling once the order reached a final status.
    refetchInterval: (query) =>
      query.state.data?.finished ? false : TRACKING_POLL_MS,
  });
}

export function useChat(id: number) {
  const focused = useIsFocused();
  const appActive = useAppActive();
  return useQuery({
    queryKey: QUERY_KEYS.customer.orders.chat(id),
    queryFn: () => OrdersService.thread(id),
    enabled: Number.isFinite(id),
    // Poll only while the chat is on screen, and stop after a failure (Retry
    // reloads it) so a broken chat isn't re-requested every few seconds.
    refetchInterval: (query) =>
      focused && appActive && query.state.status !== "error"
        ? CHAT_POLL_MS
        : false,
    retry: 1,
    meta: { suppressGlobalError: true },
  });
}

/** Optimistic send: the bubble shows at once and is rolled back on error. */
export function useSendMessage(orderId: number) {
  const queryClient = useQueryClient();
  const key = QUERY_KEYS.customer.orders.chat(orderId);

  return useMutation({
    mutationFn: (text: string) => OrdersService.sendMessage(orderId, text),
    meta: { suppressGlobalError: true },
    onMutate: async (text) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ChatThread>(key);
      if (previous) {
        const pending: ChatMessage = {
          id: Date.now(),
          mine: true,
          text,
          createdAt: new Date().toISOString(),
        };
        queryClient.setQueryData<ChatThread>(key, {
          ...previous,
          messages: [...previous.messages, pending],
        });
      }
      return { previous };
    },
    onError: (error, _text, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      notifyInfo({
        message: getApiMessage(error) ?? "Message not sent. Try again.",
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: OrdersService.review,
    onSuccess: () => {
      notifySuccess({ message: "Thanks for your review" });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.orders.all,
      });
    },
    onError: (error) => handleApiError(error),
    meta: { suppressGlobalError: true },
  });
}

export function useReorder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: OrdersService.reorder,
    onSuccess: (cart) => {
      // Demo answers with the cart; the real `re-order` does not.
      if (cart) queryClient.setQueryData(QUERY_KEYS.customer.cart, cart);
      else
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.customer.cart,
        });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.home,
      });
    },
    onError: (error) => {
      const text = getApiMessage(error);
      if (text) notifyInfo({ message: text });
      else handleApiError(error);
    },
    meta: { suppressGlobalError: true },
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: QUERY_KEYS.customer.notifications,
    queryFn: OrdersService.notifications,
    refetchInterval: LIST_POLL_MS,
  });
}

export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: OrdersService.markNotificationsRead,
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.notifications,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.customer.home,
      });
    },
    meta: { suppressGlobalError: true },
  });
}
