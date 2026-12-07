import type { AppNotification } from "~/features/customer-orders/types";
import type { PlateRequest } from "./types";
import { resolveStatus } from "./utils";

/** "2m", "1h", "3d" since `at`, like the other notifications. */
function ago(at: number, now: number): string {
  const minutes = Math.max(1, Math.round((now - at) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return `${Math.round(hours / 24)}d`;
}

// Every plate event that needs the customer shows up as a notification: the
// vendor accepted (pay within 10 minutes), declined (with the reason), did not
// respond, or the payment window ran out. Built from the plate requests, so it
// matches the order cards; the server's push carries the same text.
export function plateNotifications(
  requests: PlateRequest[],
  now: number,
): AppNotification[] {
  return requests.flatMap((request): AppNotification[] => {
    const status = resolveStatus(request, now);
    const base = {
      orderId: null,
      vendorLogo: null,
      plateId: request.id,
      id: -request.id,
      ago: ago(request.sentAt, now),
    };
    switch (status) {
      case "awaiting_payment":
        return [
          {
            ...base,
            kind: "plate_accepted",
            title: "Plate accepted",
            body: `${request.vendor.name} accepted your plate. Pay within 10 minutes.`,
            unread: true,
          },
        ];
      case "declined":
        return [
          {
            ...base,
            kind: "plate_declined",
            title: "Plate declined",
            body: request.decline
              ? `${request.vendor.name}: ${request.decline.itemNames.length > 0 ? `${request.decline.reason}: ${request.decline.itemNames.join(", ")}` : request.decline.reason}`
              : `${request.vendor.name} couldn't make your plate.`,
            unread: true,
          },
        ];
      case "expired":
        return [
          {
            ...base,
            kind: "plate_expired",
            title: "Plate request expired",
            body: `${request.vendor.name} did not respond in time.`,
            unread: false,
          },
        ];
      case "payment_expired":
        return [
          {
            ...base,
            kind: "plate_expired",
            title: "Payment time ran out",
            body: "Your plate was cancelled. Build it again when you are ready.",
            unread: false,
          },
        ];
      default:
        return [];
    }
  });
}
