import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { StatusHero } from "~/features/auth/components/status-hero";
import { StatusLayout } from "~/features/auth/components/status-layout";
import { challengeEmail, pendingJoin } from "~/features/auth/platform-join";
import { useStartPlatformJoin } from "~/features/auth/vendor-hooks";

// "You already have a Stuqet account". Opened only by the HTTP 202
// `platform_verification_required` of POST /auth/login (`platform=stufood`),
// which the backend sends after checking the password and which already
// emailed the code. "Verify" checks the challenge is still live
// (POST /seller/platform/verification/status), then opens the code screen.
export function VendorExistingAccountScreen() {
  const [join] = useState(() => pendingJoin.get());
  const send = useStartPlatformJoin();

  if (!join) return <Redirect href="/(auth)/login" />;
  const { challenge } = join;
  // The challenge is for the platform being joined; the account lives on the
  // other one.
  const existing = challenge.platform === "stufood" ? "Stuqet" : "Stufood";

  const backToLogin = () => {
    pendingJoin.clear();
    router.replace("/(auth)/login");
  };

  return (
    <StatusLayout
      back
      onBack={backToLogin}
      hero={
        <StatusHero icon="person-circle" size={132} core={84} iconSize={36} />
      }
      title={`You already have a ${existing} account`}
      body={
        <>
          {`This email and password belong to your ${existing} account. Verify it's you to use the same account on Stufood: we've emailed a code to `}
          <Text className="font-sans-bold text-[15px] text-foreground">
            {challengeEmail(challenge)}
          </Text>
          .
        </>
      }
      footer={
        <>
          <Button
            loading={send.isPending}
            onPress={() => send.mutate(challenge.verification_token)}
          >
            Verify
          </Button>
          <Button variant="outline" onPress={backToLogin}>
            Back to log in
          </Button>
        </>
      }
    />
  );
}
