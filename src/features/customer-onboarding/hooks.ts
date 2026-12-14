import { useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import { axiosPrivate } from "~/lib/config/axios";
import { useAuthStore } from "~/hooks/use-auth-store";
import { saveToken } from "~/lib/secure-storage";
import { getApiMessage } from "~/features/auth/errors";
import { isDemoMode } from "~/demo/flag";
import { handleApiError } from "~/lib/utils/error-handler";
import { notifyError, notifyInfo } from "~/lib/utils/toast";
import { useRoleStore } from "~/lib/stores/role-store";
import OnboardingService, { type SignupInput, type SignupResult } from "./api";
import type { IdentifierMethod } from "~/features/auth/types";

export function useSendContactCode() {
  return useMutation({
    mutationFn: ({
      method,
      contact,
    }: {
      method: IdentifierMethod;
      contact: string;
    }) => OnboardingService.sendCode(method, contact),
    onError: (error) =>
      notifyError({
        message: getApiMessage(error) ?? "We could not send the code.",
      }),
    meta: { suppressGlobalError: true },
  });
}

export function useConfirmContactCode() {
  return useMutation({
    mutationFn: (input: {
      method: IdentifierMethod;
      contact: string;
      code: string;
    }) =>
      OnboardingService.confirmCode(input.method, input.contact, input.code),
    meta: { suppressGlobalError: true },
  });
}

async function storeSession(access: string) {
  useAuthStore.getState().setAuthToken({ access });
  axiosPrivate.defaults.headers.common["Authorization"] = `Bearer ${access}`;
  await saveToken(access);
  useRoleStore.getState().setRole("customer");
}

/** The role picker (next) decides the side of the app. */
export const openRolePicker = () => router.replace("/(auth)/role");

/**
 * Creates the account and keeps its session (the signup answers with a
 * token). In demo mode the contact was verified first, so the role picker
 * opens straight away. Against the real API the signup
 * returns the token; when the backend sent a code (`verified` false) the
 * screen asks for it before the role picker.
 */
export function useSignup() {
  return useMutation({
    mutationFn: (input: SignupInput): Promise<SignupResult> =>
      OnboardingService.signup(input),
    onSuccess: async (result) => {
      await storeSession(result.access);
      if (isDemoMode || result.verified) openRolePicker();
    },
    onError: (error) => {
      const text = getApiMessage(error);
      if (text) notifyInfo({ message: text });
      else handleApiError(error);
    },
    meta: { suppressGlobalError: true },
  });
}
