/*
 * Stufood design system — non-colour tokens. See docs/design-system.md.
 *
 * Pure data with no React Native imports, so tailwind.config.ts can load it in
 * Node and expose the same numbers as Tailwind classes (`rounded-card`,
 * `text-heading`, `h-field`...). Colours live in `colors.ts`, shadows too (they
 * cannot be CSS variables on React Native).
 */

/** Corner radii in px. */
export const RADII = {
  checkbox: 8,
  /** Inputs, selects, icon tiles (`rounded-field`, `rounded-tile`). */
  field: 14,
  tile: 14,
  /** Cards, option cards, notices' outer groups. */
  card: 20,
  /** Top corners of a bottom sheet. */
  sheet: 28,
  /** Buttons, badges, chips, tab pill: fully round. */
  pill: 9999,
} as const;

/** Fixed control heights in px. */
export const SIZES = {
  field: 52,
  button: 56,
  buttonSm: 44,
  /** Smallest touch target anywhere. */
  touch: 44,
  badge: 24,
  chip: 40,
  tabPill: { width: 56, height: 30 },
  /** Raised customer Cart button in the tab bar. */
  cartButton: 56,
} as const;

/** 4px base spacing scale. */
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  /** Side padding of every screen (390px canvas, 350px content). */
  screen: 20,
} as const;

/**
 * Type scale: one family (DM Sans), sizes and line heights in px. React Native
 * needs one font family per weight, so `family` is the Tailwind `font-*` suffix
 * (`sans` = Regular 400, `sans-medium` 500, `sans-semibold` 600, `sans-bold`
 * 700, `sans-extrabold` 800).
 */
export const TYPE = {
  display: { size: 32, line: 38, family: "sans-bold", use: "Splash and hero" },
  "screen-title": {
    size: 28,
    line: 34,
    family: "sans-bold",
    use: "Root tab title",
  },
  title: {
    size: 22,
    line: 28,
    family: "sans-bold",
    use: "Sheet titles, section titles",
  },
  heading: {
    size: 17,
    line: 24,
    family: "sans-bold",
    use: "Card and section headings",
  },
  body: { size: 16, line: 24, family: "sans", use: "Default text" },
  label: {
    size: 14,
    line: 18,
    family: "sans-semibold",
    use: "Field labels, links",
  },
  meta: {
    size: 13,
    line: 18,
    family: "sans-medium",
    use: "Row subtitles (muted)",
  },
  caption: { size: 12, line: 16, family: "sans", use: "Hints, helper text" },
  button: {
    size: 19,
    line: 24,
    family: "sans-bold",
    use: "Primary buttons (17 for secondary)",
  },
} as const;

export type TypeToken = keyof typeof TYPE;

/**
 * Motion. Standard ease-out between 150 and 450ms. Every animation needs a
 * reduced-motion fallback: fade only, `MOTION.reduced` long, no movement.
 */
export const MOTION = {
  /** Press, toggle, chip select. */
  fast: 150,
  /** Toast, sheet, banners. */
  standard: 300,
  /** Success pop, splash, onboarding. */
  expressive: 450,
  /** Replacement for any movement when "Reduce motion" is on. */
  reduced: 200,
  /** cubic-bezier(.2, .8, .2, 1) as the four control points. */
  easing: [0.2, 0.8, 0.2, 1] as const,
  /** Button / chip press scale. */
  pressScale: 0.98,
} as const;
