import { router } from "expo-router";
import { Button } from "~/components/ui/button";
import { HeroBadge } from "~/components/ui/hero-badge";
import { StatusLayout } from "~/features/auth/components/status-layout";

// Shown when an authenticated request is answered with 401 (the session token
// is no longer valid). See src/features/auth/session-expiry.ts.
export function SessionExpiredScreen() {
  return (
    <StatusLayout
      hero={<HeroBadge icon="lock-closed-outline" size={140} />}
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
