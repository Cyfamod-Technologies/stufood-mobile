import { View } from "react-native";
import { Redirect, router } from "expo-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "~/components/ui/button";
import { Notice } from "~/components/ui/notice";
import { Text } from "~/components/ui/text";
import { AuthField } from "~/features/auth/components/auth-field";
import { AuthHeading } from "~/features/auth/components/auth-heading";
import { AuthPage } from "~/features/auth/components/auth-page";
import { getApiMessage } from "~/features/auth/errors";
import {
  pendingJoin,
  pendingOnboarding,
  type PlatformOnboardingStatus,
} from "~/features/auth/platform-join";
import {
  platformShopSchema,
  type PlatformShopFormValues,
} from "~/features/auth/schemas";
import {
  useCompletePlatformOnboarding,
  usePlatformOnboarding,
} from "~/features/auth/vendor-hooks";
import {
  applyServerErrors,
  getValidationErrors,
} from "~/features/seller-products/errors";

function backToLogin() {
  pendingJoin.clear();
  pendingOnboarding.clear();
  router.replace("/(auth)/login");
}

function ShopSetup({ status }: { status: PlatformOnboardingStatus }) {
  const complete = useCompletePlatformOnboarding();
  const { control, handleSubmit, setError } = useForm<PlatformShopFormValues>({
    resolver: zodResolver(platformShopSchema),
    defaultValues: {
      shop_name: "",
      address: "",
      phone: status.account.phone ?? "",
    },
  });
  const existing = status.destination_shop;
  const submit = handleSubmit((values) => {
    complete.mutate(values, {
      onError: (error) => {
        const errors = getValidationErrors(error);
        if (errors)
          applyServerErrors(
            errors,
            { shop_name: "shop_name", address: "address", phone: "phone" },
            setError,
          );
      },
    });
  });
  return (
    <View className="gap-5">
      <AuthHeading
        title={
          existing ? "Continue with your food shop" : "Set up your food shop"
        }
        subtitle="Your account email is verified. Your original shop stays separate."
      />
      <Text className="text-muted-foreground">{status.account.email}</Text>
      {existing ? (
        <View className="gap-2">
          <Text className="font-sans-bold text-lg">{existing.name}</Text>
          <Text>{existing.address}</Text>
          <Text>{existing.phone}</Text>
        </View>
      ) : (
        <>
          <AuthField
            control={control}
            name="shop_name"
            label="Shop name"
            icon="storefront-outline"
            maxLength={255}
          />
          <AuthField
            control={control}
            name="address"
            label="Shop address"
            icon="location-outline"
            maxLength={500}
            multiline
          />
          <AuthField
            control={control}
            name="phone"
            label="Shop phone"
            icon="call-outline"
            type="phone"
            maxLength={20}
          />
        </>
      )}
      <Notice tone="info" title="Shop visibility">
        You can manage your menu after setup. Admin approval controls when
        shoppers can see your shop.
      </Notice>
      {complete.error && (
        <Notice tone="error" title="Shop setup could not finish">
          {getApiMessage(complete.error) ?? complete.error.message}
        </Notice>
      )}
      <Button
        loading={complete.isPending}
        disabled={complete.isPending}
        onPress={() =>
          existing ? complete.mutate({ shop_id: existing.id }) : void submit()
        }
      >
        {" "}
        {existing ? "Use this shop" : "Create food shop"}{" "}
      </Button>
      <Button
        variant="ghost"
        onPress={backToLogin}
        disabled={complete.isPending}
      >
        Back to log in
      </Button>
    </View>
  );
}

export function VendorShopOnboardingScreen() {
  const session = pendingOnboarding.get();
  const status = usePlatformOnboarding(session?.access);
  if (!session) return <Redirect href="/(auth)/login" />;
  return (
    <AuthPage>
      {status.data ? (
        <ShopSetup status={status.data} />
      ) : (
        <View className="gap-5">
          <AuthHeading
            title="Set up your food shop"
            subtitle="Loading your verified account…"
          />
          {status.error ? (
            <>
              <Notice tone="error" title="Could not load shop setup">
                {getApiMessage(status.error) ?? status.error.message} Log in
                again if your session has expired.
              </Notice>
              <Button onPress={() => void status.refetch()}>Try again</Button>
            </>
          ) : (
            <Text>Loading shop setup…</Text>
          )}
          <Button variant="ghost" onPress={backToLogin}>
            Back to log in
          </Button>
        </View>
      )}
    </AuthPage>
  );
}
