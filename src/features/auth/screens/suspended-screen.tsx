import { router } from "expo-router";
import * as Linking from "expo-linking";
import { Button } from "~/components/ui/button";
import { HeroBadge } from "~/components/ui/hero-badge";
import { SUPPORT_EMAIL } from "~/features/auth/constants";
import { StatusLayout } from "~/features/auth/components/status-layout";
import { notifyInfo } from "~/lib/utils/toast";

// Shown when POST /auth/login answers 401 "User is banned".
export function SuspendedScreen() {
  const contactSupport = async () => {
    try {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}`);
    } catch {
      notifyInfo({
        message: "No email app found",
        description: "Contact Stufood support from your email account.",
      });
    }
  };

  return (
    <StatusLayout
      hero={<HeroBadge icon="ban" tone="error" size={140} />}
      title="Your shop is suspended"
      body="Your seller account has been suspended, so you can't log in right now. Contact Stufood support to find out why and how to get it restored."
      footer={
        <>
          <Button onPress={contactSupport}>Contact support</Button>
          <Button
            variant="outline"
            textClassName="text-[17px]"
            onPress={() => router.replace("/(auth)/login")}
          >
            Back to log in
          </Button>
        </>
      }
    />
  );
}
