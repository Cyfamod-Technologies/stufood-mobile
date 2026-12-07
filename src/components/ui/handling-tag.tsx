import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

export type HandlingTagKey =
  "hot" | "cold" | "liquid" | "upright" | "fragile" | "heavy" | "bulky" | "dry";

type Tone = "warning" | "destructive" | "brand" | "neutral";

interface HandlingTagInfo {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  /** One-line instruction for the rider. */
  instruction: string;
  tone: Tone;
}

/** Every handling tag with its icon, tone and one-line instruction. */
export const HANDLING_TAG_INFO: Record<HandlingTagKey, HandlingTagInfo> = {
  hot: {
    label: "Hot",
    icon: "flame-outline",
    instruction: "Deliver quickly so it stays hot.",
    tone: "warning",
  },
  cold: {
    label: "Cold",
    icon: "snow-outline",
    instruction: "Keep it cool and out of the sun.",
    tone: "brand",
  },
  liquid: {
    label: "Liquid",
    icon: "water-outline",
    instruction: "Keep it level, it can spill.",
    tone: "brand",
  },
  upright: {
    label: "Keep upright",
    icon: "arrow-up-circle-outline",
    instruction: "Never lay it on its side.",
    tone: "neutral",
  },
  fragile: {
    label: "Fragile",
    icon: "wine-outline",
    instruction: "No stacking and no drops.",
    tone: "destructive",
  },
  heavy: {
    label: "Heavy",
    icon: "barbell-outline",
    instruction: "Heavy item. Check it fits your vehicle.",
    tone: "neutral",
  },
  bulky: {
    label: "Bulky",
    icon: "cube-outline",
    instruction: "Large package. Leave room for it.",
    tone: "neutral",
  },
  dry: {
    label: "Keep dry",
    icon: "umbrella-outline",
    instruction: "Keep it away from water and rain.",
    tone: "brand",
  },
};

const TONES: Record<
  Tone,
  {
    box: string;
    text: string;
    color: "warning-text" | "destructive-text" | "brand-text" | "neutral-text";
  }
> = {
  warning: {
    box: "border-warning-border bg-warning-tint",
    text: "text-warning-text",
    color: "warning-text",
  },
  destructive: {
    box: "border-destructive-border bg-destructive-tint",
    text: "text-destructive-text",
    color: "destructive-text",
  },
  brand: {
    box: "border-tint-border bg-tint",
    text: "text-brand-text",
    color: "brand-text",
  },
  neutral: {
    box: "border-border bg-secondary",
    text: "text-neutral-text",
    color: "neutral-text",
  },
};

interface HandlingTagProps {
  tag: HandlingTagKey;
  /** Adds the one-line instruction beside the chip (the pickup card). */
  full?: boolean;
  className?: string;
}

// A rider handling tag (Hot, Fragile, Liquid...): a 32px pill with a 16px icon
// and a 13px bold label, toned by how careful the rider has to be. `full` puts
// the instruction beside it. Colour is never the only signal: icon and text
// always say what it is.
export function HandlingTag({ tag, full, className }: HandlingTagProps) {
  const colors = useThemeColors();
  const info = HANDLING_TAG_INFO[tag];
  const t = TONES[info.tone];

  const chip = (
    <View
      accessibilityLabel={`${info.label}. ${info.instruction}`}
      className={cn(
        "h-8 flex-row items-center gap-1.5 self-start rounded-full border px-3",
        t.box,
        !full && className,
      )}
    >
      <Ionicons name={info.icon} size={16} color={colors[t.color]} />
      <Text className={cn("font-sans-bold text-meta", t.text)}>
        {info.label}
      </Text>
    </View>
  );

  if (!full) return chip;

  return (
    <View className={cn("flex-row items-center gap-2.5", className)}>
      {chip}
      <Text variant="meta" className="flex-1 text-foreground">
        {info.instruction}
      </Text>
    </View>
  );
}
