import { useState } from "react";
import { View } from "react-native";
import { Redirect, router } from "expo-router";
import { Button } from "~/components/ui/button";
import { Text } from "~/components/ui/text";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { CodeEntry } from "~/features/auth/components/code-entry";
import { StatusHero } from "~/features/auth/components/status-hero";
import { RESET_CODE_LENGTH } from "~/features/auth/constants";
import { getApiMessage } from "~/features/auth/errors";
import { pendingJoin } from "~/features/auth/platform-join";
import {
  useConfirmPlatformJoin,
  useResendPlatformJoinCode,
} from "~/features/auth/vendor-hooks";

// "Verify your account": the code emailed by POST /seller/platform-join/send
// (TODO(backend V-24), proposed). A correct code returns the normal login
// response and the seller is signed in; wrong or expired codes and too many
// attempts are the server's 422 on `code`, shown under the boxes.
export function VendorVerifyJoinScreen() {
  const [join] = useState(() => pendingJoin.get());
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState(() => join?.sentTo ?? null);
  const [sentCount, setSentCount] = useState(0);
  const confirm = useConfirmPlatformJoin();
  const resend = useResendPlatformJoinCode();

  if (!join) return <Redirect href="/(auth)/login" />;
  const token = join.challenge.join_token;
  const email = sentTo ?? join.challenge.email;

  const codeError = confirm.error
    ? (getApiMessage(confirm.error) ?? confirm.error.message)
    : null;

  const submit = (value = code) => {
    if (value.length !== RESET_CODE_LENGTH || confirm.isPending) return;
    confirm.mutate({ joinToken: token, code: value });
  };

  return (
    <AuthPage back>
      <View className="mt-6">
        <StatusHero icon="mail" size={104} core={68} iconSize={30} />
      </View>

      <View className="mt-5">
        <AuthHeading
          title="Verify your account"
          subtitle={
            <>
              Enter the {RESET_CODE_LENGTH}-digit code we sent to{" "}
              <Text className="font-sans-bold text-[17px] text-foreground">
                {email}
              </Text>
              . You&apos;ll be logged in to Stufood straight after.
            </>
          }
        />
      </View>

      <View className="mt-6 gap-5">
        <CodeEntry
          value={code}
          onChange={setCode}
          onComplete={(value) => submit(value)}
          error={codeError}
          resending={resend.isPending}
          sentKey={sentCount}
          onResend={() =>
            resend.mutate(token, {
              onSuccess: (sent) => {
                setSentTo(sent.email);
                setSentCount((n) => n + 1);
                setCode("");
                confirm.reset();
              },
            })
          }
        />

        <Button
          loading={confirm.isPending}
          disabled={code.length !== RESET_CODE_LENGTH}
          onPress={() => submit()}
        >
          Verify and log in
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onPress={() => {
            pendingJoin.clear();
            router.replace("/(auth)/login");
          }}
        >
          Back to log in
        </Button>
      </View>
    </AuthPage>
  );
}
