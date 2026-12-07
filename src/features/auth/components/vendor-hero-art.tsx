import type { ComponentProps } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "~/components/ui/text";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";

type IconName = ComponentProps<typeof Ionicons>["name"];
type ChipTone = "brand" | "warning" | "success";

export interface HeroChip {
  icon: IconName;
  label: string;
  value: string;
  tone: ChipTone;
}

const CHIP_TILE: Record<ChipTone, { tile: string; icon: string }> = {
  brand: { tile: "bg-primary", icon: "primary-foreground" },
  warning: { tile: "bg-warning-tint", icon: "warning-text" },
  success: { tile: "bg-success-tint", icon: "success-text" },
};

// Floating white card with a 40px icon tile, a caps label and a value (the
// "MENU LIVE / 24 dishes" chips on the onboarding boards).
export function HeroChipCard({ chip }: { chip: HeroChip }) {
  const colors = useThemeColors();
  const tone = CHIP_TILE[chip.tone];

  return (
    <View
      style={SHADOWS.raised}
      className="flex-row items-center gap-3 rounded-[20px] bg-card py-2.5 pl-2.5 pr-4"
    >
      <View
        className={cn(
          "h-10 w-10 items-center justify-center rounded-xl",
          tone.tile,
        )}
      >
        <Ionicons
          name={chip.icon}
          size={22}
          color={colors[tone.icon as keyof typeof colors]}
        />
      </View>
      <View>
        <Text className="font-sans-semibold text-xs uppercase leading-4 text-muted-foreground">
          {chip.label}
        </Text>
        <Text className="font-sans-bold text-[15px] leading-5">
          {chip.value}
        </Text>
      </View>
    </View>
  );
}

interface VendorHeroArtProps {
  icon: IconName;
  chip?: HeroChip;
  /** Panel height in px. */
  height: number;
  className?: string;
}

// The vendor app ships no photography, so the welcome and intro slides use a
// tinted panel: soft rings, one big icon tile and an optional floating card.
// Decorative only (hidden from screen readers).
export function VendorHeroArt({
  icon,
  chip,
  height,
  className,
}: VendorHeroArtProps) {
  const colors = useThemeColors();

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height }}
      className={cn("overflow-hidden bg-tint", className)}
    >
      <View className="items-center justify-center" style={{ height }}>
        <View className="bg-tint-border/40 absolute h-[420px] w-[420px] rounded-full" />
        <View className="bg-tint-deep/70 absolute h-[300px] w-[300px] rounded-full" />
        <View
          style={SHADOWS.button}
          className="h-[132px] w-[132px] items-center justify-center rounded-[32px] bg-primary"
        >
          <Ionicons
            name={icon}
            size={64}
            color={colors["primary-foreground"]}
          />
        </View>
        <View className="absolute right-12 top-16 h-3.5 w-3.5 rounded-full bg-primary" />
        <View className="absolute left-10 top-24 h-2.5 w-2.5 rounded-full bg-tint-border" />
      </View>
      {chip ? (
        <View className="absolute bottom-8 left-5">
          <HeroChipCard chip={chip} />
        </View>
      ) : null}
    </View>
  );
}
