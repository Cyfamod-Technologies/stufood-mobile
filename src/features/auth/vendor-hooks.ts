import { isAxiosError } from "axios";
import { useMutation, useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import { axiosPrivate } from "~/lib/config/axios";
import { useAuthStore } from "~/hooks/use-auth-store";
import { saveToken, setRememberMe } from "~/lib/secure-storage";
import { handleApiError } from "~/lib/utils/error-handler";
import { QUERY_KEYS } from "~/lib/utils/query-keys";
import { notifyError, notifyInfo } from "~/lib/utils/toast";
import AuthService from "./api";
import { classifyLoginError } from "./errors";
import { pendingLogin } from "./pending-login";
import { pendingVerification } from "./pending-verification";
import {
  PlatformJoinRequiredError,
  PlatformJoinService,
  PlatformOnboardingRequiredError,
  PlatformOnboardingService,
  challengeEmail,
  isOnboardingSessionExpired,
  pendingJoin,
  pendingOnboarding,
} from "./platform-join";
import { resetSessionExpiry } from "./session-expiry";
import {
  VerificationRequiredError,
  type ForgotPasswordDTO,
  type LoginDTO,
  type RegisterShopDTO,
  type ResetPasswordDTO,
} from "./types";

// Vendor-app auth hooks. Route changes live here (not in hooks.ts) because the
// screens they navigate to exist only in the vendor route tree.

/** Stores the session and opens the app. */
export async function startVendorSession(
  access: string,
  remember: boolean,
): Promise<void> {
  useAuthStore.getState().setAuthToken({ access });
  axiosPrivate.defaults.headers.common["Authorization"] = `Bearer ${access}`;
  await saveToken(access);
  await setRememberMe(remember);
  pendingLogin.clear();
  pendingVerification.clear();
  resetSessionExpiry();
  router.replace("/(tabs)");
}

export function useVendorLogin() {
  return useMutation({
    mutationFn: (data: LoginDTO) => AuthService.login(data),
    onSuccess: (token, variables) =>
      startVendorSession(token.access, variables.remember ?? true),
    onError: (error, variables) => {
      // Unconfirmed registration email: confirm it first (HTTP 202).
      if (error instanceof VerificationRequiredError) {
        pendingVerification.set(error.challenge, variables.remember ?? true);
        router.push("/(auth)/verify-email");
        return;
      }
      // Existing Stuqet account, not verified for Stufood yet (HTTP 202
      // `platform_verification_required`; the code is already emailed).
      if (error instanceof PlatformJoinRequiredError) {
        pendingJoin.set(error.challenge, variables.remember ?? true);
        router.push("/(auth)/existing-account");
        return;
      }
      // Verified earlier; only the Stufood shop setup is pending.
      if (error instanceof PlatformOnboardingRequiredError) {
        pendingJoin.clear();
        pendingOnboarding.set({
          email: variables.email.trim(),
          token: error.token,
          remember: variables.remember ?? true,
        });
        router.push("/(auth)/join-shop");
        return;
      }
      // Suspended / under review have their own screens; everything else is
      // shown inline by the login screen from `mutation.error`.
      switch (classifyLoginError(error)) {
        case "suspended":
          router.replace("/(auth)/suspended");
          break;
        case "under-review":
          pendingLogin.set(variables);
          router.push("/(auth)/under-review");
          break;
        default:
          break;
      }
    },
  });
}

export function useVendorForgotPassword() {
  return useMutation({
    mutationFn: (data: ForgotPasswordDTO) => AuthService.forgotPassword(data),
    onSuccess: (_data, variables) => {
      router.push({
        pathname: "/(auth)/check-inbox",
        params: { identifier: variables.identifier, method: variables.method },
      });
    },
    onError: (error, variables) => {
      handleApiError(error, {
        404: () =>
          notifyInfo({
            message:
              variables.method === "phone"
                ? "No seller account uses that phone number."
                : "No seller account uses that email address.",
          }),
      });
    },
  });
}

export function useVendorResendResetCode() {
  return useMutation({
    mutationFn: (data: ForgotPasswordDTO) => AuthService.resendResetCode(data),
    onSuccess: (_data, variables) => {
      notifyInfo({
        message: "Code sent again",
        description: `Check your ${variables.method === "phone" ? "messages" : "inbox"}.`,
      });
    },
    onError: (error) => handleApiError(error),
  });
}

export function useVendorResetPassword() {
  return useMutation({
    mutationFn: (data: ResetPasswordDTO) => AuthService.resetPassword(data),
    onSuccess: () => {
      router.replace("/(auth)/reset-success");
    },
    onError: (error) => {
      handleApiError(error, {
        400: () =>
          notifyInfo({
            message: "That code is wrong or has expired.",
            description: "Check the code, or tap Resend code for a new one.",
          }),
      });
    },
  });
}

/** True when a 422 response has a field error on `field`. */
function hasFieldError(error: unknown, field: string): boolean {
  if (!isAxiosError(error) || error.response?.status !== 422) return false;
  const errors = (
    error.response.data as { errors?: Record<string, unknown> } | undefined
  )?.errors;
  return Boolean(errors && field in errors);
}

/** True when the backend says the verification challenge itself expired. */
const isExpiredChallenge = (error: unknown) =>
  hasFieldError(error, "verification_token");

function leaveExpiredChallenge() {
  pendingVerification.clear();
  notifyError({
    message: "Your verification expired",
    description: "Log in again and we will send new codes.",
  });
  router.replace("/(auth)/login");
}

/**
 * Confirms one emailed code. After the last required email the backend signs
 * the seller in (login response), otherwise it answers the updated challenge.
 */
export function useConfirmVendorEmail() {
  return useMutation({
    mutationFn: AuthService.confirmVerification,
    meta: { suppressGlobalError: true },
    onSuccess: async (result) => {
      if (result.kind === "challenge") {
        pendingVerification.update(result.challenge);
        return;
      }
      const remember = pendingVerification.get()?.remember ?? true;
      await startVendorSession(result.token.access, remember);
    },
    onError: (error) => {
      if (isExpiredChallenge(error)) leaveExpiredChallenge();
      // A wrong or expired code (422 on `code`) is shown by the screen.
    },
  });
}

export function useResendVendorEmailCode() {
  return useMutation({
    mutationFn: AuthService.resendVerification,
    meta: { suppressGlobalError: true },
    onSuccess: (challenge) => {
      pendingVerification.update(challenge);
      notifyInfo({
        message: "Code sent again",
        description: "Check your inbox.",
      });
    },
    onError: (error) => {
      if (isExpiredChallenge(error)) {
        leaveExpiredChallenge();
        return;
      }
      handleApiError(error);
    },
  });
}

// ---------------------------------------------------------------------------
// Native shop registration
// ---------------------------------------------------------------------------

/** Every active school (all pages), for the registration school picker. */
export function useRegistrationSchools(enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.seller.schools,
    queryFn: AuthService.listSchools,
    enabled,
    staleTime: 10 * 60 * 1000,
    meta: { suppressGlobalError: true },
  });
}

/**
 * POST /seller/shops/create. HTTP 201 hands the challenge to the Confirm
 * email screen, whose last confirm signs the seller in. Field errors (422)
 * are mapped by the screen (see registration.ts).
 */
export function useRegisterShop() {
  return useMutation({
    mutationFn: (input: RegisterShopDTO) => AuthService.registerShop(input),
    meta: { suppressGlobalError: true },
    onSuccess: (challenge) => {
      pendingVerification.set(challenge, true);
      // Replace: going back to a form whose account now exists would only
      // produce "email already used".
      router.replace("/(auth)/verify-email");
    },
  });
}

// ---------------------------------------------------------------------------
// Existing Stuqet account joining Stufood (see platform-join.ts for the
// contract). Only server answers move this flow on.
// ---------------------------------------------------------------------------

/**
 * "Verify": the login 202 already emailed the code, so this only checks the
 * challenge is still live (POST /seller/platform/verification/status) before
 * opening the code screen. An expired challenge sends the person to log in.
 */
export function useStartPlatformJoin() {
  return useMutation({
    mutationFn: (token: string) => PlatformJoinService.status(token),
    meta: { suppressGlobalError: true },
    onSuccess: () => {
      router.push("/(auth)/verify-join");
    },
    onError: (error) => {
      // An invalid / expired challenge is a 422 on `code`.
      if (hasFieldError(error, "code")) {
        pendingJoin.clear();
        notifyError({
          message: "Your verification expired",
          description: "Log in again to get a new code.",
        });
        router.replace("/(auth)/login");
        return;
      }
      handleApiError(error);
    },
  });
}

export function useResendPlatformJoinCode() {
  return useMutation({
    mutationFn: (token: string) => PlatformJoinService.resend(token),
    meta: { suppressGlobalError: true },
    onSuccess: (challenge) => {
      pendingJoin.markSent(challengeEmail(challenge));
      notifyInfo({
        message: "Code sent again",
        description: "Check your inbox.",
      });
    },
    onError: (error) => {
      // 422 on `code` is "Wait 60 seconds..." or an expired challenge: show
      // the server's message.
      handleApiError(error);
    },
  });
}

/**
 * Confirms the emailed code. The backend answers a restricted onboarding
 * token, which cannot open the vendor app: it is kept in memory only and the
 * "Set up your Stufood shop" screen opens. A wrong or expired code (422 on
 * `code`) is shown inline.
 */
export function useConfirmPlatformJoin() {
  return useMutation({
    mutationFn: PlatformJoinService.confirm,
    meta: { suppressGlobalError: true },
    onSuccess: async (result) => {
      const join = pendingJoin.get();
      if (result.onboardingRequired) {
        pendingOnboarding.set({
          email: join ? challengeEmail(join.challenge) : "",
          token: result.access,
          remember: join?.remember ?? true,
        });
        pendingJoin.clear();
        router.replace("/(auth)/join-shop");
        return;
      }
      const remember = join?.remember ?? true;
      pendingJoin.clear();
      await startVendorSession(result.access, remember);
    },
    onError: (error) => {
      switch (classifyLoginError(error)) {
        case "suspended":
          pendingJoin.clear();
          router.replace("/(auth)/suspended");
          break;
        case "under-review":
          pendingJoin.clear();
          router.replace("/(auth)/under-review");
          break;
        default:
          break;
      }
    },
  });
}

/**
 * GET /seller/platform/onboarding-status with the in-memory onboarding token.
 * Only runs while a token is held; the screen handles its errors.
 */
export function usePlatformOnboardingStatus(token: string | null) {
  return useQuery({
    queryKey: QUERY_KEYS.seller.platformOnboarding,
    queryFn: () => PlatformOnboardingService.status(token ?? ""),
    enabled: Boolean(token),
    retry: false,
    meta: { suppressGlobalError: true },
  });
}

/** Ends the onboarding flow and sends the seller back to log in. */
export function leavePlatformOnboarding(message?: {
  title: string;
  description: string;
}) {
  pendingOnboarding.clear();
  pendingJoin.clear();
  if (message) {
    notifyError({ message: message.title, description: message.description });
  }
  router.replace("/(auth)/login");
}

/**
 * POST /seller/platform/onboarding (PROPOSED, see platform-join.ts). A full
 * Stufood session opens the app; an expired onboarding token sends the seller
 * back to log in. Every other failure (route missing, 422 fields) is shown by
 * the screen.
 */
export function useCompletePlatformOnboarding() {
  return useMutation({
    mutationFn: PlatformOnboardingService.complete,
    meta: { suppressGlobalError: true },
    onSuccess: async (result) => {
      const remember = pendingOnboarding.get()?.remember ?? true;
      pendingOnboarding.clear();
      pendingJoin.clear();
      await startVendorSession(result.access, remember);
    },
    onError: (error) => {
      if (isOnboardingSessionExpired(error)) {
        leavePlatformOnboarding({
          title: "Your setup session expired",
          description: "Log in again to finish setting up your Stufood shop.",
        });
      }
    },
  });
}
