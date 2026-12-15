import { axiosInstance } from "~/lib/config/axios";
import type { LoginResponse, Token, VerificationEmail } from "./types";

// ---------------------------------------------------------------------------
// Joining Stufood with an existing Stuqet account.
//
// Backend contract (stuqet-backend origin/dev: AuthController::login,
// app/Services/SellerPlatformVerification.php, PlatformVerificationController,
// docs/mobile-api-reference.md "Existing seller platform join (v2)"):
//
// 1. POST /auth/login with `user_type=seller` and `platform=stufood`. When the
//    account's shop is not a food shop and the account email has not been
//    verified for Stufood yet, the answer is HTTP 202
//    `platform_verification_required` with a `verification_token` and NO login
//    token. The backend has already emailed the 6-digit code at that point.
// 2. POST /seller/platform/verification/{status,resend,confirm}, all with
//    `{ verification_token, platform }` (+ `code` for confirm).
// 3. A correct code returns the seller login shape but the token is a
//    one-hour ONBOARDING token (`onboarding_required: true`, code
//    `platform_onboarding_required`). It can only call GET auth/user,
//    auth/logout and seller/platform/onboarding-status; every other route is
//    403. It is never a dashboard token, so the app does not store it or open
//    the tabs. Later password logins (same `platform`) answer 200 with the
//    same onboarding shape, no new code.
//    The backend does not implement the shop onboarding that follows yet
//    ("No endpoint in this pass completes that step").
//
// Security rules the app keeps:
// - The app never decides that someone owns an account. Only the server's 202
//   (sent after it checked the password) opens this flow.
// - The verification token lives in JS memory only (never persisted, never in
//   a URL) and the password is never kept.
// ---------------------------------------------------------------------------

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
  constructor() {
    super("Finish setting up your Stufood shop to continue.");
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

// The email verified for Stufood whose shop onboarding is still pending.
let onboarding: { email: string } | null = null;

export const pendingOnboarding = {
  set(email: string) {
    onboarding = { email };
  },
  get() {
    return onboarding;
  },
  clear() {
    onboarding = null;
  },
};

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

  // POST /confirm -> the seller login shape with a restricted ONBOARDING
  // token (see the header). `onboardingRequired` is false only if the backend
  // ever returns a normal session here.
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
