import type { ReactNode } from "react";
import { View } from "react-native";
import { Stack } from "expo-router";
import { Backdrop } from "~/components/backdrop";
import { ContentColumn } from "~/components/content-column";
import type { ContentSize } from "~/hooks/use-responsive";
import { useThemeColors } from "~/lib/colors";

// Form-like screens that get the narrow column wherever they are registered.
const FORM_ROUTES =
  /(^|\/)(address-form|add-food|add-plate-item|new|withdraw|withdraw-done|payout|vehicle|interests|school|appearance|settings|shop-settings|verification|sent|placed|done|all-set)$/;

// Stack for pushed screens: they slide in from the right (and out to the
// right on back, with the iOS swipe-back gesture). Screens draw their own
// header with <ScreenHeader>, so the native header is off.
//
// On tablets every screen is also centred in a max-width column (see
// ContentColumn): "content" by default, "form" for the stack's `size` prop or
// for the single-task form screens in FORM_ROUTES. Phones are unaffected.
//
// Each screen is wrapped in an opaque view with the peach Backdrop, so the
// screen underneath never shows through while one slides over it. Transparent
// modals (a bottom sheet over its parent) are left transparent.
export function PlainStack({
  children,
  size,
}: {
  children?: ReactNode;
  /** Column size for every screen in the stack; default per FORM_ROUTES. */
  size?: ContentSize;
}) {
  const palette = useThemeColors();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "transparent" },
        animation: "slide_from_right",
      }}
      screenLayout={({ children: screen, options, route }) =>
        options.presentation === "transparentModal" ? (
          screen
        ) : (
          <View style={{ flex: 1, backgroundColor: palette.background }}>
            <Backdrop />
            <ContentColumn
              size={size ?? (FORM_ROUTES.test(route.name) ? "form" : "content")}
            >
              {screen}
            </ContentColumn>
          </View>
        )
      }
    >
      {children}
    </Stack>
  );
}
