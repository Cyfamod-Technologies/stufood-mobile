import { View, type ViewProps } from "react-native";
import { cn } from "~/lib/utils/helpers";
import { SHADOWS } from "~/lib/colors";

interface CardProps extends ViewProps {
  className?: string;
}

// The one card / grouped-list surface: `bg-card` + `border-card-border`, 20px
// radius, soft SHADOWS.card. The card style is defined only by those tokens
// (colors.ts) and that shadow, so it can be swapped in a single place. Use
// `className="p-0 overflow-hidden"` for a list of rows, with `divider` lines.
export function Card({ className, children, style, ...props }: CardProps) {
  return (
    <View
      className={cn(
        "rounded-card border border-card-border bg-card p-4",
        className,
      )}
      style={[SHADOWS.card, style]}
      {...props}
    >
      {children}
    </View>
  );
}
