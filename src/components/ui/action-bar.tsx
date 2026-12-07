import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SHADOWS } from "~/lib/colors";
import { Text } from "~/components/ui/text";

interface ActionBarProps {
  children: ReactNode;
  /** 12px muted line under the buttons ("You only pay after the vendor accepts."). */
  note?: string;
}

// Pinned white bar at the bottom of a form or detail screen that holds the
// primary action(s) (boards: 12/20 padding, top hairline, soft upward shadow).
// Render it as a sibling after the scrolling content.
export function ActionBar({ children, note }: ActionBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      className="gap-3 border-t border-card-border bg-card px-5 pt-3"
      style={[SHADOWS.bar, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}
    >
      {children}
      {note ? (
        <Text variant="caption" className="text-center">
          {note}
        </Text>
      ) : null}
    </View>
  );
}
