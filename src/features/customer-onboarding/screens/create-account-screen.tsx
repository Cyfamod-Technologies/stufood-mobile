import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DemoFill } from "~/components/demo-fill";
import { FormField } from "~/components/forms/form-field";
import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { DividerLabel } from "~/components/ui/divider-label";
import { OtpInput } from "~/components/ui/otp-input";
import { Select } from "~/components/ui/select";
import { Text } from "~/components/ui/text";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { PillTabs } from "~/features/auth/components/pill-tabs";
import { SocialPill } from "~/features/auth/components/social-buttons";
import { getApiMessage } from "~/features/auth/errors";
import type { IdentifierMethod } from "~/features/auth/types";
import {
  isPhoneAuthEnabled,
  isSocialLoginEnabled,
} from "~/lib/config/features";
import { useThemeColors } from "~/lib/colors";
import { isDemoMode } from "~/demo/flag";
import {
  openRolePicker,
  useConfirmContactCode,
  useSendContactCode,
  useSignup,
} from "../hooks";
import {
  CODE_LENGTH,
  SIGNUP_PASSWORD_MIN,
  signupSchema,
  type SignupFormValues,
} from "../schemas";

type Stage = "form" | "code";

const RESEND_SECONDS = 42;

const COUNTRY_CODES = ["+234", "+233", "+254", "+27"].map((value) => ({
  label: value,
  value,
}));

const METHOD_OPTIONS: { label: string; value: IdentifierMethod }[] = [
  { label: "Email", value: "email" },
  { label: "Phone", value: "phone" },
];

const mmss = (seconds: number) => `00:${String(seconds).padStart(2, "0")}`;

// Create account (Page 1, board 2): the form, then "Verify your email" with six
// code boxes. Demo mode follows the approved design: the contact is verified
// BEFORE the account exists ("Create account" sends the code, the sixth digit
// checks it, then the account is created). The real API has no pre-signup
// verification (TODO(backend), see docs/customer-api-integration.md), so there
// "Create account" creates the account first and the code screen only shows
// when the backend sent a code; the code then confirms the signed-in account.
export function CreateAccountScreen() {
  const colors = useThemeColors();
  const [stage, setStage] = useState<Stage>("form");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [country, setCountry] = useState("+234");
  const [sampleIndex, setSampleIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const sendCode = useSendContactCode();
  const confirmCode = useConfirmContactCode();
  const signup = useSignup();

  const {
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { isSubmitting, errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      method: "email",
      email: "",
      phone: "",
      password: "",
      agree: false,
    },
  });
  const method = useWatch({ control, name: "method" });
  const agree = useWatch({ control, name: "agree" });
  const isPhone = method === "phone";

  useEffect(() => {
    if (stage !== "code" || secondsLeft <= 0) return;
    const timer = setTimeout(() => setSecondsLeft((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [stage, secondsLeft]);

  const contactValue = () => {
    const values = getValues();
    return isPhone
      ? `${country}${values.phone.replace(/^0/, "")}`
      : values.email.trim();
  };
  const shownContact = () =>
    isPhone
      ? `${country} ${getValues("phone").replace(/^0/, "")}`
      : getValues("email");

  const changeMethod = (next: IdentifierMethod) => setValue("method", next);

  const showCodeStage = () => {
    setStage("code");
    setCode("");
    setCodeError(null);
    setSecondsLeft(RESEND_SECONDS);
  };

  const createAccount = () => {
    const values = getValues();
    signup.mutate(
      {
        name: values.name,
        method: values.method,
        contact: contactValue(),
        password: values.password,
      },
      {
        onSuccess: (result) => {
          if (!result.verified) showCodeStage();
        },
      },
    );
  };

  const requestCode = () => {
    sendCode.mutate(
      { method, contact: contactValue() },
      {
        onSuccess: showCodeStage,
      },
    );
  };

  const verify = (digits: string) => {
    if (digits.length !== CODE_LENGTH || confirmCode.isPending) return;
    confirmCode.mutate(
      { method, contact: contactValue(), code: digits },
      {
        onSuccess: () => {
          if (isDemoMode) createAccount();
          else openRolePicker();
        },
        onError: (error) =>
          setCodeError(
            getApiMessage(error) ??
              "That code is not right. Check it or ask for a new one.",
          ),
      },
    );
  };

  const fillSample = () => {
    const { customerSamples } =
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require("~/demo/customer") as typeof import("~/demo/customer");
    const sample =
      customerSamples.signup[sampleIndex % customerSamples.signup.length];
    setSampleIndex((i) => i + 1);
    setValue("name", sample.name, { shouldValidate: true });
    setValue("email", sample.contact, { shouldValidate: true });
    setValue("phone", sample.phone, { shouldValidate: true });
    setValue("password", sample.password, { shouldValidate: true });
  };

  // Demo: verify first. Real API: create the account first.
  const submit = handleSubmit(isDemoMode ? requestCode : createAccount);

  if (stage === "code") {
    const busy = confirmCode.isPending || signup.isPending;
    return (
      <AuthPage
        back
        onBack={() => {
          setStage("form");
          setCode("");
          setCodeError(null);
        }}
        footer={
          <Button
            disabled={code.length < CODE_LENGTH}
            loading={busy}
            onPress={() => verify(code)}
          >
            Verify
          </Button>
        }
      >
        <View className="mt-4 gap-5">
          <AuthHeading
            size="md"
            title={isPhone ? "Verify your phone" : "Verify your email"}
            subtitle={
              <>
                We {isPhone ? "texted" : "sent"} a {CODE_LENGTH}-digit code to{" "}
                {shownContact()}. Enter it to create your account.
              </>
            }
          />
          <DemoFill
            label="Fill the code"
            onFill={
              process.env.EXPO_PUBLIC_DEMO_MODE === "true"
                ? () => {
                    const demo =
                      // eslint-disable-next-line @typescript-eslint/no-require-imports
                      require("~/demo/customer") as typeof import("~/demo/customer");
                    setCode(demo.DEMO_CODE);
                    verify(demo.DEMO_CODE);
                  }
                : undefined
            }
          />
          <OtpInput
            value={code}
            onChange={(next) => {
              setCode(next);
              setCodeError(null);
            }}
            onComplete={verify}
            error={Boolean(codeError)}
          />
          {codeError ? (
            <Text tone="error" className="font-sans-semibold text-[13px]">
              {codeError}
            </Text>
          ) : null}
          <View className="flex-row items-center justify-between">
            {secondsLeft > 0 ? (
              <Text variant="meta" className="text-[13px]">
                Resend code in{" "}
                <Text className="font-sans-bold text-[13px] text-foreground">
                  {mmss(secondsLeft)}
                </Text>
              </Text>
            ) : (
              <Pressable
                onPress={requestCode}
                disabled={sendCode.isPending}
                accessibilityRole="button"
                className="min-h-11 justify-center"
              >
                <Text className="font-sans-bold text-[13px] text-brand-text">
                  Resend code
                </Text>
              </Pressable>
            )}
            <Pressable
              onPress={() => {
                setStage("form");
                setCode("");
              }}
              accessibilityRole="button"
              className="min-h-11 justify-center"
            >
              <Text className="font-sans-bold text-[13px] text-brand-text">
                {isPhone ? "Change number" : "Change email"}
              </Text>
            </Pressable>
          </View>
        </View>
      </AuthPage>
    );
  }

  return (
    <AuthPage back onBack={() => router.replace("/(auth)/welcome")}>
      <View className="mt-4 gap-1.5">
        <Text
          accessibilityRole="header"
          className="font-sans-bold text-[24px] leading-[30px]"
          style={{ letterSpacing: -0.3 }}
        >
          Create your account
        </Text>
      </View>

      <View className="mt-4 gap-3.5">
        <DemoFill
          onFill={
            process.env.EXPO_PUBLIC_DEMO_MODE === "true"
              ? fillSample
              : undefined
          }
        />

        <FormField
          control={control}
          name="name"
          label="Full name"
          placeholder="Ada Okafor"
          autoComplete="name"
          startAdornment={
            <Ionicons name="person-outline" size={20} color={colors.hint} />
          }
        />

        {isPhoneAuthEnabled && (
          <PillTabs
            options={METHOD_OPTIONS}
            value={method}
            onChange={changeMethod}
          />
        )}

        {isPhone ? (
          <View className="gap-1.5">
            <Text className="font-sans-semibold text-sm leading-[18px]">
              Phone number
            </Text>
            <View className="flex-row gap-2.5">
              <Select
                value={country}
                onValueChange={setCountry}
                options={COUNTRY_CODES}
                className="w-[104px]"
              />
              <View className="flex-1">
                <FormField
                  control={control}
                  name="phone"
                  type="phone"
                  placeholder="801 234 5678"
                />
              </View>
            </View>
          </View>
        ) : (
          <FormField
            control={control}
            name="email"
            type="email"
            label="Email"
            placeholder="you@school.edu"
            startAdornment={
              <Ionicons name="mail-outline" size={20} color={colors.hint} />
            }
          />
        )}

        <FormField
          control={control}
          name="password"
          type="password"
          label="Password"
          placeholder={`At least ${SIGNUP_PASSWORD_MIN} characters`}
          autoComplete="new-password"
          startAdornment={
            <Ionicons
              name="lock-closed-outline"
              size={20}
              color={colors.hint}
            />
          }
        />

        <View className="flex-row items-center gap-2.5">
          <Checkbox
            checked={agree}
            onCheckedChange={(value) =>
              setValue("agree", value, { shouldValidate: true })
            }
          />
          <Text className="min-w-0 flex-1 font-sans-medium text-[13px] leading-[18px]">
            I agree to the{" "}
            <Text
              onPress={() =>
                router.push({
                  pathname: "/(auth)/terms",
                  params: { from: "registration" },
                })
              }
              className="font-sans-bold text-[13px] text-brand-text"
            >
              Terms
            </Text>{" "}
            and{" "}
            <Text
              onPress={() => router.push("/(auth)/privacy")}
              className="font-sans-bold text-[13px] text-brand-text"
            >
              Privacy Policy
            </Text>
          </Text>
        </View>

        {errors.agree ? (
          <View className="-mt-1.5 flex-row items-center gap-1">
            <Ionicons
              name="alert-circle"
              size={14}
              color={colors["destructive-text"]}
            />
            <Text className="flex-1 font-sans-semibold text-[13px] leading-[18px] text-destructive-text">
              {errors.agree.message}
            </Text>
          </View>
        ) : null}

        <Button
          loading={sendCode.isPending || signup.isPending || isSubmitting}
          onPress={submit}
        >
          Create account
        </Button>
      </View>

      {isSocialLoginEnabled ? (
        <View className="mt-3.5 gap-3">
          <DividerLabel label="Or" />
          <SocialPill provider="google" />
          <SocialPill provider="apple" />
        </View>
      ) : null}

      <View className="mt-auto flex-row flex-wrap items-center justify-center pt-5">
        <Text tone="muted" className="font-sans-medium text-[14px]">
          Already have an account?{" "}
        </Text>
        <Pressable
          onPress={() => router.replace("/(auth)/login")}
          accessibilityRole="link"
          className="min-h-11 justify-center"
        >
          <Text className="font-sans-bold text-[14px] text-brand-text">
            Log in
          </Text>
        </Pressable>
      </View>
    </AuthPage>
  );
}
