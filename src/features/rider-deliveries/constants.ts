import { HANDLING_TAG_INFO } from "~/components/ui/handling-tag";
import type { DeliveryItemType, DeliverySize, HandlingTag } from "./types";

/** Every handling tag with its icon and one-line instruction (shared). */
export const HANDLING_TAGS = HANDLING_TAG_INFO;

/** Which tags matter most, so cards can show the top two. */
export const HANDLING_PRIORITY: HandlingTag[] = [
  "hot",
  "fragile",
  "liquid",
  "cold",
  "upright",
  "heavy",
  "bulky",
  "dry",
];

export const ITEM_TYPE_LABEL: Record<DeliveryItemType, string> = {
  food: "Food",
  product: "Product",
};

export const SIZE_LABEL: Record<DeliverySize, string> = {
  small: "Small",
  medium: "Medium",
  large: "Large",
};

/** Sender note limit (matches the seller and vendor forms). */
export const HANDLING_NOTE_MAX = 140;
