import { useState } from "react";
import { Redirect, router } from "expo-router";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { StatusHero } from "~/features/auth/components/status-hero";
import { StatusLayout } from "~/features/auth/components/status-layout";
import { pendingJoin } from "~/features/auth/platform-join";
import { useSendPlatformJoinCode } from "~/features/auth/vendor-hooks";

const PLATFORM_NAME = { product: "Stuqet", food: "Stufood" } as const;

// "You already have a Stuqet account". TODO(backend V-24): opened only by the
// proposed HTTP 202 `platform_join_required` of POST /seller/shops/create or
// POST /auth/login, which the backend sends after checking the password.
// "Verify" asks the server to email a code to the account email
// (POST /seller/platform-join/send); the code screen signs in.
export function VendorExistingAccountScreen() {
  const [join] = useState(() => pendingJoin.get());
  const send = useSendPlatformJoinCode();

  if (!join) return <Redirect href="/(auth)/login" />;
  const { challenge } = join;
  const existing = PLATFORM_NAME[challenge.existing_platform] ?? "Stuqet";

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
          {`This email and password belong to your ${existing} account. Verify it's you to use the same account on Stufood: we'll email a code to `}
          <Text className="font-sans-bold text-[15px] text-foreground">
            {challenge.email}
          </Text>
          .
        </>
      }
      footer={
        <>
          <Button
            loading={send.isPending}
            onPress={() => send.mutate(challenge.join_token)}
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
