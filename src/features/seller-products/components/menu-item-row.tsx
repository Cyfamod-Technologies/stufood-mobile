import { memo, useState } from "react";
import { Image, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useThemeColors } from "~/lib/colors";
import { Text } from "~/components/ui/text";
import { Toggle } from "~/components/ui/toggle";
import type { SellerProduct } from "../types";
import {
  availabilityLine,
  formatListPrice,
  isFoodSoldOut,
  rowBadge,
} from "../utils";

interface MenuItemRowProps {
  product: SellerProduct;
  onTogglePublished: (product: SellerProduct, next: boolean) => void;
  onDelete: (product: SellerProduct) => void;
  /** Opens the edit form (tap on the photo, name or details). */
  onEdit?: (product: SellerProduct) => void;
  /** True while this row's publish request is in flight. */
  busy?: boolean;
}

// One dish: photo, name, price, availability (green Available / red Sold out /
// amber while awaiting approval), the Published switch and a delete button.
// Tapping the photo or text opens the edit form.
function MenuItemRowBase({
  product,
  onTogglePublished,
  onDelete,
  onEdit,
  busy,
}: MenuItemRowProps) {
  const colors = useThemeColors();
  const [imageFailed, setImageFailed] = useState(false);
  const badge = rowBadge(product);
  const showImage = Boolean(product.thumbnail_img) && !imageFailed;
  const soldOut = isFoodSoldOut(product);
  const awaiting = product.approved === false;
  const status = awaiting
    ? "Awaiting approval"
    : soldOut
      ? "Sold out"
      : "Available";

  return (
    <View className="flex-row items-center gap-3 border-b border-divider py-3">
      <Pressable
        onPress={onEdit ? () => onEdit(product) : undefined}
        disabled={!onEdit}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${product.name}`}
        className="min-w-0 flex-1 flex-row items-center gap-3 active:opacity-80"
      >
        <View className="h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-[14px] border border-tint-border bg-tint">
          {showImage ? (
            <Image
              source={{ uri: product.thumbnail_img }}
              className="h-full w-full"
              resizeMode="cover"
              onError={() => setImageFailed(true)}
              accessibilityIgnoresInvertColors
            />
          ) : (
            <Ionicons
              name="restaurant-outline"
              size={25}
              color={colors["brand-text"]}
            />
          )}
        </View>

        <View className="min-w-0 flex-1 gap-0.5">
          <View className="flex-row items-center gap-1.5">
            <Text
              className="shrink font-sans-bold text-[15px] leading-5"
              numberOfLines={2}
            >
              {product.name}
            </Text>
            {product.featured ? (
              <Ionicons
                name="star"
                size={14}
                color={colors.primary}
                accessibilityLabel="Featured"
              />
            ) : null}
          </View>
          <Text
            className="font-sans-bold text-sm text-brand-text"
            numberOfLines={1}
          >
            {formatListPrice(product.price)}
          </Text>
          <Text
            className={
              awaiting
                ? "font-sans-semibold text-xs text-warning-text"
                : soldOut
                  ? "font-sans-semibold text-xs text-destructive-text"
                  : "font-sans-semibold text-xs text-success-text"
            }
          >
            {status}
            {badge.tone === "warning" && !awaiting ? ` · ${badge.label}` : ""}
          </Text>
          <Text variant="caption" numberOfLines={1}>
            {availabilityLine(product)}
          </Text>
        </View>
      </Pressable>

      <Toggle
        value={product.status}
        onValueChange={(next) => onTogglePublished(product, next)}
        disabled={busy}
        label={`Published, ${product.name}`}
      />
      <Pressable
        onPress={() => onDelete(product)}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${product.name}`}
        hitSlop={6}
        className="h-11 w-8 items-center justify-center"
      >
        <Ionicons name="trash-outline" size={20} color={colors.subtle} />
      </Pressable>
    </View>
  );
}

export const MenuItemRow = memo(MenuItemRowBase);
