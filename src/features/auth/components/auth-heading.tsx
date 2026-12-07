import type { ReactNode } from "react";
import { View } from "react-native";
import { Text } from "~/components/ui/text";

interface AuthHeadingProps {
  title: string;
  subtitle: ReactNode;
  /** "lg": 28px title / 15px body (login, reset). "md": 24px / 15px (compact). */
  size?: "lg" | "md";
}

// Left-aligned screen heading used by the login, forgot-password and reset
// boards.
export function AuthHeading({
  title,
  subtitle,
  size = "lg",
}: AuthHeadingProps) {
  const large = size === "lg";

  return (
    <View className="gap-1.5">
      <Text
        accessibilityRole="header"
        className={
          large
            ? "font-sans-bold text-screen-title"
            : "font-sans-bold text-[24px] leading-[30px]"
        }
        style={{ letterSpacing: -0.3 }}
      >
        {title}
      </Text>
      <Text tone="muted" className="text-[15px] leading-[22px]">
        {subtitle}
      </Text>
    </View>
  );
}
