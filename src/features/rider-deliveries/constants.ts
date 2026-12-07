import type { Ionicons } from "@expo/vector-icons";
import type { DeliveryItemType, DeliverySize, HandlingTag } from "./types";

type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

interface HandlingTagInfo {
  label: string;
  icon: IoniconName;
  /** One line telling the rider what to do. */
  instruction: string;
}

/** Every handling tag with its icon and one-line instruction. */
export const HANDLING_TAGS: Record<HandlingTag, HandlingTagInfo> = {
  hot: {
    label: "Hot",
    icon: "flame-outline",
    instruction: "Deliver quickly so it stays hot.",
  },
  cold: {
    label: "Cold",
    icon: "snow-outline",
    instruction: "Keep it cool and out of the sun.",
  },
  liquid: {
    label: "Liquid",
    icon: "water-outline",
    instruction: "Keep it level, it can spill.",
  },
  upright: {
    label: "Keep upright",
    icon: "arrow-up-circle-outline",
    instruction: "Never lay it on its side.",
  },
  fragile: {
    label: "Fragile",
    icon: "warning-outline",
    instruction: "No stacking and no drops.",
  },
  heavy: {
    label: "Heavy",
    icon: "barbell-outline",
    instruction: "Heavy item. Check it fits your vehicle.",
  },
  bulky: {
    label: "Bulky",
    icon: "cube-outline",
    instruction: "Large package. Leave room for it.",
  },
  dry: {
    label: "Keep dry",
    icon: "umbrella-outline",
    instruction: "Keep it away from water and rain.",
  },
};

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
