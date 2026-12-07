import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { isBiometricAvailable } from "~/features/auth/biometrics";
import { AuthField } from "~/features/auth/components/auth-field";
import { DemoAccounts } from "~/features/auth/components/demo-accounts";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { VendorLockup } from "~/features/auth/components/brand-mark";
import { PillTabs } from "~/features/auth/components/pill-tabs";
import { classifyLoginError, loginErrorCopy } from "~/features/auth/errors";
import {
  vendorLoginSchema,
  type VendorLoginFormValues,
} from "~/features/auth/schemas";
import type { IdentifierMethod } from "~/features/auth/types";
import { useVendorLogin } from "~/features/auth/vendor-hooks";
import { useThemeColors } from "~/lib/colors";
import { hasToken, isBiometricEnabled } from "~/lib/secure-storage";

const METHOD_OPTIONS: { label: string; value: IdentifierMethod }[] = [
  { label: "Email", value: "email" },
  { label: "Phone", value: "phone" },
];

// Login board: Stufood lockup with the VENDOR pill, "Log in to your shop",
// Email | Phone, password, Remember me + Forgot password, Log in and an outline
// "Use fingerprint" button. Vendors register on the web, so there is no
// create-account link here (the welcome screen links out).
export function VendorLoginScreen() {
  const { unlock } = useLocalSearchParams<{ unlock?: string }>();
  const { mutate: login, isPending, error } = useVendorLogin();
  const colors = useThemeColors();
  const [remember, setRemember] = useState(true);
  const [canUnlock, setCanUnlock] = useState(false);
  const autoOpened = useRef(false);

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

  // The fingerprint button needs all three: the user turned it on, the device
  // can do it, and a session token is still stored to unlock.
  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([
        isBiometricEnabled(),
        hasToken(),
        isBiometricAvailable(),
      ]).then(([enabled, stored, hardware]) => {
        if (active) setCanUnlock(enabled && stored && hardware);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  // Cold start with a stored session and fingerprint on: open the sheet.
  useEffect(() => {
    if (unlock === "1" && canUnlock && !autoOpened.current) {
      autoOpened.current = true;
      router.push("/(auth)/fingerprint-login");
    }
  }, [unlock, canUnlock]);

  // Suspended / under review navigate to their own screens instead.
  const failure = error ? classifyLoginError(error) : null;
  const showError = failure === "invalid-credentials" || failure === "other";

  const changeMethod = (next: IdentifierMethod) => {
    setValue("method", next);
    setValue("identifier", "");
    clearErrors("identifier");
  };

  return (
    <AuthPage back onBack={() => router.replace("/(auth)/welcome")}>
      <View className="mt-4 gap-5">
        <VendorLockup />
        <AuthHeading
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
            method === "phone" ? "Enter your phone number" : "Enter your email"
          }
        />
        <AuthField
          control={control}
          name="password"
          type="password"
          label="Password"
          icon="lock-closed-outline"
          placeholder="Enter your password"
        />

        <View className="flex-row items-center justify-between">
          <Pressable
            onPress={() => setRemember((value) => !value)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: remember }}
            className="min-h-11 flex-row items-center gap-2.5"
          >
            <Checkbox checked={remember} onCheckedChange={setRemember} />
            <Text className="font-sans-semibold text-[15px]">Remember me</Text>
          </Pressable>
          <Pressable
            onPress={() => router.push("/(auth)/forgot-password")}
            accessibilityRole="link"
            className="min-h-11 justify-center"
          >
            <Text className="font-sans-bold text-[15px] text-brand-text underline">
              Forgot password?
            </Text>
          </Pressable>
        </View>

        {showError ? (
          <Notice tone="error" title="Couldn't log you in">
            {loginErrorCopy(error)}
          </Notice>
        ) : null}

        <Button
          loading={isPending || isSubmitting}
          onPress={handleSubmit((values) =>
            login({
              email: values.identifier.trim(),
              password: values.password,
              method: values.method,
              remember,
            }),
          )}
        >
          Log in
        </Button>
        {canUnlock ? (
          <Button
            variant="outline"
            icon={
              <Ionicons
                name="finger-print"
                size={22}
                color={colors.foreground}
              />
            }
            onPress={() => router.push("/(auth)/fingerprint-login")}
          >
            Use fingerprint
          </Button>
        ) : null}
      </View>

      <Text
        tone="muted"
        className="mt-auto pb-2 pt-6 text-center text-sm leading-5"
      >
        Vendors register on the web.
      </Text>
    </AuthPage>
  );
}
