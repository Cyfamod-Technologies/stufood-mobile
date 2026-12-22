import { axiosInstance, axiosPrivate } from "~/lib/config/axios";
import { isCustomerApp, isVendorApp } from "~/lib/config/features";
import { getToken } from "~/lib/secure-storage";
import {
  isPlatformJoinChallenge,
  isPlatformOnboardingResponse,
  JOIN_PLATFORM,
  PlatformJoinRequiredError,
  PlatformOnboardingRequiredError,
  type PlatformJoinChallenge,
} from "./platform-join";
import { normalizePhone } from "./schemas";
import {
  VerificationRequiredError,
  type ForgotPasswordDTO,
  type LoginDTO,
  type LoginResponse,
  type RegisterShopDTO,
  type ResetPasswordDTO,
  type School,
  type Token,
  type User,
  type VerificationChallenge,
} from "./types";

// Endpoints are relative to the /api/v2 root (backend: routes/api.php,
// `v2/auth` group, AuthController + PasswordResetController).
const resolveIdentifier = (data: ForgotPasswordDTO) =>
  data.method === "phone" ? normalizePhone(data.identifier) : data.identifier;

/**
 * AuthController::login answers 401 "Identity matrix error" to every customer
 * login without a non-empty `identity_matrix` (PayhereUtility::
 * create_wallet_reference only checks it is not empty; it is not a secret).
 * Sellers and riders skip the check, so sending it always is harmless.
 */
const LOGIN_IDENTITY_MATRIX = "stuqet-mobile";

/**
 * Email resets name the account table (PasswordResetController):
 * - `user_type=customer` (customer app) runs CustomerPasswordReset: the code is
 *   checked against that email, password min 8 + confirmation.
 * - `user_type=seller` (vendor app) looks the email up among sellers only and
 *   checks the code together with the email, password min 6 + confirmation.
 * Phone resets keep the legacy path that finds the account by the code alone.
 */
const resetType = (method: ForgotPasswordDTO["method"] | undefined) =>
  method !== "email"
    ? {}
    : isCustomerApp
      ? { user_type: "customer" }
      : isVendorApp
        ? { user_type: "seller" }
        : {};

// The signed-in user's id, cached per token. The cart and checkout routes
// (CartController, ShippingController…) take `user_id` in the body.
let cachedUser: { token: string; id: number } | null = null;

const AuthService = {
  // POST /auth/login — `user_type` picks which account table is searched
  // (sellers for the vendor app, customers for the customer app). Failures are
  // HTTP 401 `{ result: false, message }`: "User not found", "Unauthorized"
  // (wrong password), "User is banned" (`code: suspended`), and for sellers
  // "Your seller account is under review…" (`code: under_review`). A seller
  // whose registration email is not confirmed gets HTTP 202 with a
  // verification challenge and no token: thrown as VerificationRequiredError.
  // The vendor app also sends `platform=stufood`: an existing Stuqet seller
  // (non-food shop) whose email is not verified for Stufood gets HTTP 202
  // `platform_verification_required` (no token, code already emailed): thrown
  // as PlatformJoinRequiredError. Once verified, the answer is 200 with an
  // onboarding-only token (`onboarding_required`): thrown as
  // PlatformOnboardingRequiredError carrying that token for the shop setup
  // screen, never stored (see platform-join.ts).
  login: async (data: LoginDTO): Promise<Token> => {
    const method = data.method ?? "email";
    const { data: response } = await axiosInstance.post<
      LoginResponse | VerificationChallenge | PlatformJoinChallenge
    >("/auth/login", {
      login_by: method,
      // The API reads the phone number from the `email` field too.
      email: method === "phone" ? normalizePhone(data.email) : data.email,
      password: data.password,
      user_type: data.userType ?? (isVendorApp ? "seller" : "customer"),
      identity_matrix: LOGIN_IDENTITY_MATRIX,
      ...(isVendorApp ? { platform: JOIN_PLATFORM } : {}),
    });
    if (isPlatformJoinChallenge(response)) {
      throw new PlatformJoinRequiredError(response);
    }
    if (response.code === "verification_required") {
      throw new VerificationRequiredError(response as VerificationChallenge);
    }
    if (isPlatformOnboardingResponse(response)) {
      const onboardingToken = (response as LoginResponse).access_token;
      if (!onboardingToken) throw new Error("Sign-in failed. Try again.");
      throw new PlatformOnboardingRequiredError(onboardingToken);
    }
    const login = response as LoginResponse;
    if (!login.access_token) throw new Error("Sign-in failed. Try again.");
    return { access: login.access_token, userType: login.user?.type };
  },

  // POST /seller/shops/create (ShopController::store, public, throttle 6/min).
  // HTTP 201: the SellerEmailVerification challenge (no login token): one
  // code for the account email, plus one for the school email of a student.
  // HTTP 422 `{ result: false, message: string[], errors }` for validation
  // (email already used: 422 on `email`; school email linked to another
  // account: 422 on `school_email`). An email that already belongs to a
  // Stuqet seller is just that 422 on `email`: the register screen then sends
  // the person to Log in, where the `platform=stufood` login starts the join.
  registerShop: async (
    input: RegisterShopDTO,
  ): Promise<VerificationChallenge> => {
    const { data } = await axiosInstance.post<VerificationChallenge>(
      "/seller/shops/create",
      { ...input, phone: normalizePhone(input.phone) },
    );
    if (data.code !== "verification_required" || !data.verification_token) {
      throw new Error("Registration failed. Try again.");
    }
    return data;
  },

  // GET /schools (SchoolController::index): active schools with their
  // `student_email_domains`, Laravel pagination (`meta.last_page`, max 100 per
  // page). Every page is fetched so no school is silently missing.
  listSchools: async (): Promise<School[]> => {
    const schools: School[] = [];
    for (let page = 1, last = 1; page <= last; page += 1) {
      const { data } = await axiosInstance.get<{
        data: School[];
        meta?: { last_page?: number };
      }>("/schools", { params: { page, per_page: 100 } });
      schools.push(...(data.data ?? []));
      // Stop at 50 pages (5,000 schools) in case `last_page` is ever wrong.
      last = Math.min(data.meta?.last_page ?? 1, 50);
    }
    return schools.map((school) => ({
      ...school,
      student_email_domains: (school.student_email_domains ?? []).map(
        (domain) => domain.toLowerCase(),
      ),
    }));
  },

  logout: async (_data: { token: string }): Promise<void> => {
    await axiosPrivate.get("/auth/logout");
  },

  // POST /auth/password/forget_request — emails (or texts) a 6-digit code.
  // Legacy path: 404 "User is not found" when no account matches. Customer
  // path (`user_type=customer`, email only): always "If the account exists…",
  // 422 when asked again within a minute.
  forgotPassword: async (data: ForgotPasswordDTO) => {
    const { data: response } = await axiosInstance.post(
      "/auth/password/forget_request",
      {
        send_code_by: data.method,
        email_or_phone: resolveIdentifier(data),
        ...resetType(data.method),
      },
    );
    return response;
  },

  // POST /auth/password/resend_code
  resendResetCode: async (data: ForgotPasswordDTO) => {
    const { data: response } = await axiosInstance.post(
      "/auth/password/resend_code",
      {
        verify_by: data.method,
        email_or_phone: resolveIdentifier(data),
        ...resetType(data.method),
      },
    );
    return response;
  },

  // POST /auth/password/confirm_reset. Legacy and seller paths: HTTP 200
  // `{ result: false, message: "No user is found" }` for a wrong code (the
  // seller path also needs the email). Customer path: email + code + password
  // (min 8, confirmed); a wrong or expired code is a 422 on
  // `verification_code`.
  resetPassword: async (data: ResetPasswordDTO) => {
    const typed = resetType(data.method);
    const { data: response } = await axiosInstance.post(
      "/auth/password/confirm_reset",
      {
        verification_code: data.code,
        password: data.password,
        ...("user_type" in typed && data.identifier
          ? {
              ...typed,
              email_or_phone: data.identifier.trim(),
              password_confirmation: data.password,
            }
          : {}),
      },
    );
    return response;
  },

  // POST /seller/registration/verification/status — the current challenge.
  verificationStatus: async (token: string) => {
    const { data } = await axiosInstance.post<VerificationChallenge>(
      "/seller/registration/verification/status",
      { verification_token: token },
    );
    return data;
  },

  // POST /seller/registration/verification/confirm. While another email is
  // still unconfirmed: the challenge; after the last one: the login response
  // with `access_token`. A wrong/expired code is a 422 on `code`; an expired
  // challenge a 422 on `verification_token` (log in again for new codes).
  confirmVerification: async (input: {
    token: string;
    purpose: "account" | "school";
    code: string;
  }): Promise<
    | { kind: "done"; token: Token }
    | { kind: "challenge"; challenge: VerificationChallenge }
  > => {
    const { data } = await axiosInstance.post<
      LoginResponse | VerificationChallenge
    >("/seller/registration/verification/confirm", {
      verification_token: input.token,
      purpose: input.purpose,
      code: input.code,
    });
    if (data.code === "verification_required") {
      return { kind: "challenge", challenge: data as VerificationChallenge };
    }
    const login = data as LoginResponse;
    if (!login.access_token) throw new Error("Verification failed. Try again.");
    return {
      kind: "done",
      token: { access: login.access_token, userType: login.user?.type },
    };
  },

  // POST /seller/registration/verification/resend — a new code for one email
  // (60 s between resends: 422 on `code`).
  resendVerification: async (input: {
    token: string;
    purpose: "account" | "school";
  }) => {
    const { data } = await axiosInstance.post<VerificationChallenge>(
      "/seller/registration/verification/resend",
      { verification_token: input.token, purpose: input.purpose },
    );
    return data;
  },

  // GET /auth/user — the authenticated user row.
  getProfile: async (): Promise<User> => {
    const { data: response } = await axiosPrivate.get<User>("/auth/user");
    return { ...response, full_name: response.name };
  },

  /** Id of the signed-in user (GET /auth/user once per token). */
  currentUserId: async (): Promise<number> => {
    const token = (await getToken()) ?? "";
    if (cachedUser && cachedUser.token === token) return cachedUser.id;
    const { data } = await axiosPrivate.get<User>("/auth/user");
    if (typeof data.id !== "number") throw new Error("No signed-in user");
    cachedUser = { token, id: data.id };
    return data.id;
  },
};

export default AuthService;
