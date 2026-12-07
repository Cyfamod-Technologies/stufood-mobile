import { useState } from "react";
import { router } from "expo-router";
import { Button } from "~/components/ui/button";
import { HeroBadge } from "~/components/ui/hero-badge";
import { enableBiometricUnlock } from "~/features/auth/biometrics";
import { StatusLayout } from "~/features/auth/components/status-layout";
import { setBiometricPrompted } from "~/lib/secure-storage";
import { notifyInfo } from "~/lib/utils/toast";

// Offered once, right after the first successful login on a device that has a
// fingerprint / face sensor. Turning it on stores a flag in secure storage;
// the session token itself stays where it was.
export function EnableFingerprintScreen() {
  const [busy, setBusy] = useState(false);

  const finish = async () => {
    await setBiometricPrompted(true);
    router.replace("/(tabs)");
  };

  const enable = async () => {
    setBusy(true);
    try {
      const outcome = await enableBiometricUnlock();
      if (outcome.ok) {
        router.replace("/(tabs)");
        return;
      }
      if (outcome.reason === "failed") {
        notifyInfo({
          message: "Fingerprint not recognised",
          description: "Try again, or tap Not now and turn it on later.",
        });
      } else if (outcome.reason === "unavailable") {
        notifyInfo({
          message: "Fingerprint isn't available on this device",
          description: "Add a fingerprint in your phone's settings first.",
        });
        await finish();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <StatusLayout
      hero={<HeroBadge icon="finger-print" size={132} />}
      title="Log in faster next time"
      body="Use your fingerprint or Face ID instead of your password. You can turn this off any time in settings."
      footer={
        <>
          <Button onPress={enable} loading={busy}>
            Enable fingerprint
          </Button>
          <Button
            variant="ghost"
            disabled={busy}
            textClassName="text-[17px] text-brand-text underline"
            onPress={finish}
          >
            Not now
          </Button>
        </>
      }
    />
  );
}
