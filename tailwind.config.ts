import type { Config } from "tailwindcss";
// Relative on purpose: Tailwind loads this file in Node, outside the `~/*` alias.
import { RADII, SIZES, SPACING, TYPE } from "./src/lib/design-tokens";

const px = (n: number) => `${n}px`;

// `text-display`, `text-heading`, ... carry size and line height; the weight is
// the matching `font-*` family (see TYPE[...].family).
const fontSize = Object.fromEntries(
  Object.entries(TYPE).map(([name, t]) => [
    name,
    [px(t.size), { lineHeight: px(t.line) }] as [
      string,
      { lineHeight: string },
    ],
  ]),
);

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  // Tailwind loads this file in Node, where `require` is the supported way to pull in a preset.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        authBackground: "var(--authBackground)",
        field: "var(--field)",
        hint: "var(--hint)",
        subtle: "var(--subtle)",
        pill: "var(--pill)",
        "neutral-text": "var(--neutral-text)",
        control: "var(--control)",
        divider: "var(--divider)",
        card: {
          DEFAULT: "var(--card)",
          foreground: "var(--card-foreground)",
          border: "var(--card-border)",
        },
        skeleton: {
          DEFAULT: "var(--skeleton)",
          highlight: "var(--skeleton-highlight)",
        },
        scrim: "var(--scrim)",
        inverse: {
          DEFAULT: "var(--inverse)",
          foreground: "var(--inverse-foreground)",
        },
        star: "var(--star)",
        popover: {
          DEFAULT: "var(--popover)",
          foreground: "var(--popover-foreground)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          foreground: "var(--primary-foreground)",
          pressed: "var(--primary-pressed)",
        },
        "brand-text": "var(--brand-text)",
        tint: {
          DEFAULT: "var(--tint)",
          border: "var(--tint-border)",
          deep: "var(--tint-deep)",
        },
        secondary: {
          DEFAULT: "var(--secondary)",
          foreground: "var(--secondary-foreground)",
        },
        muted: {
          DEFAULT: "var(--muted)",
          foreground: "var(--muted-foreground)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          foreground: "var(--accent-foreground)",
        },
        destructive: {
          DEFAULT: "var(--destructive)",
          foreground: "var(--destructive-foreground)",
          solid: "var(--destructive-solid)",
          tint: "var(--destructive-tint)",
          text: "var(--destructive-text)",
          border: "var(--destructive-border)",
        },
        success: {
          DEFAULT: "var(--success)",
          tint: "var(--success-tint)",
          text: "var(--success-text)",
          border: "var(--success-border)",
        },
        warning: {
          DEFAULT: "var(--warning)",
          tint: "var(--warning-tint)",
          text: "var(--warning-text)",
          border: "var(--warning-border)",
        },
        border: {
          DEFAULT: "var(--border)",
          strong: "var(--border-strong)",
        },
        input: "var(--input)",
        ring: "var(--ring)",
      },
      // React Native needs one font family per weight (fontWeight is ignored
      // for custom fonts on Android), so pick a weight via the family class:
      // `font-sans-bold`, not `font-bold`. DM Sans is the only text family.
      fontFamily: {
        sans: ["DMSans-Regular"],
        "sans-medium": ["DMSans-Medium"],
        "sans-semibold": ["DMSans-SemiBold"],
        "sans-bold": ["DMSans-Bold"],
        "sans-extrabold": ["DMSans-ExtraBold"],
        // Deprecated: the serif titles are retired. These classes still resolve
        // (to DM Sans) so older screens keep rendering until they are migrated.
        "serif-semibold": ["DMSans-Bold"],
        "serif-bold": ["DMSans-Bold"],
        // The logo keeps its original Urbanist lettering.
        logo: ["Urbanist-Bold"],
        "logo-extrabold": ["Urbanist-ExtraBold"],
      },
      fontSize,
      borderRadius: {
        field: px(RADII.field),
        tile: px(RADII.tile),
        card: px(RADII.card),
        sheet: px(RADII.sheet),
        pill: `${RADII.pill}px`,
        checkbox: px(RADII.checkbox),
      },
      spacing: {
        screen: px(SPACING.screen),
      },
      height: {
        field: px(SIZES.field),
        button: px(SIZES.button),
      },
      minHeight: {
        field: px(SIZES.field),
        button: px(SIZES.button),
      },
    },
  },
  plugins: [],
};

export default config;
