import type { ReactNode } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { Backdrop } from "~/components/backdrop";
import { useThemeColors } from "~/lib/colors";

// Stack for pushed screens: they slide in from the right (and out to the
// right on back, with the iOS swipe-back gesture). Screens draw their own
// header with <ScreenHeader>, so the native header is off.
//
// Each screen is wrapped in an opaque view with the peach Backdrop, so the
// screen underneath never shows through while one slides over it. Transparent
// modals (a bottom sheet over its parent) are left transparent.
export function PlainStack({ children }: { children?: ReactNode }) {
  const palette = useThemeColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "transparent" },
        animation: "slide_from_right",
      }}
      screenLayout={({ children: screen, options }) =>
        options.presentation === "transparentModal" ? (
          screen
        ) : (
          <View style={{ flex: 1, backgroundColor: palette.background }}>
            <Backdrop />
            {screen}
          </View>
        )
      }
    >
      {children}
    </Stack>
  );
}
