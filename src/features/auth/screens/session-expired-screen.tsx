import { View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { useThemeColors } from "~/lib/colors";
import { StatusLayout } from "~/features/auth/components/status-layout";

// Shown when an authenticated request is answered with 401 (the session token
// is no longer valid). See src/features/auth/session-expiry.ts. Board: a quiet
// grey circle with a lock and a "Signed out" tag, not the orange status hero.
export function SessionExpiredScreen() {
  const colors = useThemeColors();
  return (
    <StatusLayout
      hero={
        <View className="items-center gap-3">
          <View className="h-28 w-28 items-center justify-center rounded-full bg-secondary">
            <Ionicons
              name="lock-closed-outline"
              size={44}
              color={colors["muted-foreground"]}
            />
          </View>
          <Badge label="Signed out" variant="neutral" />
        </View>
      }
      title="Session expired"
      body="For your safety you were logged out. Sign in again to continue."
      footer={
        <Button onPress={() => router.replace("/(auth)/login")}>
          Sign in again
        </Button>
      }
    />
  );
}
