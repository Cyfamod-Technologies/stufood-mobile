import { axiosInstance } from "~/lib/config/axios";
import type { LoginResponse, Token } from "./types";

// ---------------------------------------------------------------------------
// Joining Stufood with an existing Stuqet account.
//
// TODO(backend V-24): NONE of this exists on the backend yet. It is the
// PROPOSED contract (stuqet-backend docs/backend-changes-for-vendor-app.md,
// V-24, and docs/01-platform-registration-guide.md "Joining the other
// platform"), modelled on the 202 `verification_required` login answer and
// the /seller/registration/verification/* routes. Against today's backend the
// 202 never arrives, so nothing here runs; only demo mode implements it.
//
// Security rules the app keeps (from the registration guide):
// - The app never decides that someone owns an account. Only a server 202
//   `platform_join_required` (sent after the backend checked the password)
//   opens this flow, and only the server's confirm answer (a login response
//   with a token) signs anyone in.
// - The join token is not a login token. It lives in JS memory only (never
//   persisted, never in a URL) and the password is never kept.
// ---------------------------------------------------------------------------

/**
 * Proposed HTTP 202 of POST /seller/shops/create and POST /auth/login
 * (`user_type=seller`) when the email and password match an existing account
 * that is not activated for Stufood yet. No token is issued.
 */
export interface PlatformJoinChallenge {
  result: true;
  code: "platform_join_required";
  message: string;
  /** Opaque token binding the challenge to that user and to `platform`. */
  join_token: string;
  /** Masked account email (`a***@example.com`), for display only. */
  email: string;
  /** Where the account already lives: "product" = Stuqet. */
  existing_platform: "product" | "food";
  /** The platform being joined: always "food" for this app. */
  platform: "food";
}

/** Proposed answer of POST /seller/platform-join/send and /resend. */
export interface PlatformJoinCodeSent {
  result: true;
  message: string;
  /** Masked account email the code went to. */
  email: string;
  /** Seconds until another code may be requested (default 60). */
  resend_available_in?: number;
}

export function isPlatformJoinChallenge(
  data: unknown,
): data is PlatformJoinChallenge {
  return (
    typeof data === "object" &&
    data !== null &&
    (data as { code?: unknown }).code === "platform_join_required" &&
    typeof (data as { join_token?: unknown }).join_token === "string"
  );
}

/** Thrown by login / registration when the server answers the 202 above. */
export class PlatformJoinRequiredError extends Error {
  readonly challenge: PlatformJoinChallenge;

  constructor(challenge: PlatformJoinChallenge) {
    super(challenge.message || "Verify your account to continue.");
    this.name = "PlatformJoinRequiredError";
    this.challenge = challenge;
  }
}

// Held in memory only; cleared on success, on leaving the flow, and when the
// server says the token expired.
let pending: {
  challenge: PlatformJoinChallenge;
  remember: boolean;
  /** Masked email the last code went to (from send/resend). */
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

// TODO(backend V-24): proposed routes, under /api/v2 like the others.
export const PlatformJoinService = {
  // POST /seller/platform-join/send { join_token } -> emails a 6-digit code
  // to the account email. 422 on `join_token` when the token expired.
  send: async (joinToken: string): Promise<PlatformJoinCodeSent> => {
    const { data } = await axiosInstance.post<PlatformJoinCodeSent>(
      "/seller/platform-join/send",
      { join_token: joinToken },
    );
    return data;
  },

  // POST /seller/platform-join/resend { join_token } -> a new code (60 s
  // between codes: 422 on `code`, like the registration resend).
  resend: async (joinToken: string): Promise<PlatformJoinCodeSent> => {
    const { data } = await axiosInstance.post<PlatformJoinCodeSent>(
      "/seller/platform-join/resend",
      { join_token: joinToken },
    );
    return data;
  },

  // POST /seller/platform-join/confirm { join_token, code } -> the normal
  // login response. Wrong/expired code or too many attempts: 422 on `code`;
  // expired token: 422 on `join_token`; under review / suspended: the login
  // 401s with `code`.
  confirm: async (input: {
    joinToken: string;
    code: string;
  }): Promise<Token> => {
    const { data } = await axiosInstance.post<LoginResponse>(
      "/seller/platform-join/confirm",
      { join_token: input.joinToken, code: input.code },
    );
    if (!data.access_token) throw new Error("Verification failed. Try again.");
    return { access: data.access_token, userType: data.user?.type };
  },
};
