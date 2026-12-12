import { axiosInstance, axiosPrivate } from "~/lib/config/axios";
import { isDemoMode } from "~/demo/flag";
import type { IdentifierMethod, LoginResponse } from "~/features/auth/types";
import { normalizePhone } from "~/features/auth/schemas";

export interface SignupInput {
  name: string;
  method: IdentifierMethod;
  /** Email address, or the phone number (without spaces) when `method` is phone. */
  contact: string;
  password: string;
}

export interface SignupResult {
  access: string;
  userType?: string;
  /** False when the backend sent a code that must be confirmed (email_verification on). */
  verified: boolean;
}

const value = (method: IdentifierMethod, contact: string) =>
  method === "phone" ? normalizePhone(contact) : contact.trim();

// Contact verification.
// - Demo mode keeps the approved design: the email or phone is verified BEFORE
//   the account exists, through the proposed pre-signup pair
//   POST /auth/verify-contact/send and /auth/verify-contact/confirm
//   (TODO(backend): neither exists in routes/api.php).
// - Against the real API the order is reversed: POST /auth/signup creates the
//   account and returns a token (and emails/texts a code when the
//   `email_verification` setting is on), then POST /auth/confirm_code and
//   GET /auth/resend_code (both Bearer) verify it.
const OnboardingService = {
  /** Sends (or re-sends) the verification code. */
  sendCode: async (
    method: IdentifierMethod,
    contact: string,
  ): Promise<void> => {
    if (isDemoMode) {
      await axiosInstance.post("/auth/verify-contact/send", {
        method,
        value: value(method, contact),
      });
      return;
    }
    // GET /auth/resend_code (AuthController::resendCode), signed in.
    await axiosPrivate.get("/auth/resend_code");
  },

  confirmCode: async (
    method: IdentifierMethod,
    contact: string,
    code: string,
  ): Promise<void> => {
    if (isDemoMode) {
      await axiosInstance.post("/auth/verify-contact/confirm", {
        method,
        value: value(method, contact),
        code,
      });
      return;
    }
    // POST /auth/confirm_code: 200 `{ result: false }` on a wrong code
    // (axios.ts rejects it), 422 when not six digits.
    await axiosPrivate.post("/auth/confirm_code", { verification_code: code });
  },

  // POST /auth/signup (AuthController::signup): name, email_or_phone,
  // register_by, password + password_confirmation. Answers like a login
  // (access_token + user). Validation failures are 422
  // `{ result: false, message: [...], errors }`.
  signup: async (input: SignupInput): Promise<SignupResult> => {
    const { data } = await axiosInstance.post<LoginResponse>("/auth/signup", {
      name: input.name.trim(),
      email_or_phone: value(input.method, input.contact),
      register_by: input.method,
      password: input.password,
      password_confirmation: input.password,
    });
    return {
      access: data.access_token,
      userType: data.user?.type,
      verified: data.user?.email_verified ?? true,
    };
  },
};

export default OnboardingService;
