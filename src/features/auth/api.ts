import { axiosInstance, axiosPrivate } from "~/lib/config/axios";
import { isCustomerApp, isVendorApp } from "~/lib/config/features";
import { getToken } from "~/lib/secure-storage";
import { normalizePhone } from "./schemas";
import type {
  ForgotPasswordDTO,
  LoginDTO,
  LoginResponse,
  ResetPasswordDTO,
  Token,
  User,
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
  // (wrong password), "User is banned", and for sellers "Your seller account
  // is under review. We will notify you once approved.".
  login: async (data: LoginDTO): Promise<Token> => {
    const method = data.method ?? "email";
    const { data: response } = await axiosInstance.post<LoginResponse>(
      "/auth/login",
      {
        login_by: method,
        // The API reads the phone number from the `email` field too.
        email: method === "phone" ? normalizePhone(data.email) : data.email,
        password: data.password,
        user_type: data.userType ?? (isVendorApp ? "seller" : "customer"),
        identity_matrix: LOGIN_IDENTITY_MATRIX,
      },
    );
    return { access: response.access_token, userType: response.user?.type };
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
