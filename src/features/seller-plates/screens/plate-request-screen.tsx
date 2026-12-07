import { useState } from "react";
import { RefreshControl, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { QueryErrorState } from "~/components/query-error-state";
import { Screen } from "~/components/screen";
import { ActionBar } from "~/components/ui/action-bar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { CountdownTimer } from "~/components/ui/countdown-timer";
import { Notice } from "~/components/ui/notice";
import { ScreenHeader } from "~/components/ui/screen-header";
import { Skeleton } from "~/components/ui/skeleton";
import { Text } from "~/components/ui/text";
import { useThemeColors } from "~/lib/colors";
import { notifySuccess } from "~/lib/utils/toast";
import { ReasonSheet } from "../components/reason-sheet";
import { REQUEST_BADGE } from "../components/plate-request-card";
import {
  PAY_WINDOW_SECONDS,
  PLATE_MODE_LABELS,
  REQUEST_STATUS_LABELS,
  RESPOND_WINDOW_SECONDS,
} from "../constants";
import { useAcceptPlate, useDeclinePlate, usePlateRequest } from "../hooks";
import type { PlateLine, PlateRequest } from "../types";
import {
  categoryLabel,
  formatNaira,
  needsResponse,
  reasonLabel,
  timeAgo,
} from "../utils";

function LineRow({ line, last }: { line: PlateLine; last: boolean }) {
  const colors = useThemeColors();

  return (
    <View
      className={
        last
          ? "flex-row items-center gap-3 py-2.5"
          : "flex-row items-center gap-3 border-b border-divider py-2.5"
      }
    >
      <View className="h-[52px] w-[52px] items-center justify-center rounded-xl border border-tint-border bg-tint">
        <Ionicons
          name="restaurant-outline"
          size={22}
          color={colors["brand-text"]}
        />
      </View>
      <View className="min-w-0 flex-1">
        <Text variant="heading" className="text-[15px]" numberOfLines={1}>
          {line.name}
        </Text>
        <Text variant="meta">
          {categoryLabel(line.category)} · {line.portion} · x{line.quantity}
        </Text>
      </View>
      <Text variant="heading" className="text-[15px]">
        {formatNaira(line.unitPrice * line.quantity)}
      </Text>
    </View>
  );
}

function StatusBand({ request }: { request: PlateRequest }) {
  switch (request.status) {
    case "awaiting_vendor":
      return (
        <View className="flex-row items-center gap-3.5 rounded-card border border-warning-border bg-warning-tint p-3.5">
          <CountdownTimer
            endsAt={request.respondBy}
            totalSeconds={RESPOND_WINDOW_SECONDS}
          />
          <View className="flex-1 gap-1">
            <View className="flex-row">
              <Badge label="Needs response" variant="warning" />
            </View>
            <Text className="text-[13px] leading-[18px] text-warning-text">
              Respond before time runs out. The customer pays only after you
              accept.
            </Text>
          </View>
        </View>
      );
    case "awaiting_payment":
      return (
        <>
          <Notice tone="success" title="Accepted · Awaiting payment">
            Waiting for the customer to pay or choose cash.
          </Notice>
          {request.payBy ? (
            <Card className="flex-row items-center gap-3.5 p-3.5">
              <CountdownTimer
                endsAt={request.payBy}
                totalSeconds={PAY_WINDOW_SECONDS}
              />
              <View className="flex-1">
                <Text variant="heading" className="text-[15px]">
                  Payment window
                </Text>
                <Text variant="meta">Plate expires if not paid in time</Text>
              </View>
            </Card>
          ) : null}
        </>
      );
    case "confirmed":
      return (
        <Notice tone="success" title="Paid and confirmed">
          This plate is now a normal order. Prepare it from the Orders list.
        </Notice>
      );
    case "declined":
      return (
        <Notice tone="error" title="You declined this plate">
          {request.decline ? reasonLabel(request.decline) : "No reason given."}
        </Notice>
      );
    case "expired":
      return (
        <Notice tone="warning" title="This request expired">
          Nobody answered within 10 minutes, so the customer was told you did
          not respond.
        </Notice>
      );
    case "payment_expired":
      return (
        <Notice tone="warning" title="Payment expired">
          The customer did not pay in time. The plate was cancelled.
        </Notice>
      );
    case "cancelled":
      return (
        <Notice tone="info" title="Cancelled by the customer">
          Nothing to do. The request is closed.
        </Notice>
      );
  }
}

function RequestSkeleton() {
  return (
    <View className="gap-3.5">
      <Skeleton className="h-24 rounded-card" />
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-52 rounded-card" />
      <Skeleton className="h-8 w-32" />
    </View>
  );
}

// Request detail: status band with the 10:00 countdown, the customer and plate,
// the lines, the customer's note and the total. Decline opens the shared reason
// sheet (ticked items are also marked sold out); Accept locks the price and
// starts the customer's payment window. Closed requests show their result.
export function PlateRequestScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const requestId = Number(id);
  const router = useRouter();
  const colors = useThemeColors();
  const query = usePlateRequest(requestId);
  const accept = useAcceptPlate();
  const decline = useDeclinePlate();
  const [declining, setDeclining] = useState(false);
  const [pulling, setPulling] = useState(false);

  const request = query.data;
  const actionable = request ? needsResponse(request.status) : false;

  const refresh = () => {
    setPulling(true);
    query.refetch().finally(() => setPulling(false));
  };

  const onAccept = () =>
    accept.mutate(requestId, {
      onSuccess: () =>
        notifySuccess({
          message: "Plate accepted",
          description: "The customer has 10 minutes to pay.",
        }),
    });

  let body;
  if (query.isPending) {
    body = <RequestSkeleton />;
  } else if (query.isError || !request) {
    body = (
      <QueryErrorState what="this request" onRetry={() => query.refetch()} />
    );
  } else {
    body = (
      <>
        <StatusBand request={request} />

        <View className="flex-row items-center justify-between gap-3">
          <View className="min-w-0 flex-1">
            <Text variant="heading" numberOfLines={1}>
              {request.customerName}
            </Text>
            <Text variant="meta" numberOfLines={1}>
              Plate name: {request.plateName} · {timeAgo(request.sentAt)}
            </Text>
          </View>
          <Badge
            label={PLATE_MODE_LABELS[request.mode]}
            variant="neutral"
            icon={
              request.mode === "delivery" ? "bicycle-outline" : "walk-outline"
            }
          />
        </View>

        <Card className="px-3.5 py-1.5">
          {request.lines.map((line, index) => (
            <LineRow
              key={line.itemId}
              line={line}
              last={index === request.lines.length - 1}
            />
          ))}
        </Card>

        {request.note ? (
          <View className="rounded-xl bg-muted px-3 py-2.5">
            <Text className="text-[13px] leading-[18px]">
              <Text className="font-sans-bold text-[13px]">Note: </Text>
              {request.note}
            </Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between">
          <Text variant="title">Total</Text>
          <Text
            variant="title"
            accessibilityLabel={`Total ${request.total} naira`}
          >
            {formatNaira(request.total)}
          </Text>
        </View>
        <Text variant="caption">
          Prices were locked when the customer sent the plate. The delivery fee
          is added when they pay.
        </Text>
      </>
    );
  }

  return (
    <View className="flex-1">
      <Screen
        contentContainerStyle={{ gap: 14 }}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <ScreenHeader
          back
          title="Plate request"
          right={
            request ? (
              <Badge
                label={REQUEST_STATUS_LABELS[request.status]}
                variant={REQUEST_BADGE[request.status]}
              />
            ) : undefined
          }
        />
        {body}
      </Screen>
      {request && actionable ? (
        <ActionBar>
          <View className="flex-row gap-2.5">
            <Button
              className="flex-[2]"
              variant="outline"
              disabled={accept.isPending}
              onPress={() => setDeclining(true)}
            >
              Decline
            </Button>
            <Button
              className="flex-[3]"
              loading={accept.isPending}
              onPress={onAccept}
            >
              Accept
            </Button>
          </View>
        </ActionBar>
      ) : request ? (
        <ActionBar>
          <Button variant="outline" onPress={() => router.back()}>
            Back to orders
          </Button>
        </ActionBar>
      ) : null}
      {request ? (
        <ReasonSheet
          visible={declining}
          onClose={() => setDeclining(false)}
          title="Decline plate"
          confirmLabel="Decline plate"
          loading={decline.isPending}
          items={request.lines.map((l) => ({ id: l.itemId, name: l.name }))}
          onConfirm={(details) =>
            decline.mutate(
              { id: requestId, ...details },
              { onSuccess: () => setDeclining(false) },
            )
          }
        />
      ) : null}
    </View>
  );
}
