import { usePressed } from "~/components/ui/use-pressed";
import type { ReactNode } from "react";
import { Pressable, Text, ActivityIndicator, View } from "react-native";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "~/lib/utils/helpers";
import { SHADOWS, useThemeColors } from "~/lib/colors";
import { MOTION } from "~/lib/design-tokens";

// Pill buttons. The default (primary) button is 56px tall with white 19px bold
// text and an orange glow; outline is white with a 1.5px strong border (17px
// bold); soft is the brand tint; sm is 44px (15px bold) and keeps the touch
// target. `dark` is the inverse pill (ink on light, cream on dark). Disabled
// buttons use the neutral track fill with muted text, not a faded colour.
const buttonVariants = cva(
  "flex-row items-center justify-center gap-2 rounded-pill",
  {
    variants: {
      variant: {
        default: "bg-primary active:bg-primary-pressed",
        outline: "border-[1.5px] border-border-strong bg-field active:bg-muted",
        ghost: "bg-transparent active:bg-tint",
        destructive: "bg-destructive-solid active:opacity-90",
        secondary: "bg-secondary active:bg-muted",
        soft: "bg-tint active:bg-tint-deep",
        dark: "bg-inverse active:opacity-90",
      },
      size: {
        default: "min-h-button px-6",
        sm: "min-h-11 px-4",
        lg: "min-h-button px-8",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

const buttonTextVariants = cva("font-sans-bold", {
  variants: {
    variant: {
      default: "text-primary-foreground",
      outline: "text-foreground",
      ghost: "text-foreground",
      destructive: "text-destructive-foreground",
      secondary: "text-secondary-foreground",
      soft: "text-brand-text",
      dark: "text-inverse-foreground",
    },
    size: {
      default: "text-button",
      sm: "text-[15px] leading-5",
      lg: "text-button",
      icon: "text-base",
    },
  },
  compoundVariants: [
    // Only the filled pills use the 19px label (large-text contrast). White,
    // soft and ghost pills at full size use 17px (boards).
    { variant: "outline", size: ["default", "lg"], className: "text-[17px]" },
    { variant: "secondary", size: ["default", "lg"], className: "text-[17px]" },
    { variant: "ghost", size: ["default", "lg"], className: "text-[17px]" },
    { variant: "soft", size: ["default", "lg"], className: "text-[17px]" },
    { variant: "dark", size: ["default", "lg"], className: "text-[17px]" },
  ],
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

interface ButtonProps extends ButtonVariantProps {
  onPress?: () => void;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
  textClassName?: string;
  children: ReactNode;
  icon?: ReactNode;
}

// Maps each button variant to the palette key used for its text/icon color,
// so the ActivityIndicator spinner always matches the button label.
const VARIANT_COLOR_KEY = {
  default: "primary-foreground",
  outline: "foreground",
  ghost: "foreground",
  destructive: "destructive-foreground",
  secondary: "secondary-foreground",
  soft: "brand-text",
  dark: "inverse-foreground",
} as const satisfies Record<
  NonNullable<ButtonVariantProps["variant"]>,
  keyof ReturnType<typeof useThemeColors>
>;

export function Button({
  onPress,
  disabled,
  loading,
  variant,
  size,
  className,
  textClassName,
  children,
  icon,
}: ButtonProps) {
  const colors = useThemeColors();
  const { pressed, handlers } = usePressed();
  const spinnerColor = colors[VARIANT_COLOR_KEY[variant ?? "default"]];
  const inactive = disabled || loading;
  // `disabled` swaps to the neutral track fill; `loading` keeps the variant's
  // own colours so the spinner reads on them.
  const dimmed = Boolean(disabled) && !loading;
  const glows =
    (variant ?? "default") === "default" && size !== "icon" && !dimmed;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy: loading }}
      {...handlers}
      style={[
        glows && !pressed ? SHADOWS.button : undefined,
        // A small press-down so taps feel physical (the glow dims with it).
        pressed && !inactive
          ? { transform: [{ scale: MOTION.pressScale }] }
          : undefined,
      ]}
      className={cn(
        buttonVariants({ variant, size }),
        dimmed && "border-0 bg-secondary active:bg-secondary",
        loading && "opacity-90",
        className,
      )}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {icon && <View>{icon}</View>}
          {typeof children === "string" ? (
            <Text
              className={cn(
                buttonTextVariants({ variant, size }),
                dimmed && "text-muted-foreground",
                textClassName,
              )}
            >
              {children}
            </Text>
          ) : (
            children
          )}
        </>
      )}
    </Pressable>
  );
}

export { buttonVariants, buttonTextVariants };
