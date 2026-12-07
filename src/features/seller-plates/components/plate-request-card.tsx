import { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { CountdownTimer } from "~/components/ui/countdown-timer";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { SHADOWS } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import {
  PLATE_MODE_LABELS,
  RESPOND_WINDOW_SECONDS,
  REQUEST_STATUS_LABELS,
} from "../constants";
import { useAcceptPlate, useDeclinePlate } from "../hooks";
import type { PlateRequest, PlateRequestStatus } from "../types";
import {
  formatNaira,
  itemCountLabel,
  needsResponse,
  reasonLabel,
  timeAgo,
} from "../utils";
import { ReasonSheet } from "./reason-sheet";

type BadgeVariant = React.ComponentProps<typeof Badge>["variant"];

export const REQUEST_BADGE: Record<PlateRequestStatus, BadgeVariant> = {
  awaiting_vendor: "warning",
  awaiting_payment: "warning",
  confirmed: "default",
  declined: "destructive",
  expired: "neutral",
  payment_expired: "neutral",
  cancelled: "neutral",
};

/** The path of the request screen (a route under the Orders tab). */
export function plateRequestHref(id: number) {
  return {
    pathname: "/orders/plate/[id]",
    params: { id: String(id) },
  } as const;
}

/** One-line result text under a closed request. */
function resultLine(request: PlateRequest): string {
  switch (request.status) {
    case "awaiting_payment":
      return `${itemCountLabel(request)} · ${formatNaira(request.total)} · Accepted ${timeAgo(request.updatedAt)}`;
    case "expired":
      return `${itemCountLabel(request)} · ${formatNaira(request.total)}`;
    default:
      return `${itemCountLabel(request)} · ${formatNaira(request.total)}`;
  }
}

function resultNote(request: PlateRequest): string | null {
  switch (request.status) {
    case "declined":
      return request.decline ? `Reason: ${reasonLabel(request.decline)}` : null;
    case "expired":
      return "Expired, no response";
    case "cancelled":
      return "Cancelled by the customer";
    case "payment_expired":
      return "Customer did not pay in time";
    default:
      return null;
  }
}

// A request in the Orders list. While it needs a response it carries the
// countdown with Decline / Accept right on the card; afterwards it is a quiet
// result card (awaiting payment, declined, expired...). The card opens the
// request screen.
export function PlateRequestCard({ request }: { request: PlateRequest }) {
  const router = useRouter();
  const accept = useAcceptPlate();
  const decline = useDeclinePlate();
  const [declining, setDeclining] = useState(false);
  const open = () => router.push(plateRequestHref(request.id));

  if (needsResponse(request.status)) {
    return (
      <View
        style={SHADOWS.card}
        className="gap-2.5 rounded-card border border-tint-border bg-card p-3.5"
      >
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={`Plate request from ${request.customerName}, ${formatNaira(request.total)}. Opens the request`}
          className="gap-2.5"
        >
          <View className="flex-row items-center gap-2.5">
            <Badge label="Needs response" variant="warning" />
            <View className="flex-1" />
            <CountdownTimer
              endsAt={request.respondBy}
              totalSeconds={RESPOND_WINDOW_SECONDS}
            />
          </View>
          <View>
            <Text variant="heading">
              Plate request · {formatNaira(request.total)}
            </Text>
            <Text variant="meta">
              {request.customerName} · {PLATE_MODE_LABELS[request.mode]} ·{" "}
              {itemCountLabel(request)}
            </Text>
          </View>
        </Pressable>
        <View className="flex-row gap-2">
          <Button
            className="flex-1"
            variant="outline"
            size="sm"
            onPress={() => setDeclining(true)}
          >
            Decline
          </Button>
          <Button
            className="flex-1"
            size="sm"
            loading={accept.isPending}
            onPress={() => accept.mutate(request.id)}
          >
            Accept
          </Button>
        </View>
        <ReasonSheet
          visible={declining}
          onClose={() => setDeclining(false)}
          title="Decline plate"
          confirmLabel="Decline plate"
          loading={decline.isPending}
          items={request.lines.map((l) => ({ id: l.itemId, name: l.name }))}
          onConfirm={(details) =>
            decline.mutate(
              { id: request.id, ...details },
              { onSuccess: () => setDeclining(false) },
            )
          }
        />
      </View>
    );
  }

  const note = resultNote(request);
  return (
    <Pressable
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={`Plate from ${request.customerName}, ${REQUEST_STATUS_LABELS[request.status]}`}
      style={SHADOWS.card}
      className="gap-1 rounded-card border border-card-border bg-card px-3.5 py-3 active:opacity-90"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text
          variant="heading"
          className="flex-1 text-[15px]"
          numberOfLines={1}
        >
          Plate · {request.customerName}
        </Text>
        <Badge
          label={REQUEST_STATUS_LABELS[request.status]}
          variant={REQUEST_BADGE[request.status]}
        />
      </View>
      <Text variant="meta">{resultLine(request)}</Text>
      {note ? (
        <Text
          className={cn(
            "font-sans-semibold text-[13px] leading-[18px]",
            request.status === "declined"
              ? "text-destructive-text"
              : "text-muted-foreground",
          )}
        >
          {note}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function PlateRequestCardSkeleton() {
  return (
    <View className="gap-3 rounded-card border border-card-border bg-card p-3.5">
      <Skeleton className="h-6 w-32 rounded-full" />
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-11 rounded-full" />
    </View>
  );
}
