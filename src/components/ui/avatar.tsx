import { View, Text, Image } from "react-native";
import { cn, getInitials } from "~/lib/utils/helpers";

type AvatarSize = "sm" | "default" | "md" | "lg" | "xl";
type AvatarShape = "circle" | "tile";

interface AvatarProps {
  src?: string | null;
  name?: string;
  size?: AvatarSize;
  /** `tile` is a rounded square (vendor logos, order cards). */
  shape?: AvatarShape;
  className?: string;
}

const sizeStyles: Record<
  AvatarSize,
  { container: string; text: string; px: number }
> = {
  sm: { container: "h-8 w-8", text: "text-xs", px: 32 },
  default: { container: "h-10 w-10", text: "text-sm", px: 40 },
  md: { container: "h-12 w-12", text: "text-[17px]", px: 48 },
  lg: { container: "h-14 w-14", text: "text-xl", px: 56 },
  xl: { container: "h-20 w-20", text: "text-[28px]", px: 80 },
};

// Initials on the brand tint (`accent`), or the photo. Circle by default; the
// tile shape uses the 14px tile radius.
export function Avatar({
  src,
  name,
  size = "default",
  shape = "circle",
  className,
}: AvatarProps) {
  const { container, text, px } = sizeStyles[size];
  const initials = getInitials(name);

  return (
    <View
      className={cn(
        "items-center justify-center overflow-hidden bg-accent",
        shape === "tile" ? "rounded-tile" : "rounded-full",
        container,
        className,
      )}
    >
      {src ? (
        <Image
          source={{ uri: src }}
          style={{ width: px, height: px }}
          resizeMode="cover"
        />
      ) : (
        <Text className={cn("font-sans-bold text-accent-foreground", text)}>
          {initials}
        </Text>
      )}
    </View>
  );
}
