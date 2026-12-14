import { useState } from "react";
import { View } from "react-native";
import { Redirect, router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { CodeEntry } from "~/features/auth/components/code-entry";
import { StatusHero } from "~/features/auth/components/status-hero";
import { RESET_CODE_LENGTH } from "~/features/auth/constants";
import { getApiMessage } from "~/features/auth/errors";
import { pendingVerification } from "~/features/auth/pending-verification";
import type { VerificationChallenge } from "~/features/auth/types";
import {
  useConfirmVendorEmail,
  useResendVendorEmailCode,
} from "~/features/auth/vendor-hooks";
import { useThemeColors } from "~/lib/colors";

const PURPOSE_LABEL = {
  account: "Account email",
  school: "School email",
} as const;

// "Confirm your email": reached after a new shop registration (HTTP 201 of
// POST /seller/shops/create) or when POST /auth/login answers HTTP 202
// because the registration email(s) are not confirmed yet; the challenge is
// held in memory by pendingVerification. One 6-digit code per email
// (POST /seller/registration/verification/confirm); the last one signs in.
export function VendorVerifyEmailScreen() {
  const colors = useThemeColors();
  const [challenge, setChallenge] = useState<VerificationChallenge | null>(
    () => pendingVerification.get()?.challenge ?? null,
  );
  const [code, setCode] = useState("");
  // Restarts the resend countdown after each new code.
  const [sentCount, setSentCount] = useState(0);
  const confirm = useConfirmVendorEmail();
  const resend = useResendVendorEmailCode();

  const current = challenge?.emails.find((email) => !email.verified) ?? null;

  if (!challenge) return <Redirect href="/(auth)/login" />;

  const codeError = confirm.error
    ? (getApiMessage(confirm.error) ?? confirm.error.message)
    : null;

  const submit = (value = code) => {
    if (!current || value.length !== RESET_CODE_LENGTH) return;
    confirm.mutate(
      {
        token: challenge.verification_token,
        purpose: current.purpose,
        code: value,
      },
      {
        onSuccess: (result) => {
          // The next email to confirm starts with an empty code.
          if (result.kind === "challenge") {
            setChallenge(result.challenge);
            setCode("");
          }
        },
      },
    );
  };

  return (
    <AuthPage
      back
      onBack={() =>
        router.canGoBack() ? router.back() : router.replace("/(auth)/login")
      }
    >
      <View className="mt-6">
        <StatusHero icon="mail" size={104} core={68} iconSize={30} />
      </View>

      <View className="mt-5">
        <AuthHeading
          title="Confirm your email"
          subtitle={
            <>
              Enter the {RESET_CODE_LENGTH}-digit code we sent to{" "}
              <Text className="font-sans-bold text-[17px] text-foreground">
                {current?.email ?? "your email"}
              </Text>
              . The code is valid for 10 minutes.
            </>
          }
        />
      </View>

      <View className="mt-6 gap-5">
        {challenge.delivery_failed ? (
          <Notice tone="warning" title="We couldn't send every email">
            Tap Resend code to try again.
          </Notice>
        ) : null}

        {challenge.emails.length > 1 ? (
          <View className="gap-2">
            {challenge.emails.map((email) => (
              <View
                key={email.purpose}
                className="flex-row items-center gap-2.5"
                accessible
                accessibilityLabel={`${PURPOSE_LABEL[email.purpose]} ${email.email}, ${email.verified ? "confirmed" : "not confirmed"}`}
              >
                <Ionicons
                  name={email.verified ? "checkmark-circle" : "ellipse-outline"}
                  size={20}
                  color={email.verified ? colors.primary : colors.hint}
                />
                <Text className="flex-1 font-sans-semibold text-sm">
                  {`${PURPOSE_LABEL[email.purpose]}: ${email.email}`}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <CodeEntry
          value={code}
          onChange={setCode}
          onComplete={(value) => submit(value)}
          error={codeError}
          resending={resend.isPending}
          disabled={!current}
          sentKey={`${current?.purpose ?? ""}:${sentCount}`}
          onResend={() =>
            current &&
            resend.mutate(
              {
                token: challenge.verification_token,
                purpose: current.purpose,
              },
              {
                onSuccess: (next) => {
                  setChallenge(next);
                  setSentCount((n) => n + 1);
                },
              },
            )
          }
        />

        <Button
          loading={confirm.isPending}
          disabled={code.length !== RESET_CODE_LENGTH || !current}
          onPress={() => submit()}
        >
          Confirm email
        </Button>
      </View>
    </AuthPage>
  );
}
