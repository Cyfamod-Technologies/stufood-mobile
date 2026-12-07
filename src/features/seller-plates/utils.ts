import { formatNaira } from "~/features/seller-dashboard/format";
import {
  DECLINE_REASONS,
  OTHER_REASON_MAX,
  PLATE_CATEGORIES,
} from "./constants";
import type {
  DeclineDetails,
  PlateCategoryKey,
  PlateItem,
  PlateRequest,
  PlateRequestStatus,
} from "./types";

export { formatNaira };

export function categoryLabel(key: PlateCategoryKey): string {
  return PLATE_CATEGORIES.find((c) => c.key === key)?.label ?? key;
}

export function reasonLabel(details: DeclineDetails): string {
  const base =
    DECLINE_REASONS.find((r) => r.key === details.reason)?.label ??
    "No reason given";
  return details.reason === "other" && details.note.trim()
    ? `${base}: ${details.note.trim()}`
    : base;
}

/** Statuses where the vendor still has to answer. */
export function needsResponse(status: PlateRequestStatus): boolean {
  return status === "awaiting_vendor";
}

/** Requests that are waiting for the vendor, soonest deadline first. */
export function pendingRequests(requests: PlateRequest[]): PlateRequest[] {
  return requests
    .filter((r) => needsResponse(r.status))
    .sort((a, b) => a.respondBy - b.respondBy);
}

/** "3 items" for a request (portions, not lines). */
export function itemCount(request: PlateRequest): number {
  return request.lines.reduce((total, l) => total + l.quantity, 0);
}

export function itemCountLabel(request: PlateRequest): string {
  const count = itemCount(request);
  return `${count} ${count === 1 ? "item" : "items"}`;
}

/** "2 min ago", "3 h ago": coarse, because the lists are not live. */
export function timeAgo(timestamp: number, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - timestamp) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

/** Group plate items by category, in the fixed category order, empty ones out. */
export function groupItems(
  items: PlateItem[],
): { key: PlateCategoryKey; label: string; items: PlateItem[] }[] {
  return PLATE_CATEGORIES.map((c) => ({
    key: c.key,
    label: c.label,
    items: items.filter((i) => i.category === c.key),
  })).filter((g) => g.items.length > 0);
}

/** Why a decline cannot be sent yet, or null when it can. */
export function declineProblem(details: DeclineDetails): string | null {
  if (details.reason === "item_unavailable" && details.itemIds.length === 0) {
    return "Tick at least one item that is not available.";
  }
  if (details.reason === "other" && !details.note.trim()) {
    return "Write a short reason.";
  }
  if (details.note.length > OTHER_REASON_MAX) {
    return `Keep it under ${OTHER_REASON_MAX} characters.`;
  }
  return null;
}

/** True when a Build your own setup lets customers send a plate. */
export function isBuilderLive(
  enabled: boolean,
  items: PlateItem[] | undefined,
): boolean {
  return enabled && (items ?? []).some((i) => i.available);
}
