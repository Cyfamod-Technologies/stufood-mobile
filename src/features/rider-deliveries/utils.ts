import { HANDLING_PRIORITY } from "./constants";
import type { DeliveryItemType, HandlingTag } from "./types";

/** The `count` most important tags, in priority order. */
export function topHandlingTags(tags: HandlingTag[], count = 2): HandlingTag[] {
  return HANDLING_PRIORITY.filter((tag) => tags.includes(tag)).slice(0, count);
}

/** Every tag in priority order (the detail card lists them all). */
export function sortHandlingTags(tags: HandlingTag[]): HandlingTag[] {
  return topHandlingTags(tags, HANDLING_PRIORITY.length);
}

/** "1 bag", "2 bags", "1 package", "3 packages". */
export function packageLabel(type: DeliveryItemType, count: number): string {
  const noun = type === "food" ? "bag" : "package";
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
