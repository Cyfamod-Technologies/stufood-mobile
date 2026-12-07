import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Circle } from "react-native-svg";
import { Badge } from "~/components/ui/badge";
import { formatCountdown, useCountdown } from "~/components/ui/countdown-timer";
import { QuantityStepper } from "~/components/ui/quantity-stepper";
import { Text } from "~/components/ui/text";
import { FoodThumb } from "~/features/customer-food/components/food-thumb";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { formatNaira } from "~/lib/utils/format";
import type { PlateItem, PlateRequest } from "../types";
import {
  PLATE_WINDOW_SECONDS,
  STATUS_LABEL,
  STATUS_VARIANT,
  lineLabel,
} from "../utils";

// ---- Restaurant screen ----------------------------------------------------

interface PlateFabProps {
  /** Only the icon (the menu is being scrolled). */
  collapsed?: boolean;
  /** Shop closed: grey pill with the opening time. */
  closedLabel?: string | null;
  onPress: () => void;
}

// The floating "Build your plate" button: a dark 56px pill with a utensils
// icon, shrinking to a round button while the menu scrolls. When the shop is
// closed it turns grey, says when it opens and does nothing.
export function PlateFab({ collapsed, closedLabel, onPress }: PlateFabProps) {
  const colors = useThemeColors();

  if (closedLabel !== undefined) {
    return (
      <View
        accessibilityRole="button"
        accessibilityState={{ disabled: true }}
        accessibilityLabel={`Build your plate, unavailable. ${closedLabel ?? "Closed"}`}
        className="h-14 flex-row items-center gap-2 self-end rounded-pill bg-secondary px-[22px]"
      >
        <Ionicons
          name="restaurant-outline"
          size={22}
          color={colors["muted-foreground"]}
        />
        <Text className="font-sans-bold text-base text-muted-foreground">
          {`Build your plate · ${closedLabel ?? "Closed"}`}
        </Text>
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Build your plate"
      style={SHADOWS.raised}
      className={cn(
        "h-14 flex-row items-center justify-center gap-2 self-end rounded-pill bg-inverse active:opacity-90",
        collapsed ? "w-14" : "px-[22px]",
      )}
    >
      <Ionicons
        name="restaurant-outline"
        size={collapsed ? 26 : 22}
        color={colors["inverse-foreground"]}
      />
      {collapsed ? null : (
        <Text className="font-sans-bold text-[17px] text-inverse-foreground">
          Build your plate
        </Text>
      )}
    </Pressable>
  );
}

// "Continue your plate · 3 items | Resume" chip above the button when this shop
// has a saved draft.
export function PlateDraftChip({
  count,
  onPress,
}: {
  count: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Continue your plate, ${count} items`}
      style={SHADOWS.raised}
      className="flex-row items-center gap-2.5 self-end rounded-pill border-[1.5px] border-primary bg-card py-1.5 pl-4 pr-2"
    >
      <Text className="font-sans-bold text-label">
        {`Continue your plate · ${count} ${count === 1 ? "item" : "items"}`}
      </Text>
      <View className="h-8 items-center justify-center rounded-pill bg-primary px-3.5">
        <Text className="font-sans-bold text-label text-primary-foreground">
          Resume
        </Text>
      </View>
    </Pressable>
  );
}

// ---- Builder --------------------------------------------------------------

interface PlateItemRowProps {
  item: PlateItem;
  quantity: number;
  /** The vendor flagged this item after declining a plate. */
  flagged?: boolean;
  onChange: (quantity: number) => void;
}

// One single item in the builder: 64px photo, name, portion, price and a +
// button that becomes a stepper once added. Sold out items are dimmed with a
// grey badge and cannot be added.
export function PlateItemRow({
  item,
  quantity,
  flagged,
  onChange,
}: PlateItemRowProps) {
  const colors = useThemeColors();
  const unavailable = !item.available || Boolean(flagged);

  return (
    <View
      className={cn(
        "flex-row items-center gap-3 border-b border-divider py-3",
        unavailable && "opacity-90",
      )}
    >
      <FoodThumb uri={item.image} size={64} radius={14} dimmed={unavailable} />
      <View
        className={cn("min-w-0 flex-1 gap-0.5", unavailable && "opacity-60")}
      >
        <Text variant="heading" numberOfLines={1}>
          {item.name}
        </Text>
        <Text variant="meta">{item.portion}</Text>
        <Text className="font-sans-bold text-[15px]">
          {formatNaira(item.price)}
        </Text>
        {flagged ? (
          <Text className="font-sans-bold text-caption text-destructive-text">
            The vendor marked this unavailable
          </Text>
        ) : null}
      </View>
      {unavailable ? (
        quantity > 0 ? (
          <Pressable
            onPress={() => onChange(0)}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name}`}
            hitSlop={8}
          >
            <Text className="font-sans-bold text-label text-destructive-text">
              Remove
            </Text>
          </Pressable>
        ) : (
          <Badge label="Sold out" variant="neutral" />
        )
      ) : quantity === 0 ? (
        <Pressable
          onPress={() => onChange(1)}
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name}`}
          className="h-11 w-11 items-center justify-center"
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-tint">
            <Ionicons name="add" size={22} color={colors["brand-text"]} />
          </View>
        </Pressable>
      ) : (
        <QuantityStepper
          value={quantity}
          min={0}
          max={item.maxQuantity}
          onChange={onChange}
        />
      )}
    </View>
  );
}

// ---- Request screens ------------------------------------------------------

interface BigCountdownProps {
  endsAt: number;
  caption: string;
  size?: number;
  onExpire?: () => void;
}

// The large ring on the waiting screen (164px, 12px stroke, 40px digits) and
// its small version on the pay screen. Orange, amber in the last minute. It
// jumps once a second and never animates.
export function BigCountdown({
  endsAt,
  caption,
  size = 164,
  onExpire,
}: BigCountdownProps) {
  const colors = useThemeColors();
  const left = useCountdown(endsAt, onExpire);
  const warn = left <= 60;
  const stroke = Math.round(size * 0.073);
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, left / PLATE_WINDOW_SECONDS));
  const big = size >= 120;

  return (
    <View
      accessibilityRole="timer"
      accessibilityLabel={`${formatCountdown(left)} ${caption}`}
      style={{ width: size, height: size }}
      className="items-center justify-center self-center"
    >
      <Svg
        width={size}
        height={size}
        style={{ transform: [{ rotate: "-90deg" }] }}
      >
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.skeleton}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={warn ? colors.warning : colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - progress)}
        />
      </Svg>
      <View className="absolute inset-0 items-center justify-center">
        <Text
          className={cn(
            "font-sans-bold",
            big ? "text-[40px] leading-[46px]" : "text-label",
            warn && "text-warning-text",
          )}
        >
          {formatCountdown(left)}
        </Text>
        {big ? (
          <Text variant="caption" className="font-sans-semibold">
            {caption}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// The plate in a card: its name, the mode, each line, the subtotal and the
// price-lock note. Shown while waiting and while paying.
export function PlateSummaryCard({ request }: { request: PlateRequest }) {
  const mode =
    request.mode === "delivery"
      ? "Delivery"
      : request.mode === "pickup"
        ? "Pickup"
        : "Dine in";
  return (
    <View
      style={SHADOWS.card}
      className="gap-2.5 rounded-card border border-card-border bg-card p-4"
    >
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="heading" numberOfLines={1} className="flex-1">
          {request.name}
        </Text>
        <Badge
          label={mode}
          variant="neutral"
          icon={request.mode === "delivery" ? "bicycle-outline" : undefined}
        />
      </View>
      {request.lines.map((line) => (
        <View
          key={line.itemId}
          className="flex-row items-center justify-between gap-3"
        >
          <Text className="flex-1 font-sans text-label">{lineLabel(line)}</Text>
          <Text className="font-sans-bold text-label">
            {formatNaira(line.unitPrice * line.quantity)}
          </Text>
        </View>
      ))}
      <View className="h-px bg-divider" />
      <View className="flex-row items-center justify-between">
        <Text variant="heading">Subtotal</Text>
        <Text variant="heading">{formatNaira(request.subtotal)}</Text>
      </View>
      <Text variant="caption">Prices are locked when you send the plate.</Text>
    </View>
  );
}

type EndTone = "error" | "warning" | "success";

const END_TONES: Record<
  EndTone,
  { circle: string; icon: "destructive-text" | "warning-text" | "success-text" }
> = {
  error: { circle: "bg-destructive-tint", icon: "destructive-text" },
  warning: { circle: "bg-warning-tint", icon: "warning-text" },
  success: { circle: "bg-success-tint", icon: "success-text" },
};

interface EndStateProps {
  tone: EndTone;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  title: string;
  message: string;
  children?: ReactNode;
}

// A dead end of the plate flow (declined, expired, payment expired, cancelled):
// a 112px tinted circle with an icon, a 26px title and the explanation. The
// buttons go in an ActionBar under it.
export function EndState({
  tone,
  icon,
  title,
  message,
  children,
}: EndStateProps) {
  const colors = useThemeColors();
  const t = END_TONES[tone];
  return (
    <View className="flex-1 items-center justify-center gap-2.5">
      <View
        className={cn(
          "h-28 w-28 items-center justify-center rounded-full",
          t.circle,
        )}
      >
        <Ionicons name={icon} size={52} color={colors[t.icon]} />
      </View>
      <Text
        accessibilityRole="header"
        className="mt-2 max-w-[320px] text-center font-sans-bold text-[26px] leading-8"
      >
        {title}
      </Text>
      <Text
        tone="muted"
        className="max-w-[300px] text-center text-[15px] leading-[22px]"
      >
        {message}
      </Text>
      {children}
    </View>
  );
}

/** The status pill used on plate cards in Orders. */
export function PlateStatusBadge({
  status,
}: {
  status: PlateRequest["status"];
}) {
  return (
    <Badge label={STATUS_LABEL[status]} variant={STATUS_VARIANT[status]} />
  );
}
