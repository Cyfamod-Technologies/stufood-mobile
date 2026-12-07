import { View } from "react-native";
import { LogoMark, LogoWordmark } from "~/components/logo";
import { Text } from "~/components/ui/text";
import { isVendorApp } from "~/lib/config/features";

interface BrandMarkProps {
  size?: number;
  /** Orange glow under the tile (login hero, splash). */
  glow?: boolean;
}

// The Stufood cart mark on a rounded tile, matching each app's icon: white
// tile in the customer app, dark tile in the vendor app.
export function BrandMark({ size = 40, glow }: BrandMarkProps) {
  return (
    <LogoMark
      size={size}
      tile={isVendorApp ? "dark" : "white"}
      glow={glow}
      accessibilityLabel="Stufood"
    />
  );
}

interface VendorChipProps {
  /** Larger variant used on the splash screen. */
  large?: boolean;
}

export function VendorChip({ large }: VendorChipProps) {
  return (
    <View
      className={
        large
          ? "rounded-full border-[1.5px] border-tint-border bg-tint px-3.5 py-1"
          : "rounded-full border border-tint-border bg-tint px-[9px] py-[3px]"
      }
    >
      <Text
        allowFontScaling={false}
        className="font-logo-extrabold text-brand-text"
        style={
          large
            ? { fontSize: 12, lineHeight: 16, letterSpacing: 3 }
            : { fontSize: 11, lineHeight: 14, letterSpacing: 1.5 }
        }
      >
        VENDOR
      </Text>
    </View>
  );
}

// Welcome-screen lockup: tile + "Stufood" wordmark + VENDOR chip.
export function VendorLockup() {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Stufood Vendor logo"
      className="flex-row items-center gap-2.5"
    >
      <LogoMark size={40} tile="dark" />
      <LogoWordmark size={26} />
      <VendorChip />
    </View>
  );
}
