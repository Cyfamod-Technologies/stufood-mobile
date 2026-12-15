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
import {
  challengeEmail,
  pendingJoin,
  pendingOnboarding,
} from "~/features/auth/platform-join";
import { StatusLayout } from "~/features/auth/components/status-layout";
import {
  useConfirmPlatformJoin,
  useResendPlatformJoinCode,
} from "~/features/auth/vendor-hooks";

// "Verify your account": the code emailed by the login 202
// (`platform_verification_required`), confirmed with
// POST /seller/platform/verification/confirm. A correct code only returns a
// restricted onboarding token (it cannot open the vendor app), so the screen
// then shows "Email verified" with the shop setup still pending; wrong or
// expired codes and too many attempts are the server's 422 on `code`, shown
// under the boxes. The same "verified" state opens straight from login when
// the email was verified earlier (no join challenge, onboarding pending).
export function VendorVerifyJoinScreen() {
  const [join] = useState(() => pendingJoin.get());
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState(() => join?.sentTo ?? null);
  const [sentCount, setSentCount] = useState(0);
  const confirm = useConfirmPlatformJoin();
  const resend = useResendPlatformJoinCode();

  const onboarding = pendingOnboarding.get();
  const backToLogin = () => {
    pendingJoin.clear();
    pendingOnboarding.clear();
    router.replace("/(auth)/login");
  };

  if (confirm.isSuccess || (!join && onboarding)) {
    return (
      <StatusLayout
        onBack={backToLogin}
        hero={<StatusHero icon="mail" size={132} core={84} iconSize={36} />}
        title="Email verified"
        body={`${
          onboarding?.email ? `${onboarding.email} is` : "Your email is"
        } now verified for Stufood. Your Stufood shop still needs to be set up, and that step isn't available in the app yet. We'll let you know when it is.`}
        footer={<Button onPress={backToLogin}>Back to log in</Button>}
      />
    );
  }

  if (!join) return <Redirect href="/(auth)/login" />;
  const token = join.challenge.verification_token;
  const email = sentTo ?? challengeEmail(join.challenge);

  const codeError = confirm.error
    ? (getApiMessage(confirm.error) ?? confirm.error.message)
    : null;

  const submit = (value = code) => {
    if (value.length !== RESET_CODE_LENGTH || confirm.isPending) return;
    confirm.mutate({ token, code: value });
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
              .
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
                setSentTo(challengeEmail(sent));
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
          Verify
        </Button>
        <Button variant="ghost" size="sm" onPress={backToLogin}>
          Back to log in
        </Button>
      </View>
    </AuthPage>
  );
}
