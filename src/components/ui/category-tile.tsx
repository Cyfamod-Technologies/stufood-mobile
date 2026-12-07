import type { ReactNode } from "react";
import { Image, Pressable, View } from "react-native";
import { SHADOWS } from "~/lib/colors";
import { cn } from "~/lib/utils/helpers";
import { Text } from "~/components/ui/text";

interface CategoryTileProps {
  label: string;
  /** The 38px picture or icon inside the tile. */
  children?: ReactNode;
  /** A photo, shown as a 40px circle inside the tile. Wins over children. */
  image?: string | null;
  active?: boolean;
  onPress?: () => void;
}

// Home category: a 64px rounded square (18px radius) with a picture and a 13px
// label under it. Unselected = white with a hairline and a soft shadow; active
// = brand tint with a 1.5px brand border and a bold brand label.
export function CategoryTile({
  label,
  children,
  image,
  active,
  onPress,
}: CategoryTileProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      className="w-[74px] items-center gap-1.5"
    >
      <View
        style={active ? undefined : SHADOWS.card}
        className={cn(
          "h-16 w-16 items-center justify-center rounded-[18px]",
          active
            ? "border-[1.5px] border-primary bg-tint"
            : "border border-card-border bg-card",
        )}
      >
        {image ? (
          <Image
            source={{ uri: image }}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
            className="h-10 w-10 rounded-full"
          />
        ) : (
          children
        )}
      </View>
      <Text
        numberOfLines={1}
        className={cn(
          "text-meta",
          active
            ? "font-sans-bold text-brand-text"
            : "font-sans-medium text-foreground",
        )}
      >
        {label}
      </Text>
    </Pressable>
  );
}
