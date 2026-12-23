import { useEffect, useState } from "react";
import { View } from "react-native";
import { Redirect } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { AuthField } from "~/features/auth/components/auth-field";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { StatusHero } from "~/features/auth/components/status-hero";
import { getApiMessage } from "~/features/auth/errors";
import {
  isOnboardingSessionExpired,
  isShopSetupUnavailable,
  pendingOnboarding,
  type PlatformShopSetupInput,
} from "~/features/auth/platform-join";
import {
  normalizePhone,
  vendorJoinShopSchema,
  type VendorJoinShopFormValues,
} from "~/features/auth/schemas";
import {
  leavePlatformOnboarding,
  useCompletePlatformOnboarding,
  usePlatformOnboardingStatus,
} from "~/features/auth/vendor-hooks";
import {
  applyServerErrors,
  getValidationErrors,
} from "~/features/seller-products/errors";

const FIELD_MAP: Record<string, keyof VendorJoinShopFormValues> = {
  shop_name: "shop_name",
  address: "address",
  phone: "phone",
};

type Problem =
  { kind: "unavailable" } | { kind: "messages"; messages: string[] } | null;

// "Set up your Stufood shop": the step after an existing Stuqet seller
// verifies their email for Stufood (code screen) or logs in again with that
// email already verified. Uses the in-memory onboarding token only: GET
// seller/platform/onboarding-status (prefills the phone, and says whether a
// food shop already exists), then POST seller/platform/onboarding-complete
// with the new shop, or with `shop_id` to activate the existing one (see
// platform-join.ts). A successful setup opens the app with a full Stufood
// session.
export function VendorJoinShopScreen() {
  const [onboarding] = useState(() => pendingOnboarding.get());
  const token = onboarding?.token ?? null;
  const status = usePlatformOnboardingStatus(token);
  const complete = useCompletePlatformOnboarding();
  const [problem, setProblem] = useState<Problem>(null);

  const { control, handleSubmit, setError, getValues, setValue } =
    useForm<VendorJoinShopFormValues>({
      resolver: zodResolver(vendorJoinShopSchema),
      defaultValues: { shop_name: "", address: "", phone: "" },
    });

  // A food shop this account already has is activated as it is.
  const existingShop = status.data?.destination_shop ?? null;

  // Prefill the shop phone with the account's phone, if the field is empty.
  const accountPhone = status.data?.account?.phone ?? "";
  useEffect(() => {
    if (accountPhone && !getValues("phone")) setValue("phone", accountPhone);
  }, [accountPhone, getValues, setValue]);

  // An expired onboarding token can't be renewed here: log in again.
  useEffect(() => {
    if (status.error && isOnboardingSessionExpired(status.error)) {
      leavePlatformOnboarding({
        title: "Your setup session expired",
        description: "Log in again to finish setting up your Stufood shop.",
      });
    }
  }, [status.error]);

  if (!onboarding || !token) return <Redirect href="/(auth)/login" />;

  const send = (shop: PlatformShopSetupInput) => {
    setProblem(null);
    complete.mutate(
      { token, shop },
      {
        onError: (error) => {
          if (isOnboardingSessionExpired(error)) return; // hook logs out
          if (isShopSetupUnavailable(error)) {
            setProblem({ kind: "unavailable" });
            return;
          }
          const fieldErrors = getValidationErrors(error);
          if (fieldErrors) {
            const { unmapped } = applyServerErrors(
              fieldErrors,
              FIELD_MAP,
              setError,
            );
            if (unmapped.length > 0) {
              setProblem({ kind: "messages", messages: unmapped });
            }
            return;
          }
          setProblem({
            kind: "messages",
            messages: [
              getApiMessage(error) ??
                (error instanceof Error ? error.message : null) ??
                "Something went wrong. Please try again.",
            ],
          });
        },
      },
    );
  };

  const submit = existingShop
    ? () => send({ shop_id: existingShop.id })
    : handleSubmit((values) =>
        send({
          shop_name: values.shop_name.trim(),
          address: values.address.trim(),
          phone: normalizePhone(values.phone),
        }),
      );

  const busy = complete.isPending;

  return (
    <AuthPage
      back
      onBack={() => leavePlatformOnboarding()}
      footer={
        <>
          <Button loading={busy} disabled={status.isPending} onPress={submit}>
            {existingShop
              ? `Continue with ${existingShop.name}`
              : "Set up my Stufood shop"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => leavePlatformOnboarding()}
          >
            Back to log in
          </Button>
        </>
      }
    >
      <View className="mt-6">
        <StatusHero icon="storefront" size={104} core={68} iconSize={30} />
      </View>

      <View className="mt-5">
        <AuthHeading
          title="Set up your Stufood shop"
          subtitle={
            <>
              {onboarding.email ? (
                <Text className="font-sans-bold text-[17px] text-foreground">
                  {onboarding.email}
                </Text>
              ) : (
                "Your email"
              )}{" "}
              is verified for Stufood. Add your food shop to start selling. Your
              Stuqet shop stays as it is.
            </>
          }
        />
      </View>

      <View className="mt-6 gap-5">
        {status.error && !isOnboardingSessionExpired(status.error) ? (
          <Notice tone="error" title="Couldn't check your account">
            {getApiMessage(status.error) ??
              "Something went wrong. Please try again."}
          </Notice>
        ) : null}

        {existingShop ? (
          <Notice tone="info" title="You already have a Stufood shop">
            {`${existingShop.name}${
              existingShop.address ? `, ${existingShop.address}` : ""
            }. Continue to open it on Stufood.`}
          </Notice>
        ) : (
          <>
            <AuthField
              control={control}
              name="shop_name"
              label="Food shop name"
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
            <AuthField
              control={control}
              name="phone"
              type="phone"
              label="Shop phone number"
              icon="call-outline"
              placeholder="e.g. 08012345678"
            />
          </>
        )}

        {problem?.kind === "unavailable" ? (
          <Notice tone="info" title="Shop setup isn't available yet">
            {
              "Your email is verified for Stufood, but Stufood can't create your food shop yet. We'll let you know when it's ready. Your Stuqet shop isn't affected."
            }
          </Notice>
        ) : null}
        {problem?.kind === "messages" ? (
          <Notice tone="error" title="Couldn't set up your shop">
            {problem.messages.join("\n")}
          </Notice>
        ) : null}
      </View>
    </AuthPage>
  );
}
