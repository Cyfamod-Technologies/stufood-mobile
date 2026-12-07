import { View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { cn } from "~/lib/utils/helpers";
import { LOGO_COLORS, SHADOWS } from "~/lib/colors";
import { useThemeStore } from "~/lib/stores/theme-store";
import { Text } from "~/components/ui/text";

export type LogoSize = "xs" | "sm" | "default" | "lg" | "xl";
export type LogoVariant = "default" | "icon";
export type LogoLayout = "stacked" | "inline";
/**
 * Plate behind the cart mark. "none" (default) draws the bare mark; the other
 * three put it on a rounded tile, like the app icons.
 */
export type LogoTile = "none" | "brand" | "white" | "dark";

interface LogoProps {
  size?: LogoSize;
  /** "icon" shows the cart mark only. */
  variant?: LogoVariant;
  /** "stacked" (default): mark above the wordmark. "inline": mark beside it. */
  layout?: LogoLayout;
  /**
   * Show the VENDOR pill under/next to the wordmark. Defaults to on in the
   * vendor build (EXPO_PUBLIC_ROUTE=vendor) and off in the customer build.
   */
  vendor?: boolean;
  /** Orange glow under the mark (login / splash). */
  glow?: boolean;
  className?: string;
  /** Extra classes for the wordmark's wrapper (spacing, opacity). */
  textClassName?: string;
}

// Stufood brand mark: a speeding shopping cart (orange speed lines) carrying an
// orange graduation cap, with a fork and spoon in the basket. Drawn in a
// 108 x 89 unit box (see assets/brand/logo/stufood-mark.svg, the master art).
const MARK = {
  box: { x: 2.3, y: 6, w: 108.2, h: 89.4 },
  stroke: 9,
  cart: "M25 20H36L49.5 76H97",
  basket: "M39.86 36H106L98.5 61H45.9",
  wheels: [
    { cx: 58, cy: 89, r: 6.4 },
    { cx: 90, cy: 89, r: 6.4 },
  ],
  speed: [
    "M4.35 37.81L26.35 36.31A3.7 3.7 0 1 1 26.35 43.69L4.35 42.19A2.2 2.2 0 0 1 4.35 37.81Z",
    "M12.79 48.31L28.55 46.82A3.7 3.7 0 1 1 28.55 54.18L12.79 52.69A2.2 2.2 0 0 1 12.79 48.31Z",
    "M21.17 58.83L30.84 57.34A3.7 3.7 0 1 1 30.84 64.66L21.17 63.17A2.2 2.2 0 0 1 21.17 58.83Z",
  ],
  capTop:
    "M49 17.5Q49 16 50.5 15.4L71.4 6.6Q73 6 74.6 6.6L95.5 15.4Q97 16 95.5 16.6L74.6 25.4Q73 26 71.4 25.4L50.5 16.6Q49 16.5 49 17.5Z",
  capBand:
    "M60 20L60 28Q60 31.5 63.5 31.5L82.5 31.5Q86 31.5 86 28L86 20L73 25.5Z",
  tassel: "M73 16L93 16V25",
  tasselEnd: { cx: 93, cy: 26.5, r: 2.7 },
  fork: "M61.6 42.5V47.5Q61.6 52 66 52Q70.4 52 70.4 47.5V42.5M66 42.5V57",
  spoonHead: { cx: 84, cy: 46.5, rx: 4.2, ry: 5.2 },
  spoonStem: "M84 49V57",
} as const;

// "Stufood" in Urbanist Black Italic, converted to paths so it renders the same
// on every platform. Box is 326.91 x 72.3 units at a 92-unit font size.
const WORDMARK = {
  w: 326.91,
  h: 72.3,
  fontSize: 92,
  stu: "M22.95 71.8Q17.52 71.8 12.78 70.07Q8.05 68.35 4.8 65.1Q1.56 61.86 0.5 57.35L14.16 52.57Q14.44 53.9 15.84 55.14Q17.25 56.39 19.57 57.19Q21.89 58 24.88 58Q27.64 58 30.2 57.19Q32.75 56.39 34.47 54.96Q36.2 53.53 36.47 51.65Q36.75 49.72 35.32 48.45Q33.9 47.19 31.55 46.43Q29.21 45.67 26.68 45.3Q19.82 44.29 14.62 41.96Q9.43 39.64 6.78 35.55Q4.14 31.45 5.01 25.15Q5.88 19.13 9.93 14.59Q13.98 10.06 19.91 7.53Q25.85 5 32.33 5Q37.76 5 42.5 6.73Q47.24 8.45 50.53 11.72Q53.82 14.99 54.78 19.54L41.12 24.23Q40.84 22.9 39.44 21.68Q38.04 20.46 35.72 19.68Q33.39 18.9 30.4 18.9Q27.73 18.85 25.16 19.68Q22.58 20.51 20.83 21.93Q19.09 23.36 18.81 25.15Q18.49 27.64 19.78 28.85Q21.06 30.07 23.43 30.58Q25.8 31.09 28.61 31.5Q35.09 32.47 40.31 34.95Q45.54 37.43 48.32 41.57Q51.1 45.71 50.27 51.65Q49.45 57.67 45.42 62.2Q41.4 66.74 35.46 69.27Q29.53 71.8 22.95 71.8ZM85.23 38.4H77.41L72.91 70.6H59.11L63.61 38.4H57.63L59.57 24.6H65.55L67.57 10.16H81.37L79.35 24.6H87.17ZM88.59 53.9 92.69 24.6H106.49L102.9 50.04Q102.62 52.2 103.43 53.97Q104.23 55.74 105.86 56.78Q107.5 57.81 109.61 57.81Q111.78 57.81 113.69 56.78Q115.59 55.74 116.88 53.97Q118.17 52.2 118.45 50.04L122.03 24.6H135.83L129.44 70.6H115.64L116.01 67.61Q113.43 69.59 110.33 70.69Q107.22 71.8 103.96 71.8Q99.03 71.8 95.31 69.38Q91.58 66.97 89.74 62.92Q87.9 58.87 88.59 53.9Z",
  food: "M160.26 16.23 159.06 24.6H170.93L169 38.4H157.13L152.62 70.6H138.82L143.33 38.4H139.01L140.94 24.6H145.26L146.46 16.23Q147.06 11.9 149.7 8.34Q152.35 4.77 156.24 2.63Q160.12 0.5 164.49 0.5Q167.67 0.5 170.61 1.81Q173.55 3.12 175.58 5.92L164.26 15.68Q164.12 14.99 163.62 14.64Q163.11 14.3 162.56 14.3Q161.73 14.3 161.04 14.85Q160.35 15.4 160.26 16.23ZM190.53 71.8Q184.18 71.8 179.42 68.53Q174.66 65.26 172.34 59.77Q170.01 54.27 170.93 47.6Q171.62 42.54 174.04 38.15Q176.45 33.75 180.09 30.42Q183.72 27.08 188.16 25.2Q192.6 23.31 197.34 23.31Q203.68 23.31 208.44 26.58Q213.21 29.84 215.55 35.36Q217.9 40.88 216.93 47.6Q216.24 52.61 213.83 56.98Q211.41 61.35 207.78 64.69Q204.14 68.02 199.73 69.91Q195.31 71.8 190.53 71.8ZM192.46 58Q195.08 58 197.36 56.57Q199.64 55.14 201.2 52.77Q202.76 50.41 203.13 47.6Q203.55 44.7 202.63 42.31Q201.71 39.92 199.8 38.51Q197.89 37.11 195.4 37.11Q192.83 37.11 190.53 38.56Q188.23 40.01 186.69 42.4Q185.15 44.79 184.73 47.6Q184.32 50.54 185.26 52.89Q186.2 55.24 188.09 56.62Q189.98 58 192.46 58ZM240.21 71.8Q233.86 71.8 229.1 68.53Q224.34 65.26 222.01 59.77Q219.69 54.27 220.61 47.6Q221.3 42.54 223.72 38.15Q226.13 33.75 229.77 30.42Q233.4 27.08 237.84 25.2Q242.28 23.31 247.02 23.31Q253.36 23.31 258.12 26.58Q262.89 29.84 265.23 35.36Q267.58 40.88 266.61 47.6Q265.92 52.61 263.51 56.98Q261.09 61.35 257.46 64.69Q253.82 68.02 249.41 69.91Q244.99 71.8 240.21 71.8ZM242.14 58Q244.76 58 247.04 56.57Q249.32 55.14 250.88 52.77Q252.44 50.41 252.81 47.6Q253.23 44.7 252.31 42.31Q251.39 39.92 249.48 38.51Q247.57 37.11 245.08 37.11Q242.51 37.11 240.21 38.56Q237.91 40.01 236.37 42.4Q234.83 44.79 234.41 47.6Q234 50.54 234.94 52.89Q235.88 55.24 237.77 56.62Q239.66 58 242.14 58ZM312.61 1.6H326.41L316.75 70.6H302.95L303.55 66.37Q301.07 68.76 297.94 70.28Q294.81 71.8 291.08 71.8Q286.07 71.8 281.95 69.91Q277.84 68.02 274.98 64.69Q272.13 61.35 270.87 56.98Q269.6 52.61 270.29 47.6Q270.98 42.59 273.49 38.22Q276 33.85 279.79 30.51Q283.59 27.18 288.23 25.29Q292.88 23.4 297.89 23.4Q301.62 23.4 304.31 24.9Q307 26.39 308.79 28.83ZM293.11 58.55Q295.96 58.55 298.51 57.08Q301.07 55.6 302.81 53.12Q304.56 50.64 304.98 47.6Q305.39 44.56 304.36 42.08Q303.32 39.6 301.18 38.12Q299.04 36.65 296.19 36.65Q293.34 36.65 290.81 38.12Q288.28 39.6 286.58 42.08Q284.87 44.56 284.46 47.6Q284.05 50.64 285.06 53.12Q286.07 55.6 288.19 57.08Q290.3 58.55 293.11 58.55Z",
} as const;

// Share of a tile the mark fills, and the tile's corner radius (as in the app
// icons in assets/brand/).
const TILE_MARK_SHARE = 0.74;
const TILE_RADIUS = 0.225;

const IS_VENDOR_BUILD = process.env.EXPO_PUBLIC_ROUTE === "vendor";

// mark: mark px (square box); text: wordmark font px; pill: VENDOR pill font px.
// Anchors from the boards: default = Welcome lockup (40 / 26), lg = Login
// (52+), xl = Splash lockup (44px wordmark), min mark 24px.
const SIZES: Record<
  LogoSize,
  { mark: number; text: number; pill: number; gap: number }
> = {
  xs: { mark: 24, text: 20, pill: 9, gap: 6 },
  sm: { mark: 32, text: 24, pill: 10, gap: 6 },
  default: { mark: 40, text: 26, pill: 11, gap: 8 },
  lg: { mark: 56, text: 34, pill: 12, gap: 10 },
  xl: { mark: 96, text: 44, pill: 12, gap: 16 },
};

/** Ink for bare art: near-black in light theme, white in dark theme. */
function useLogoInk() {
  const isDark = useThemeStore((s) => s.theme) === "dark";
  return isDark ? LOGO_COLORS.white : LOGO_COLORS.ink;
}

interface LogoMarkProps {
  /** Size of the (square) mark box in px (24 minimum). */
  size?: number;
  tile?: LogoTile;
  glow?: boolean;
  /** Mark on a dark surface: a "dark" tile lightens to stay visible. */
  onDark?: boolean;
  accessibilityLabel?: string;
}

/** The cart mark. Decorative unless an accessibilityLabel is given. */
export function LogoMark({
  size = 40,
  tile = "none",
  glow,
  onDark,
  accessibilityLabel,
}: LogoMarkProps) {
  const themeInk = useLogoInk();

  // tile fill, mark ink (cart, cap band), mark accent (speed lines, cap board)
  const palette = {
    none: {
      plate: undefined,
      ink: onDark ? LOGO_COLORS.white : themeInk,
      accent: LOGO_COLORS.accent,
    },
    white: {
      plate: LOGO_COLORS.white,
      ink: LOGO_COLORS.ink,
      accent: LOGO_COLORS.accent,
    },
    dark: {
      plate: onDark ? LOGO_COLORS.inkOnDark : LOGO_COLORS.ink,
      ink: LOGO_COLORS.white,
      accent: LOGO_COLORS.accent,
    },
    brand: {
      plate: LOGO_COLORS.brand,
      ink: LOGO_COLORS.ink,
      accent: LOGO_COLORS.onBrand,
    },
  }[tile];

  // Square viewBox centred on the mark; tiles add room around it.
  const { x, y, w, h } = MARK.box;
  const side = palette.plate ? w / TILE_MARK_SHARE : w;
  const vbX = x - (side - w) / 2;
  const vbY = y - (side - h) / 2;
  const thin = {
    stroke: palette.ink,
    strokeWidth: 3.6,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    fill: "none",
  } as const;

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={
        accessibilityLabel ? "yes" : "no-hide-descendants"
      }
      style={[
        {
          width: size,
          height: size,
          borderRadius: palette.plate ? size * TILE_RADIUS : 0,
        },
        glow && palette.plate ? SHADOWS.button : undefined,
      ]}
    >
      <Svg width={size} height={size} viewBox={`${vbX} ${vbY} ${side} ${side}`}>
        {palette.plate ? (
          <Rect
            x={vbX}
            y={vbY}
            width={side}
            height={side}
            rx={side * TILE_RADIUS}
            ry={side * TILE_RADIUS}
            fill={palette.plate}
          />
        ) : null}
        <G>
          {MARK.speed.map((d) => (
            <Path key={d} d={d} fill={palette.accent} />
          ))}
          <Path
            d={MARK.cart}
            stroke={palette.ink}
            strokeWidth={MARK.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <Path
            d={MARK.basket}
            stroke={palette.ink}
            strokeWidth={MARK.stroke}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {MARK.wheels.map((wheel) => (
            <Circle key={wheel.cx} {...wheel} fill={palette.ink} />
          ))}
          {/* Fork and spoon read as basket bars below ~32px. */}
          <Path d={MARK.fork} {...thin} />
          <Ellipse {...MARK.spoonHead} fill={palette.ink} />
          <Path d={MARK.spoonStem} {...thin} />
          <Path d={MARK.capBand} fill={palette.ink} />
          <Path d={MARK.capTop} fill={palette.accent} />
          <Path d={MARK.tassel} {...thin} strokeWidth={2.4} />
          <Circle {...MARK.tasselEnd} fill={palette.ink} />
        </G>
      </Svg>
    </View>
  );
}

interface LogoWordmarkProps {
  /** Font size in px the wordmark is drawn at (its cap height is ~0.7x). */
  size?: number;
  /** On a dark surface: "Stu" turns white. Follows the theme by default. */
  onDark?: boolean;
}

/** The "Stufood" wordmark ("Stu" ink, "food" orange). Decorative. */
export function LogoWordmark({ size = 26, onDark }: LogoWordmarkProps) {
  const themeInk = useLogoInk();
  const scale = size / WORDMARK.fontSize;
  const width = WORDMARK.w * scale;
  const height = WORDMARK.h * scale;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width, height }}
    >
      <Svg
        width={width}
        height={height}
        viewBox={`0 0 ${WORDMARK.w} ${WORDMARK.h}`}
      >
        <Path d={WORDMARK.stu} fill={onDark ? LOGO_COLORS.white : themeInk} />
        <Path d={WORDMARK.food} fill={LOGO_COLORS.accent} />
      </Svg>
    </View>
  );
}

export function Logo({
  size = "default",
  variant = "default",
  layout = "stacked",
  vendor = IS_VENDOR_BUILD,
  glow,
  className,
  textClassName,
}: LogoProps) {
  const s = SIZES[size];
  const isIconOnly = variant === "icon";
  const inline = layout === "inline";
  const label = vendor ? "Stufood Vendor" : "Stufood";

  const wordmark = (
    <View className={textClassName}>
      <LogoWordmark size={s.text} />
    </View>
  );

  const pill = vendor ? (
    <View
      className="self-center rounded-pill border border-tint-border bg-tint"
      style={{
        paddingHorizontal: Math.round(s.pill * 0.8),
        paddingVertical: Math.round(s.pill * 0.3),
      }}
    >
      <Text
        accessibilityElementsHidden
        importantForAccessibility="no"
        allowFontScaling={false}
        className="font-logo-extrabold text-brand-text"
        style={{
          fontSize: s.pill,
          lineHeight: Math.round(s.pill * 1.3),
          letterSpacing: s.pill * (inline ? 0.14 : 0.25),
        }}
      >
        VENDOR
      </Text>
    </View>
  ) : null;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label} logo`}
      className={cn(
        inline ? "flex-row items-center" : "flex-col items-center",
        className,
      )}
      style={{ gap: s.gap }}
    >
      <LogoMark size={s.mark} glow={glow} />
      {!isIconOnly && !inline && (
        <View className="items-center" style={{ gap: s.gap * 0.6 }}>
          {wordmark}
          {pill}
        </View>
      )}
      {!isIconOnly && inline && (
        <>
          {wordmark}
          {pill}
        </>
      )}
    </View>
  );
}
