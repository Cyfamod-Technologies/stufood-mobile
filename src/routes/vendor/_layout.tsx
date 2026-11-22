import "./global.css";

import { useEffect } from "react";
import { View } from "react-native";
import { Slot, ThemeProvider } from "expo-router";
import { useFonts } from "expo-font";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
  DMSans_800ExtraBold,
} from "@expo-google-fonts/dm-sans";
import {
  Urbanist_700Bold,
  Urbanist_800ExtraBold,
} from "@expo-google-fonts/urbanist";
import {
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from "@expo-google-fonts/playfair-display";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";
import TanstackQueryProvider from "~/providers/tanstack-query";
import { initSentry } from "~/lib/config/sentry";
import { DebugOverlay } from "~/components/debug-overlay";
import { OfflineBanner } from "~/components/offline-banner";
import { ToastHost } from "~/components/ui/toast";
import { OTAUpdateHandler } from "~/components/ota-update-handler";
import { ForceUpdateModal } from "~/components/force-update-modal";
import { isDebugOverlayEnabled } from "~/lib/debug-store";
import { useThemeStore } from "~/lib/stores/theme-store";
import { darkThemeVars, lightThemeVars } from "~/lib/theme-vars";
import { Backdrop } from "~/components/backdrop";
import { transparentNavigationTheme } from "~/lib/navigation-theme";
import { useThemeColors } from "~/lib/colors";
import { registerSessionExpiryHandler } from "~/features/auth/session-expiry";

SplashScreen.preventAutoHideAsync();
initSentry();
// A 401 on an authenticated request lands on the "Session expired" screen.
registerSessionExpiryHandler();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    "DMSans-Regular": DMSans_400Regular,
    "DMSans-Medium": DMSans_500Medium,
    "DMSans-SemiBold": DMSans_600SemiBold,
    "DMSans-Bold": DMSans_700Bold,
    "DMSans-ExtraBold": DMSans_800ExtraBold,
    "PlayfairDisplay-SemiBold": PlayfairDisplay_600SemiBold,
    "PlayfairDisplay-Bold": PlayfairDisplay_700Bold,
    // Logo lettering only.
    "Urbanist-Bold": Urbanist_700Bold,
    "Urbanist-ExtraBold": Urbanist_800ExtraBold,
  });

  const { theme, hydrate } = useThemeStore();
  const palette = useThemeColors();

  const ready = fontsLoaded || fontError != null;

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <TanstackQueryProvider>
          <View
            style={[
              { flex: 1, backgroundColor: palette.background },
              theme === "dark" ? darkThemeVars : lightThemeVars,
            ]}
          >
            <Backdrop />
            <OfflineBanner />
            <ForceUpdateModal />
            <ThemeProvider value={transparentNavigationTheme}>
              <Slot />
            </ThemeProvider>
            <OTAUpdateHandler />
            {isDebugOverlayEnabled ? <DebugOverlay /> : null}
            <ToastHost />
          </View>
        </TanstackQueryProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
