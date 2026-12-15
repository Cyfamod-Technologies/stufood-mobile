import { useRef } from "react";
import { Pressable, View, type TextInputInstance } from "react-native";
import { router } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { AuthField } from "~/features/auth/components/auth-field";
import { DemoAccounts } from "~/features/auth/components/demo-accounts";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { VendorLockup } from "~/features/auth/components/brand-mark";
import { PillTabs } from "~/features/auth/components/pill-tabs";
import { isPhoneAuthEnabled } from "~/lib/config/features";
import { classifyLoginError, loginErrorCopy } from "~/features/auth/errors";
import {
  vendorLoginSchema,
  type VendorLoginFormValues,
} from "~/features/auth/schemas";
import type { IdentifierMethod } from "~/features/auth/types";
import { useVendorLogin } from "~/features/auth/vendor-hooks";

const METHOD_OPTIONS: { label: string; value: IdentifierMethod }[] = [
  { label: "Email", value: "email" },
  { label: "Phone", value: "phone" },
];

// Login board: Stufood lockup with the VENDOR pill, "Log in to your shop",
// Email | Phone, password, Forgot password, then Log in pinned at the bottom,
// and a "Create a shop" link to the native registration form.
export function VendorLoginScreen() {
  const { mutate: login, isPending, error } = useVendorLogin();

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
  const passwordRef = useRef<TextInputInstance>(null);

  // Suspended / under review navigate to their own screens instead.
  const failure = error ? classifyLoginError(error) : null;
  const showError = failure === "invalid-credentials" || failure === "other";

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
          <Pressable
            onPress={() => router.push("/(auth)/register")}
            accessibilityRole="link"
            className="min-h-11 items-center justify-center"
          >
            <Text tone="muted" className="text-center text-sm leading-5">
              New to Stufood?{" "}
              <Text className="font-sans-bold text-sm text-brand-text">
                Create a shop
              </Text>
            </Text>
          </Pressable>
        </>
      }
    >
      <View className="mt-4 gap-5">
        <VendorLockup />
        <AuthHeading
          size="md"
          title="Log in to your shop"
          subtitle="Manage your menu, orders and payouts."
        />
      </View>

      <View className="mt-5 gap-3.5">
        <DemoAccounts
          onPick={({ email, password }) => {
            setValue("method", "email");
            setValue("identifier", email, { shouldValidate: true });
            setValue("password", password, { shouldValidate: true });
          }}
        />
        {isPhoneAuthEnabled && (
          <PillTabs
            options={METHOD_OPTIONS}
            value={method}
            onChange={changeMethod}
          />
        )}

        <AuthField
          key={method}
          control={control}
          name="identifier"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          type={method === "phone" ? "phone" : "email"}
          label={method === "phone" ? "Phone number" : "Email"}
          icon={method === "phone" ? "call-outline" : "mail-outline"}
          placeholder={
            method === "phone" ? "Enter your phone number" : "Enter your email"
          }
        />
        <AuthField
          control={control}
          name="password"
          inputRef={passwordRef}
          returnKeyType="go"
          onSubmitEditing={() => void submit()}
          type="password"
          label="Password"
          icon="lock-closed-outline"
          placeholder="Enter your password"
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

        {showError ? (
          <Notice tone="error" title="Couldn't log you in">
            {loginErrorCopy(error)}
          </Notice>
        ) : null}
      </View>
    </AuthPage>
  );
}
