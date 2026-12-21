import { axiosInstance } from "~/lib/config/axios";
import type { LoginResponse, Token, VerificationEmail } from "./types";

// Cross-platform email proof yields a short-lived onboarding session. Keep it in
// memory, use it only for onboarding calls, then store the full session returned
// by completion. Never put either token or the password into route parameters.

/** The platform this app joins (`platform` body field). */
export const JOIN_PLATFORM = "stufood";

/**
 * HTTP 202 of POST /auth/login (`user_type=seller`, `platform=stufood`) for an
 * existing seller whose email is not verified for Stufood yet. No token.
 */
export interface PlatformJoinChallenge {
  result: true;
  code: "platform_verification_required";
  message?: string;
  /** The platform being joined: always "stufood" for this app. */
  platform: "stufood" | "stuqet";
  /** Opaque 64-character token binding the challenge to that user + platform. */
  verification_token: string;
  /** The account email the code went to (`purpose: "account"`). */
  emails: VerificationEmail[];
  /** The code email could not be sent (offer Resend). */
  delivery_failed: boolean;
}

/** Account email of a challenge, for display. */
export function challengeEmail(challenge: PlatformJoinChallenge): string {
  return (
    challenge.emails.find((e) => e.purpose === "account")?.email ??
    challenge.emails[0]?.email ??
    ""
  );
}

export function isPlatformJoinChallenge(
  data: unknown,
): data is PlatformJoinChallenge {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { code?: unknown }).code === "platform_verification_required" &&
    typeof (data as { verification_token?: unknown }).verification_token ===
      "string"
  );
}

/**
 * A login / confirm answer that carries the restricted onboarding token
 * (`onboarding_required`, code `platform_onboarding_required`).
 */
export function isPlatformOnboardingResponse(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  const body = data as { code?: unknown; onboarding_required?: unknown };
  return (
    body.onboarding_required === true ||
    body.code === "platform_onboarding_required"
  );
}

/** Thrown by login when the server answers the 202 above. */
export class PlatformJoinRequiredError extends Error {
  readonly challenge: PlatformJoinChallenge;

  constructor(challenge: PlatformJoinChallenge) {
    super(challenge.message || "Verify your account to continue.");
    this.name = "PlatformJoinRequiredError";
    this.challenge = challenge;
  }
}

/**
 * Thrown by login when the email is already verified for Stufood but the shop
 * onboarding is still pending: the answer holds only an onboarding token.
 */
export class PlatformOnboardingRequiredError extends Error {
  readonly access: string;
  constructor(access: string) {
    super("Finish setting up your shop to continue.");
    this.access = access;
    this.name = "PlatformOnboardingRequiredError";
  }
}

// Held in memory only; cleared on leaving the flow.
let pending: {
  challenge: PlatformJoinChallenge;
  remember: boolean;
  /** Email the last code went to (from resend). */
  sentTo: string | null;
} | null = null;

export const pendingJoin = {
  set(challenge: PlatformJoinChallenge, remember: boolean) {
    pending = { challenge, remember, sentTo: null };
  },
  markSent(email: string) {
    if (pending) pending = { ...pending, sentTo: email };
  },
  get() {
    return pending;
  },
  clear() {
    pending = null;
  },
};

// This restricted token must never enter the normal auth store.
let onboarding: { email: string; access: string; remember: boolean } | null =
  null;
export const pendingOnboarding = {
  set(email: string, access: string, remember: boolean) {
    onboarding = { email, access, remember };
  },
  get() {
    return onboarding;
  },
  clear() {
    onboarding = null;
  },
};

export interface PlatformOnboardingStatus {
  result: true;
  platform: "stufood";
  business_category: "food";
  account: { name: string; email: string; phone: string | null };
  destination_shop: {
    id: number;
    name: string;
    address: string;
    phone: string | null;
  } | null;
}
export type PlatformShopInput =
  { shop_name: string; address: string; phone: string } | { shop_id: number };

/** Answer of POST /seller/platform/verification/{status,resend}. */
export type PlatformJoinStatus = PlatformJoinChallenge;

const body = (token: string) => ({
  verification_token: token,
  platform: JOIN_PLATFORM,
});

// Routes under /api/v2/seller/platform/verification (public, throttled).
// Failures: 422 on `code` for a wrong / expired / replayed code, an expired
// challenge or too many attempts (and "Wait 60 seconds" on resend); 403 for a
// banned or ineligible account.
export const PlatformJoinService = {
  onboardingStatus: async (
    access: string,
  ): Promise<PlatformOnboardingStatus> => {
    const { data } = await axiosInstance.get<PlatformOnboardingStatus>(
      "/seller/platform/onboarding-status",
      { headers: { Authorization: `Bearer ${access}` } },
    );
    return data;
  },
  complete: async (
    access: string,
    input: PlatformShopInput,
  ): Promise<Token> => {
    const { data } = await axiosInstance.post<LoginResponse>(
      "/seller/platform/onboarding-complete",
      { ...input, platform: JOIN_PLATFORM },
      { headers: { Authorization: `Bearer ${access}` } },
    );
    if (!data.access_token || isPlatformOnboardingResponse(data))
      throw new Error("Shop setup did not complete. Please try again.");
    return { access: data.access_token, userType: data.user?.type };
  },
  // POST /status -> the challenge again (checks the token is still live).
  status: async (token: string): Promise<PlatformJoinStatus> => {
    const { data } = await axiosInstance.post<PlatformJoinStatus>(
      "/seller/platform/verification/status",
      body(token),
    );
    return data;
  },

  // POST /resend -> a new code (60 s between codes), answers the challenge.
  resend: async (token: string): Promise<PlatformJoinStatus> => {
    const { data } = await axiosInstance.post<PlatformJoinStatus>(
      "/seller/platform/verification/resend",
      body(token),
    );
    return data;
  },

  // Confirm email proof; onboarding remains separate from full vendor access.
  confirm: async (input: {
    token: string;
    code: string;
  }): Promise<Token & { onboardingRequired: boolean }> => {
    const { data } = await axiosInstance.post<LoginResponse>(
      "/seller/platform/verification/confirm",
      { ...body(input.token), code: input.code },
    );
    if (!data.access_token) throw new Error("Verification failed. Try again.");
    return {
      access: data.access_token,
      userType: data.user?.type,
      onboardingRequired: isPlatformOnboardingResponse(data),
    };
  },
};
