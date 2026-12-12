import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { isAxiosError } from "axios";
import { router } from "expo-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DemoFill } from "~/components/demo-fill";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { AuthField } from "~/features/auth/components/auth-field";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { VendorLockup } from "~/features/auth/components/brand-mark";
import { PillTabs } from "~/features/auth/components/pill-tabs";
import { SchoolPicker } from "~/features/auth/components/school-picker";
import { getApiMessage } from "~/features/auth/errors";
import { PlatformJoinRequiredError } from "~/features/auth/platform-join";
import {
  applyRegisterErrors,
  toRegisterPayload,
} from "~/features/auth/registration";
import {
  createVendorRegisterSchema,
  type VendorRegisterFormValues,
} from "~/features/auth/schemas";
import type { StudentStatus } from "~/features/auth/types";
import {
  useRegisterShop,
  useRegistrationSchools,
} from "~/features/auth/vendor-hooks";

const STATUS_OPTIONS: { label: string; value: StudentStatus }[] = [
  { label: "I'm a student", value: "student" },
  { label: "Not a student", value: "non_student" },
];

type Problem =
  { kind: "email-taken" } | { kind: "messages"; messages: string[] } | null;

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      accessibilityRole="header"
      className="mt-2 font-sans-bold text-xs uppercase tracking-wider text-muted-foreground"
    >
      {children}
    </Text>
  );
}

// "Create your shop": native Stufood registration (POST /seller/shops/create,
// always `business_category=food`). Students pick their school and give a
// student email on one of its approved domains. On success the Confirm email
// screen takes over and signs the seller in after the last code.
export function VendorRegisterScreen() {
  const register = useRegisterShop();
  const [problem, setProblem] = useState<Problem>(null);

  const schoolsQuery = useRegistrationSchools();
  const schools = schoolsQuery.data;

  const schema = useMemo(
    () =>
      createVendorRegisterSchema(
        (id) =>
          schools?.find((school) => String(school.id) === id)
            ?.student_email_domains ?? null,
      ),
    [schools],
  );

  const {
    control,
    handleSubmit,
    setValue,
    setError,
    clearErrors,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<VendorRegisterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      password: "",
      password_confirmation: "",
      shop_name: "",
      address: "",
      student_status: "non_student",
      school_id: "",
      school_email: "",
    },
  });
  const status = useWatch({ control, name: "student_status" });
  const schoolId = useWatch({ control, name: "school_id" });
  const isStudent = status === "student";

  const school = schools?.find((row) => String(row.id) === schoolId);
  const domains = school?.student_email_domains ?? [];
  // An active school without approved domains cannot take students (the
  // backend's SchoolEmail rule refuses every address).
  const studentUnavailable =
    isStudent && Boolean(school) && domains.length === 0;

  const changeStatus = (next: StudentStatus) => {
    setValue("student_status", next);
    clearErrors(["school_id", "school_email"]);
  };

  const changeSchool = (id: string) => {
    setValue("school_id", id, { shouldValidate: true });
    // A different school means a different mailbox domain.
    setValue("school_email", "");
    clearErrors("school_email");
  };

  const fill =
    process.env.EXPO_PUBLIC_DEMO_MODE === "true"
      ? () => {
          const samples =
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            require("~/demo/samples") as typeof import("~/demo/samples");
          reset(samples.registerSample());
          setProblem(null);
        }
      : undefined;

  const submit = handleSubmit((values) => {
    setProblem(null);
    register.mutate(toRegisterPayload(values), {
      onError: (error) => {
        // Handled by the hook: opens "You already have a Stuqet account".
        if (error instanceof PlatformJoinRequiredError) return;
        const result = applyRegisterErrors(error, setError);
        if (result?.emailTaken) {
          setProblem({ kind: "email-taken" });
        } else if (result && result.unmapped.length > 0) {
          setProblem({ kind: "messages", messages: result.unmapped });
        } else if (!result) {
          setProblem({
            kind: "messages",
            messages: [
              isAxiosError(error) && !error.response
                ? "We couldn't reach Stufood. Check your connection and try again."
                : (getApiMessage(error) ??
                  "Something went wrong. Please try again."),
            ],
          });
        }
      },
    });
  });

  return (
    <AuthPage
      back
      footer={
        <>
          <Button
            loading={register.isPending || isSubmitting}
            disabled={studentUnavailable}
            onPress={submit}
          >
            Create shop
          </Button>
          <Pressable
            onPress={() => router.replace("/(auth)/login")}
            accessibilityRole="link"
            className="min-h-11 items-center justify-center"
          >
            <Text tone="muted" className="text-sm">
              Already have a shop?{" "}
              <Text className="font-sans-bold text-sm text-brand-text">
                Log in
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
          title="Create your shop"
          subtitle="Sell food to students on Stufood. We'll email you a code to confirm it's you."
        />
      </View>

      <View className="mt-5 gap-3.5">
        <DemoFill onFill={fill} />

        <SectionLabel>About you</SectionLabel>
        <AuthField
          control={control}
          name="name"
          label="Full name"
          icon="person-outline"
          placeholder="Enter your full name"
          autoComplete="name"
          autoCapitalize="words"
        />
        <AuthField
          control={control}
          name="email"
          type="email"
          label="Email"
          icon="mail-outline"
          placeholder="Enter your email"
        />
        <AuthField
          control={control}
          name="phone"
          type="phone"
          label="Phone number"
          icon="call-outline"
          placeholder="e.g. 08012345678"
        />
        <AuthField
          control={control}
          name="password"
          type="password"
          label="Password"
          icon="lock-closed-outline"
          placeholder="At least 6 characters"
          autoComplete="new-password"
        />
        <AuthField
          control={control}
          name="password_confirmation"
          type="password"
          label="Confirm password"
          icon="lock-closed-outline"
          placeholder="Type the password again"
          autoComplete="new-password"
        />

        <SectionLabel>Your shop</SectionLabel>
        <AuthField
          control={control}
          name="shop_name"
          label="Shop name"
          icon="storefront-outline"
          placeholder="e.g. Mama Ngozi's Kitchen"
          autoCapitalize="words"
        />
        <AuthField
          control={control}
          name="address"
          label="Shop address"
          icon="location-outline"
          placeholder="Where customers or riders find you"
        />

        <SectionLabel>Are you a student?</SectionLabel>
        <PillTabs
          options={STATUS_OPTIONS}
          value={status}
          onChange={changeStatus}
        />
        {errors.student_status?.message ? (
          <Text variant="caption" tone="error">
            {errors.student_status.message}
          </Text>
        ) : null}

        {isStudent ? (
          <>
            <SchoolPicker
              schools={schools}
              loading={schoolsQuery.isPending}
              failed={schoolsQuery.isError}
              onRetry={() => schoolsQuery.refetch()}
              value={schoolId}
              onChange={changeSchool}
              error={errors.school_id?.message}
            />
            {studentUnavailable ? (
              <Notice
                tone="warning"
                title="Student registration isn't available for this school yet"
              >
                {`${school?.name ?? "This school"} has no approved student email domains, so students can't register there yet. Choose another school, register as a non-student, or contact support.`}
              </Notice>
            ) : null}
            {school && domains.length > 0 ? (
              <AuthField
                key={schoolId}
                control={control}
                name="school_email"
                type="email"
                label="School email"
                icon="school-outline"
                placeholder={`you@${domains[0]}`}
                hint={`We'll send a second code here. Use an address ending in ${domains
                  .map((domain) => `@${domain}`)
                  .join(" or ")}.`}
              />
            ) : null}
          </>
        ) : null}

        {problem?.kind === "email-taken" ? (
          <Notice
            tone="info"
            title="You already have an account"
            actionLabel="Log in"
            onAction={() => router.replace("/(auth)/login")}
          >
            This email is already registered. Log in with it, or use a different
            email.
          </Notice>
        ) : null}
        {problem?.kind === "messages" ? (
          <Notice tone="error" title="Couldn't create your shop">
            {problem.messages.join("\n")}
          </Notice>
        ) : null}
      </View>
    </AuthPage>
  );
}
