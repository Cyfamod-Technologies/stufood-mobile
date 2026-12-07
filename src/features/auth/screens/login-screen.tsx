import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { unlockStoredSession } from "~/features/auth/biometrics";
import { AuthField } from "~/features/auth/components/auth-field";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { Logo } from "~/components/logo";
import { DemoAccounts } from "~/features/auth/components/demo-accounts";
import { PillTabs } from "~/features/auth/components/pill-tabs";
import {
  FingerprintButton,
  SocialPill,
} from "~/features/auth/components/social-buttons";
import {
  startCustomerSession,
  useCustomerLogin,
} from "~/features/auth/customer-hooks";
import { loginErrorCopy } from "~/features/auth/errors";
import {
  vendorLoginSchema,
  type VendorLoginFormValues,
} from "~/features/auth/schemas";
import type { IdentifierMethod } from "~/features/auth/types";
import { isSocialLoginEnabled } from "~/lib/config/features";
import { getToken } from "~/lib/secure-storage";
import { notifyInfo } from "~/lib/utils/toast";

const METHOD_OPTIONS: { label: string; value: IdentifierMethod }[] = [
  { label: "Email", value: "email" },
  { label: "Phone", value: "phone" },
];

// Customer / rider login board: lockup top left, "Welcome back", Email | Phone,
// password, Forgot password, then Log in, Google + the shield (unlock with
// biometrics) and "New here? Create account" pinned at the bottom. Riders sign
// in here too; the account type decides which side of the app opens.
export function LoginScreen() {
  const { mutate: login, isPending, error } = useCustomerLogin();

  const {
    control,
    handleSubmit,
    setValue,
    clearErrors,
    formState: { isSubmitting },
  } = useForm<VendorLoginFormValues>({
    resolver: zodResolver(vendorLoginSchema),
    defaultValues: { method: "email", identifier: "", password: "" },
  });
  const method = useWatch({ control, name: "method" });

  const unlock = async () => {
    const outcome = await unlockStoredSession();
    if (outcome.ok) {
      await startCustomerSession((await getToken()) ?? "");
    } else if (outcome.reason === "no-session") {
      notifyInfo({ message: "Log in with your password first" });
    } else if (outcome.reason === "unavailable") {
      notifyInfo({
        message: "Fingerprint or face unlock isn't set up on this device",
      });
    }
  };

  const changeMethod = (next: IdentifierMethod) => {
    setValue("method", next);
    setValue("identifier", "");
    clearErrors("identifier");
  };

  const submit = handleSubmit((values) =>
    login({
      email: values.identifier.trim(),
      password: values.password,
      method: values.method,
      remember: true,
    }),
  );

  return (
    <AuthPage
      footer={
        <>
          <Button loading={isPending || isSubmitting} onPress={submit}>
            Log in
          </Button>
          {isSocialLoginEnabled ? (
            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <SocialPill provider="google" compact />
              </View>
              <FingerprintButton onPress={unlock} />
            </View>
          ) : null}
          <View className="flex-row flex-wrap items-center justify-center">
            <Text tone="muted" className="font-sans-medium text-[14px]">
              New here?{" "}
            </Text>
            <Pressable
              onPress={() => router.replace("/(auth)/create-account")}
              accessibilityRole="link"
              className="min-h-11 justify-center"
            >
              <Text className="font-sans-bold text-[14px] text-brand-text">
                Create account
              </Text>
            </Pressable>
          </View>
        </>
      }
    >
      <View className="mt-4 gap-1.5">
        <Logo layout="inline" size="sm" className="self-start" />
        <View className="mt-5">
          <AuthHeading
            title="Welcome back"
            subtitle="Log in to keep ordering."
            size="md"
          />
        </View>
      </View>

      <View className="mt-5 gap-3.5">
        <DemoAccounts
          onPick={({ email, password }) => {
            setValue("method", "email");
            setValue("identifier", email, { shouldValidate: true });
            setValue("password", password, { shouldValidate: true });
          }}
        />
        <PillTabs
          options={METHOD_OPTIONS}
          value={method}
          onChange={changeMethod}
        />

        <AuthField
          key={method}
          control={control}
          name="identifier"
          type={method === "phone" ? "phone" : "email"}
          label={method === "phone" ? "Phone number" : "Email"}
          icon={method === "phone" ? "call-outline" : "mail-outline"}
          placeholder={
            method === "phone" ? "Enter your phone number" : "you@school.edu"
          }
        />
        <AuthField
          control={control}
          name="password"
          type="password"
          label="Password"
          icon="lock-closed-outline"
          placeholder="Password"
        />

        <Pressable
          onPress={() => router.push("/(auth)/forgot-password")}
          accessibilityRole="link"
          className="min-h-11 items-end justify-center"
        >
          <Text className="font-sans-bold text-[13px] text-brand-text">
            Forgot password?
          </Text>
        </Pressable>

        {error ? (
          <Notice tone="error" title="Couldn't log you in">
            {loginErrorCopy(error)}
          </Notice>
        ) : null}
      </View>
    </AuthPage>
  );
}
