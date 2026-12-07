import { Text as RNText, type TextProps as RNTextProps } from "react-native";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "~/lib/utils/helpers";

// DM Sans is the only text family and has one family per weight on React
// Native, so weights are picked via `font-sans-*` classes. Sizes and line
// heights come from the type scale in `src/lib/design-tokens.ts` (`text-title`,
// `text-heading`... in tailwind.config.ts). Figures are tabular everywhere so
// prices, counts and times never jitter. Use this component (instead of
// react-native's Text) so every string gets the app font and a default colour.
const textVariants = cva("font-sans text-foreground tabular-nums", {
  variants: {
    variant: {
      // Splash and hero titles (32/38 bold).
      display: "font-sans-bold text-display",
      // Root-tab title (28/34 bold) — ScreenHeader.
      screenTitle: "font-sans-bold text-screen-title tracking-[-0.3px]",
      // Pushed-screen title (20/26 bold, centred by ScreenHeader).
      headerTitle: "font-sans-bold text-[20px] leading-[26px]",
      // Bottom-sheet title (22/28 bold).
      sheetTitle: "font-sans-bold text-title",
      // Section and OTP titles (22/28 bold).
      title: "font-sans-bold text-title",
      // Card and list headings (17/24 bold).
      heading: "font-sans-bold text-heading",
      body: "text-body",
      // Field labels (14/18 semibold).
      label: "font-sans-semibold text-label",
      // Secondary line under a row title (13/18 medium, muted).
      meta: "font-sans-medium text-meta text-muted-foreground",
      caption: "text-caption text-muted-foreground",
      // Button label (19/24 bold; 17 for secondary buttons).
      button: "font-sans-bold text-button",
      link: "font-sans-bold text-label text-brand-text",
    },
    tone: {
      default: "",
      muted: "text-muted-foreground",
      brand: "text-brand-text",
      error: "text-destructive-text",
      success: "text-success-text",
    },
  },
  defaultVariants: { variant: "body", tone: "default" },
});

export type TextVariantProps = VariantProps<typeof textVariants>;

interface TextProps extends RNTextProps, TextVariantProps {
  className?: string;
}

export function Text({ variant, tone, className, ...props }: TextProps) {
  return (
    <RNText
      className={cn(textVariants({ variant, tone }), className)}
      {...props}
    />
  );
}

export { textVariants };
