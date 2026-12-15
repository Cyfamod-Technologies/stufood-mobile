import type { SHOP_BUSINESS_CATEGORY } from "./constants";

export interface Token {
  access: string;
  /** Account type from the login response (`customer`, `delivery_boy`, `seller`). */
  userType?: string;
}

/** How a person identifies themselves: the backend accepts email or phone. */
export type IdentifierMethod = "email" | "phone";

export interface LoginDTO {
  /** Email address, or phone number when `method` is "phone". */
  email: string;
  password: string;
  /** Defaults to "email". Phone login is offered in the vendor app only. */
  method?: IdentifierMethod;
  /** Vendor "Remember me" choice (persisted for the next cold start). */
  remember?: boolean;
  /** Overrides the account table searched: the customer app tries `customer`, then `delivery_boy`. */
  userType?: "customer" | "delivery_boy";
}

/** One email a new seller must confirm (`account`, plus `school` for students). */
export interface VerificationEmail {
  purpose: "account" | "school";
  email: string;
  verified: boolean;
}

/**
 * HTTP 202 of POST /auth/login (`user_type=seller`) and the answer of
 * /seller/registration/verification/* while an email is still unconfirmed
 * (SellerEmailVerification). The token is not a login token.
 */
export interface VerificationChallenge {
  result: true;
  code: "verification_required";
  verification_token: string;
  emails: VerificationEmail[];
  /** An email could not be sent (the codes are still valid; offer resend). */
  delivery_failed: boolean;
}

/** `student_status` of POST /seller/shops/create. */
export type StudentStatus = "student" | "non_student";

/** One row of GET /schools (SchoolResource; active schools only). */
export interface School {
  id: number;
  name: string;
  /**
   * Approved student mailbox domains, lowercase (`students.example.edu.ng`).
   * Empty: student registration is unavailable for this school.
   */
  student_email_domains: string[];
  slug: string | null;
  logo_id: number | null;
  logo_url: string | null;
}

/**
 * Body of POST /seller/shops/create (SellerRegistrationRequest). The vendor
 * app always sends `business_category: "food"` (Stufood); it is never a user
 * choice. `school_id` / `school_email` only for students.
 */
export interface RegisterShopDTO {
  name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation: string;
  shop_name: string;
  address: string;
  business_category: typeof SHOP_BUSINESS_CATEGORY;
  student_status: StudentStatus;
  school_id?: number;
  school_email?: string;
}

/** Shape returned by GET /auth/user (the authenticated `User` row). */
export interface User {
  id?: number;
  email: string | null;
  name?: string;
  phone?: string | null;
  /** Alias of `name`, kept for the customer settings screen. */
  full_name?: string;
  /** `customer`, `delivery_boy` or `seller`. */
  user_type?: string;
  /** Avatar URL (AuthController::user adds it). */
  avatar_url?: string | null;
  email_verified?: boolean;
}

/** Response of POST /auth/login (Sanctum bearer token; it does not expire). */
export interface LoginResponse {
  result: boolean;
  message: string;
  /** "verification_required" / "platform_verification_required" on the seller
   * 202s; "platform_onboarding_required" when the token is onboarding-only;
   * "under_review" and "suspended" on the seller 401s. */
  code?: string;
  /** True when `access_token` only allows platform onboarding (not the app). */
  onboarding_required?: boolean;
  /** Destination platform of an onboarding token. */
  platform?: string;
  access_token: string;
  user: {
    id: number;
    type: string;
    name: string;
    email: string;
    avatar: string | null;
    phone: string | null;
    email_verified: boolean;
  };
}

/** POST /auth/password/forget_request and /auth/password/resend_code. */
export interface ForgotPasswordDTO {
  /** Email address or phone number, matching `method`. */
  identifier: string;
  method: IdentifierMethod;
}

/** POST /auth/password/confirm_reset. The legacy path looks the account up by
 * the code alone; the customer path (email) also needs the email. */
export interface ResetPasswordDTO {
  code: string;
  password: string;
  /** Customer app: the email or phone the code was sent to. */
  identifier?: string;
  method?: IdentifierMethod;
}

/** Outcome of a failed login, derived from the backend's 401 message. */
export type LoginFailure =
  "suspended" | "under-review" | "invalid-credentials" | "other";

/** Seller account that still has to confirm its email(s) before signing in. */
export class VerificationRequiredError extends Error {
  readonly challenge: VerificationChallenge;

  constructor(challenge: VerificationChallenge) {
    super("Confirm your email to continue.");
    this.name = "VerificationRequiredError";
    this.challenge = challenge;
  }
}
