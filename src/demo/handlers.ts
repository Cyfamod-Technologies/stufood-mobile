import type {
  FoodAvailabilityInfo,
  FoodMeta,
} from "~/features/seller-products/types";
import type { RawNotification } from "~/features/seller-notifications/types";
import type { RawMessage } from "~/features/seller-messages/types";
import type {
  RawOrderDetail,
  RawOrderSummary,
} from "~/features/seller-orders/types";
import { demoControl } from "./control";
import {
  DEMO_ACCOUNTS,
  DEMO_RESET_CODE,
  REGISTERED_ACCOUNTS,
  findAccount,
} from "./data/accounts";
import { CATEGORY_TREE, categoryName } from "./data/categories";
import { customerById } from "./data/customers";
import { AUTO_REPLIES } from "./data/messages";
import { COMMISSION_RATE, MINIMUM_WITHDRAWAL } from "./data/money";
import { PAYMENT_LABELS, orderSubtotal, orderTotal } from "./data/orders";
import { DEMO_SCHOOLS, TAKEN_SCHOOL_EMAIL } from "./data/schools";
import { SUPPORT_REPLIES } from "./data/support";
import { VERIFICATION_FORM } from "./data/verification";
import { getDb, refreshShop } from "./db";
import { dmy, messageStamp, monthDay, naira, notificationDate } from "./format";
import { demoImage } from "./images";
import type {
  DemoAccount,
  DemoDataSet,
  DemoDb,
  DemoListing,
  DemoOrder,
} from "./types";

// ---------------------------------------------------------------------------
// Plumbing
// ---------------------------------------------------------------------------

/** What a handler returns; the adapter turns it into an axios response. */
export interface DemoResult {
  status?: number;
  data: unknown;
}

export interface DemoRequest {
  method: string;
  /** Path after /api/v2, without the query string. */
  path: string;
  query: Record<string, unknown>;
  body: Record<string, unknown>;
  /** Signed-in data set, or null without a valid demo token. */
  set: DemoDataSet | null;
  /** Bearer token of the request ("" without one). */
  token: string;
}

type Handler = (request: DemoRequest, params: string[]) => DemoResult;

interface Route {
  method: string;
  pattern: RegExp;
  handler: Handler;
  /** Public routes work without a session. */
  public: boolean;
}

const routes: Route[] = [];

function on(
  method: "GET" | "POST",
  pattern: RegExp,
  handler: Handler,
  isPublic = false,
) {
  routes.push({ method, pattern, handler, public: isPublic });
}

const ok = (data: unknown = {}): DemoResult => ({ data });
const message = (text: string): DemoResult => ({
  data: { result: true, message: text },
});
/** HTTP 200 `{ result: false }`, which axios.ts turns into a rejection. */
const refuse = (text: string): DemoResult => ({
  data: { result: false, message: text },
});
const fail = (
  status: number,
  text: string,
  extra: object = {},
): DemoResult => ({
  status,
  data: { result: false, message: text, ...extra },
});

const SESSION_PREFIX = "demo-token:";

export function tokenFor(set: DemoDataSet): string {
  return `${SESSION_PREFIX}${set}`;
}

export function dataSetFromToken(token: string | null): DemoDataSet | null {
  if (!token?.startsWith(SESSION_PREFIX)) return null;
  const set = token.slice(SESSION_PREFIX.length);
  return set === "food" || set === "fresh" ? set : null;
}

const asString = (value: unknown): string =>
  typeof value === "string" ? value : value == null ? "" : String(value);

const asNumber = (value: unknown): number => Number(value) || 0;

function paginate<T>(rows: T[], query: DemoRequest["query"], perPage = 10) {
  const page = Math.max(1, asNumber(query.page) || 1);
  const lastPage = Math.max(1, Math.ceil(rows.length / perPage));
  return {
    data: rows.slice((page - 1) * perPage, page * perPage),
    meta: {
      current_page: page,
      last_page: lastPage,
      per_page: perPage,
      total: rows.length,
    },
    links: { next: page < lastPage ? `?page=${page + 1}` : null },
  };
}

const newestFirst = <T extends { id: number }>(rows: T[]): T[] =>
  [...rows].sort((a, b) => b.id - a.id);

function dbOf(request: DemoRequest): DemoDb {
  // The adapter already rejected requests without a session.
  return getDb(request.set as DemoDataSet);
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

/** Under-review logins answer "still pending" once, then approve the account. */
const reviewAttempts = new Map<string, number>();

/** Passwords changed through the forgot-password flow. */
const changedPasswords = new Map<string, string>();

/** The account a forgot-password flow is resetting. */
let resettingAccount: DemoAccount | null = null;

/** Accounts other than the food shop sign in to the empty shop. */
function sessionFor(account: DemoAccount): DemoDataSet {
  return account.kind === "food" ? "food" : "fresh";
}

/** Who owns the empty shop now (the last account that signed in to it). */
let freshOwner: DemoAccount | null = null;

function loginSuccess(account: DemoAccount): DemoResult {
  // A fresh login clears the "expire my session" demo tool.
  demoControl.sessionExpired = false;
  const set = sessionFor(account);
  if (set === "fresh") claimFreshShop(account);
  return {
    data: {
      result: true,
      message: "Successfully logged in",
      access_token: tokenFor(set),
      token_type: "Bearer",
      expires_at: null,
      user: {
        id: account.userId,
        type: "seller",
        name: account.name,
        email: account.email,
        avatar: null,
        phone: account.phone,
        email_verified: true,
      },
    },
  };
}

/** Puts the signed-in account's details on the empty demo shop. */
function claimFreshShop(account: DemoAccount) {
  freshOwner = account;
  const shop = getDb("fresh").shop;
  shop.email = account.email;
  shop.phone = account.phone;
  shop.user_id = account.userId;
  if (account.shop) {
    shop.name = account.shop.name;
    shop.address = account.shop.address;
  } else {
    const first = account.name.split(" ")[0];
    shop.name =
      account.kind === "stuqet" ? `${first}'s Kitchen` : `${first}'s Store`;
  }
}

// --- Registration email check (SellerEmailVerification) -------------------

/** Accounts whose registration emails are all confirmed in this session. */
const confirmedEmails = new Set<string>();
const VERIFICATION_TOKEN = "demo-verification-".padEnd(64, "0");
let verifying: {
  account: DemoAccount;
  verified: { account: boolean; school: boolean };
} | null = null;

/** Confirmed purposes survive a new challenge, like the users timestamps. */
const verifiedPurposes = new Map<
  string,
  { account: boolean; school: boolean }
>();

function startVerification(account: DemoAccount) {
  const verified = verifiedPurposes.get(account.email) ?? {
    account: false,
    school: false,
  };
  verifiedPurposes.set(account.email, verified);
  verifying = { account, verified };
  return challengeFor();
}

/** HTTP 201 / 202 / challenge of SellerEmailVerification. */
function challengeFor() {
  const state = verifying as NonNullable<typeof verifying>;
  const emails: {
    purpose: "account" | "school";
    email: string;
    verified: boolean;
  }[] = [
    {
      purpose: "account",
      email: state.account.email,
      verified: state.verified.account,
    },
  ];
  if (state.account.schoolEmail) {
    emails.push({
      purpose: "school",
      email: state.account.schoolEmail,
      verified: state.verified.school,
    });
  }
  return {
    result: true,
    code: "verification_required",
    verification_token: VERIFICATION_TOKEN,
    emails,
    delivery_failed: false,
  };
}

// --- Joining Stufood with a Stuqet account ---------------------------------
// The backend's "Existing seller platform join (v2)" contract
// (SellerPlatformVerification), including the shop setup route
// POST /seller/platform/onboarding-complete (see platform-join.ts).

/** Stuqet accounts whose email is verified for Stufood (shop setup pending). */
const stufoodVerified = new Set<string>();
/** Stuqet accounts that finished the Stufood shop setup. */
const stufoodOnboarded = new Set<string>();
const JOIN_TOKEN = "demo-platform-join-".padEnd(64, "0");
const ONBOARDING_TOKEN = "demo-onboarding:stufood";
let joining: { account: DemoAccount; sentAt: number; attempts: number } | null =
  null;
/** The account the onboarding token belongs to. */
let onboardingAccount: DemoAccount | null = null;

/** The challenge of the login 202 and of verification/status and resend. */
function joinChallenge(account: DemoAccount) {
  return {
    result: true,
    code: "platform_verification_required",
    message:
      "You already have an account. Verify your email to continue on stufood.",
    platform: "stufood",
    verification_token: JOIN_TOKEN,
    emails: [{ purpose: "account", email: account.email, verified: false }],
    delivery_failed: false,
  };
}

/** HTTP 202 of POST /auth/login: the code is emailed at the same time. */
function joinRequired(account: DemoAccount): DemoResult {
  joining = { account, sentAt: Date.now(), attempts: 0 };
  return { status: 202, data: joinChallenge(account) };
}

/** The seller login shape with the one-hour onboarding-only token. */
function onboardingLogin(account: DemoAccount): DemoResult {
  onboardingAccount = account;
  return {
    data: {
      result: true,
      message: "Successfully logged in",
      access_token: ONBOARDING_TOKEN,
      token_type: "Bearer",
      platform: "stufood",
      onboarding_required: true,
      code: "platform_onboarding_required",
      expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      user: {
        id: account.userId,
        type: "seller",
        name: account.name,
        email: account.email,
        avatar: null,
        phone: account.phone,
        email_verified: true,
      },
    },
  };
}

const isStuqetSeller = (account: DemoAccount) => account.kind === "stuqet";
const needsJoin = (account: DemoAccount) =>
  isStuqetSeller(account) && !stufoodVerified.has(account.email);
const needsShopSetup = (account: DemoAccount) =>
  isStuqetSeller(account) &&
  stufoodVerified.has(account.email) &&
  !stufoodOnboarded.has(account.email);

on(
  "POST",
  /^\/auth\/login$/,
  ({ body }) => {
    const account = findAccount(asString(body.email));
    if (!account) return fail(401, "User not found");

    const password = changedPasswords.get(account.email) ?? account.password;
    if (asString(body.password) !== password) return fail(401, "Unauthorized");
    if (account.kind === "suspended") {
      return fail(401, "User is banned", { code: "suspended", user: null });
    }

    // A Stuqet seller logging in with platform=stufood: verify the email
    // first, then the Stufood shop setup, then a normal login.
    if (needsJoin(account)) return joinRequired(account);
    if (needsShopSetup(account)) return onboardingLogin(account);

    if (
      (account.kind === "verify" || account.kind === "registered") &&
      !confirmedEmails.has(account.email)
    ) {
      return { status: 202, data: startVerification(account) };
    }

    if (account.kind === "review") {
      const attempts = (reviewAttempts.get(account.email) ?? 0) + 1;
      reviewAttempts.set(account.email, attempts);
      if (attempts < 2) {
        return fail(
          401,
          "Your seller account is under review. We will notify you once approved.",
          { code: "under_review", user: null },
        );
      }
    }

    return loginSuccess(account);
  },
  true,
);

on(
  "POST",
  /^\/seller\/registration\/verification\/(status|confirm|resend)$/,
  ({ body, path }) => {
    if (
      !verifying ||
      asString(body.verification_token) !== VERIFICATION_TOKEN
    ) {
      const text = "Verification expired. Log in to request new codes.";
      return fail(422, text, { errors: { verification_token: [text] } });
    }
    if (path.endsWith("/status")) return ok(challengeFor());
    const purpose = asString(body.purpose);
    if (purpose !== "account" && purpose !== "school") {
      const text = "The selected purpose is invalid.";
      return fail(422, text, { errors: { purpose: [text] } });
    }
    if (path.endsWith("/resend")) return ok(challengeFor());

    if (asString(body.code) !== DEMO_RESET_CODE) {
      const text = "The verification code is incorrect.";
      return fail(422, text, { errors: { code: [text] } });
    }
    verifying.verified[purpose] = true;
    const { account, verified } = verifying;
    if (!verified.account || (account.schoolEmail && !verified.school)) {
      return ok(challengeFor());
    }
    confirmedEmails.add(account.email);
    verifying = null;
    return loginSuccess(account);
  },
  true,
);

// GET /schools: active schools, Laravel pagination (per_page max 100).
on(
  "GET",
  /^\/schools$/,
  ({ query }) =>
    ok(
      paginate(
        DEMO_SCHOOLS,
        query,
        Math.min(100, Math.max(1, asNumber(query.per_page) || 20)),
      ),
    ),
  true,
);

// POST /seller/shops/create (ShopController::store + SellerRegistrationRequest).
on(
  "POST",
  /^\/seller\/shops\/create$/,
  ({ body }) => {
    const errors: Record<string, string[]> = {};
    const text = (key: string) => asString(body[key]).trim();
    const required: [string, string][] = [
      ["name", "Name is required"],
      ["email", "Email is required"],
      ["phone", "The phone field is required."],
      ["password", "Password is required"],
      ["shop_name", "Shop name is required"],
      ["address", "Address is required"],
      ["student_status", "Student status is required"],
    ];
    required.forEach(([key, error]) => {
      if (!text(key)) errors[key] = [error];
    });
    if (text("business_category") !== "food") {
      errors.business_category = ["Business category is invalid"];
    }
    const email = text("email").toLowerCase();
    const password = asString(body.password);
    if (password && password.length < 6) errors.password = ["Min 6 characters"];
    if (password !== asString(body.password_confirmation)) {
      errors.password = ["Confirm password do not matched"];
    }

    const existing = email ? findAccount(email) : undefined;
    // Like the backend (`unique:users`): any existing email, a Stuqet
    // seller's included, is a 422. A Stuqet seller joins through Log in.
    if (existing) errors.email = ["Email should be unique"];

    const student = text("student_status") === "student";
    let schoolEmail: string | undefined;
    if (student) {
      const school = DEMO_SCHOOLS.find(
        (s) => s.id === asNumber(body.school_id),
      );
      schoolEmail = text("school_email").toLowerCase();
      if (!school) {
        errors.school_id = ["School is required for student sellers"];
      } else if (!schoolEmail) {
        errors.school_email = ["School email is required for student sellers"];
      } else if (
        schoolEmail === TAKEN_SCHOOL_EMAIL ||
        REGISTERED_ACCOUNTS.some((a) => a.schoolEmail === schoolEmail)
      ) {
        errors.school_email = [
          "This school email is already linked to another account. Please log in to that account or contact support.",
        ];
      } else if (school.student_email_domains.length === 0) {
        errors.school_email = [
          "Student email verification is not available for this school yet. Please contact support.",
        ];
      } else if (
        !school.student_email_domains.includes(schoolEmail.split("@")[1] ?? "")
      ) {
        errors.school_email = [
          "Use a student email address from one of your selected school's approved domains.",
        ];
      }
    }

    if (Object.keys(errors).length > 0) {
      return fail(422, Object.values(errors).flat()[0], {
        message: Object.values(errors).flat(),
        errors,
      });
    }

    const account: DemoAccount = {
      kind: "registered",
      label: "Registered shop",
      hint: "Created in this session",
      email,
      phone: text("phone"),
      password,
      userId: 4030 + REGISTERED_ACCOUNTS.length,
      name: text("name"),
      shop: { name: text("shop_name"), address: text("address"), student },
      schoolEmail: student ? schoolEmail : undefined,
    };
    REGISTERED_ACCOUNTS.push(account);
    return { status: 201, data: startVerification(account) };
  },
  true,
);

// POST /seller/platform/verification/{status,resend,confirm}
// (PlatformVerificationController, public). Code: DEMO_RESET_CODE.
on(
  "POST",
  /^\/seller\/platform\/verification\/(status|resend|confirm)$/,
  ({ body, path }) => {
    const invalid = (text: string) =>
      fail(422, text, { errors: { code: [text] } });
    if (
      !joining ||
      asString(body.verification_token) !== JOIN_TOKEN ||
      asString(body.platform) !== "stufood"
    ) {
      return invalid(
        "The platform code is invalid, expired or has too many attempts. Request a new code.",
      );
    }
    if (path.endsWith("/status")) return ok(joinChallenge(joining.account));
    if (path.endsWith("/resend")) {
      const waited = Math.floor((Date.now() - joining.sentAt) / 1000);
      if (waited < 60) {
        return invalid("Wait 60 seconds before requesting another code.");
      }
      joining.sentAt = Date.now();
      joining.attempts = 0;
      return ok(joinChallenge(joining.account));
    }

    if (joining.attempts >= 5) {
      return invalid(
        "The platform code is invalid, expired or has too many attempts. Request a new code.",
      );
    }
    joining.attempts += 1;
    if (asString(body.code) !== DEMO_RESET_CODE) {
      return invalid(
        "The platform code is invalid, expired or has too many attempts. Request a new code.",
      );
    }
    const { account } = joining;
    stufoodVerified.add(account.email);
    joining = null;
    return onboardingLogin(account);
  },
  true,
);

/** The account behind a valid onboarding token, or null (403). */
const onboardingOwner = (token: string) =>
  token === ONBOARDING_TOKEN && onboardingAccount ? onboardingAccount : null;

// GET /seller/platform/onboarding-status: onboarding token only.
on(
  "GET",
  /^\/seller\/platform\/onboarding-status$/,
  ({ token }) => {
    const account = onboardingOwner(token);
    if (!account) return fail(403, "Use a platform onboarding session.");
    return ok({
      result: true,
      platform: "stufood",
      onboarding_required: true,
      business_category: "food",
      existing_shop_category: "product",
      account: {
        name: account.name,
        email: account.email,
        phone: account.phone,
      },
      destination_shop: null,
    });
  },
  true,
);

// POST /seller/platform/onboarding-complete creates the Stufood food shop for
// the same user and answers a full Stufood login.
on(
  "POST",
  /^\/seller\/platform\/onboarding-complete$/,
  ({ body, token }) => {
    const account = onboardingOwner(token);
    if (!account) return fail(403, "Use a platform onboarding session.");
    const text = (key: string) => asString(body[key]).trim();
    const errors: Record<string, string[]> = {};
    if (!text("shop_name")) errors.shop_name = ["The shop name is required."];
    if (!text("address")) errors.address = ["The address is required."];
    if (!/^\+?\d{10,15}$/.test(text("phone"))) {
      errors.phone = ["The phone number is not valid."];
    }
    if (Object.keys(errors).length > 0) {
      return fail(422, "The given data was invalid.", { errors });
    }
    account.shop = {
      name: text("shop_name"),
      address: text("address"),
      student: false,
    };
    stufoodOnboarded.add(account.email);
    onboardingAccount = null;
    return loginSuccess(account);
  },
  true,
);

on("GET", /^\/auth\/logout$/, () => message("Successfully logged out"));

on("GET", /^\/auth\/user$/, (request) => {
  const db = dbOf(request);
  const account =
    request.set === "fresh" && freshOwner
      ? freshOwner
      : DEMO_ACCOUNTS.find((a) => a.userId === db.shop.user_id);
  return ok({
    id: db.shop.user_id,
    name: account?.name ?? "Demo seller",
    email: db.shop.email,
    phone: db.shop.phone,
  });
});

on(
  "POST",
  /^\/auth\/password\/(forget_request|resend_code)$/,
  ({ body }) => {
    const account = findAccount(asString(body.email_or_phone));
    if (!account) return fail(404, "User is not found");
    resettingAccount = account;
    return message(
      `A verification code has been sent. Demo code: ${DEMO_RESET_CODE}`,
    );
  },
  true,
);

on(
  "POST",
  /^\/auth\/password\/confirm_reset$/,
  ({ body }) => {
    if (
      asString(body.verification_code) !== DEMO_RESET_CODE ||
      !resettingAccount
    ) {
      return refuse("No user is found");
    }
    changedPasswords.set(resettingAccount.email, asString(body.password));
    resettingAccount = null;
    return message("Your password has been reset");
  },
  true,
);

// Minimum required version: low enough that the demo never forces an update.
on("GET", /^\/get-app-version$/, () => ok({ version: "0.0.1" }), true);

// ---------------------------------------------------------------------------
// Shop, uploads, verification
// ---------------------------------------------------------------------------

on("GET", /^\/seller\/shop\/info$/, (request) =>
  ok({ data: refreshShop(dbOf(request)) }),
);

/** Resolves a comma-separated list of upload ids to image URIs. */
function urisFor(db: DemoDb, ids: unknown): string[] {
  return asString(ids)
    .split(",")
    .map((id) => db.uploads.get(Number(id.trim())))
    .filter((uri): uri is string => Boolean(uri));
}

on("POST", /^\/seller\/shop-update$/, (request) => {
  const db = dbOf(request);
  const { body } = request;
  const shop = db.shop;

  // Like SettingsController::updateShop, only the fields sent change.
  // Payout fields.
  if ("bank_acc_no" in body || "cash_on_delivery_status" in body) {
    const text = (key: string) => asString(body[key]) || null;
    if ("cash_on_delivery_status" in body) {
      shop.cash_on_delivery_status = asNumber(body.cash_on_delivery_status);
    }
    if ("bank_payment_status" in body) {
      shop.bank_payment_status = asNumber(body.bank_payment_status);
    }
    if ("bank_name" in body) shop.bank_name = text("bank_name");
    if ("bank_acc_name" in body) shop.bank_acc_name = text("bank_acc_name");
    if ("bank_acc_no" in body) shop.bank_acc_no = text("bank_acc_no");
    if ("bank_routing_no" in body) {
      shop.bank_routing_no = text("bank_routing_no");
    }
    return message("Shop settings saved");
  }

  // Shop profile group.
  if ("name" in body) {
    const name = asString(body.name).trim();
    if (!name) {
      return fail(422, "The name field is required.", {
        errors: { name: ["The name field is required."] },
      });
    }
    shop.name = name;
    if ("address" in body) shop.address = asString(body.address) || null;
    if ("phone" in body) shop.phone = asString(body.phone) || null;
    if ("logo" in body) {
      const logo = db.uploads.get(Number(body.logo));
      if (!logo) {
        const text = "Choose an image uploaded by your account.";
        return fail(422, text, { errors: { logo: [text] } });
      }
      shop.logo = logo;
      shop.upload_id = asString(body.logo);
    }
    return message("Shop settings saved");
  }

  // Banners group.
  const ids = asString(body.sliders);
  shop.sliders = urisFor(db, ids);
  shop.sliders_id = ids || null;
  return message("Shop settings saved");
});

on("POST", /^\/file\/image-upload$/, (request) => {
  const db = dbOf(request);
  const image = asString(request.body.image);
  if (!image) return refuse("Image is required");

  // The demo picker sends "demo:<image key>" instead of real image data.
  const uri = image.startsWith("demo:")
    ? demoImage(image.slice(5) as Parameters<typeof demoImage>[0])
    : `data:image/jpeg;base64,${image}`;
  const id = db.next.upload++;
  db.uploads.set(id, uri);
  return {
    data: {
      result: true,
      message: "Image has been uploaded successfully",
      path: uri,
      upload_id: id,
    },
  };
});

on("GET", /^\/seller\/shop-verify-form$/, () => ok(VERIFICATION_FORM));

on("POST", /^\/seller\/shop-verify-info-store$/, (request) => {
  const db = dbOf(request);
  db.verification.submitted = true;
  db.shop.is_submitted_form = true;
  db.shop.verify_text = "Pending review";
  pushNotification(db, {
    kind: "ShopVerification",
    data: { status: "pending" },
    text: "We received your documents and will review them within 48 hours",
  });
  return message("Your shop verification request has been submitted.");
});

const RESOLVED_NAMES = [
  "ADEBAYO OLUWASEUN T",
  "CHIOMA NNAMDI OKAFOR",
  "IBRAHIM MUSA YAKUBU",
  "FUNMILAYO ADE BELLO",
  "EMEKA PAUL IGWE",
];

on("POST", /^\/seller\/bank\/resolve$/, (request) => {
  const number = asString(request.body.account_number);
  if (!/^\d{10}$/.test(number) || /^0+$/.test(number)) {
    return refuse("Could not resolve account name. Check the account number.");
  }
  const db = dbOf(request);
  const name =
    number === db.shop.bank_acc_no && db.shop.bank_acc_name
      ? db.shop.bank_acc_name
      : RESOLVED_NAMES[
          number.split("").reduce((sum, digit) => sum + Number(digit), 0) %
            RESOLVED_NAMES.length
        ];
  return ok({ result: true, data: { account_name: name } });
});

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

on("GET", /^\/seller\/dashboard\/sales-stat$/, (request) => {
  const db = dbOf(request);
  const out: Record<string, { date: string; total: number }> = {};
  for (let offset = 0; offset < 7; offset += 1) {
    const day = new Date(db.now);
    day.setDate(day.getDate() - offset);
    const total = db.orders
      .filter(
        (o) =>
          o.deliveryStatus === "delivered" &&
          o.createdAt.toDateString() === day.toDateString(),
      )
      .reduce((sum, o) => sum + orderTotal(o), 0);
    out[String(offset + 1)] = { date: monthDay(day), total };
  }
  return ok(out);
});

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

function summary(order: DemoOrder): RawOrderSummary {
  return {
    customer: customerById(order.customerId).name,
    items: order.items.map((item) => item.name).join(", "),
    payment_type: order.paymentType,
    id: order.id,
    order_code: order.code,
    total: naira(orderTotal(order)),
    order_date: dmy(order.createdAt),
    payment_status: order.paymentStatus,
    delivery_status: order.deliveryStatus.replace(/_/g, " "),
  };
}

function detail(order: DemoOrder): RawOrderDetail {
  const customer = customerById(order.customerId);
  const street = customer.address.replace(/, Lagos, Nigeria$/, "");
  return {
    id: order.id,
    note: "",
    tracking_code: "",
    order_code: order.code,
    total: naira(orderTotal(order)),
    order_date: dmy(order.createdAt),
    payment_status: order.paymentStatus,
    // The mapper reads the raw type from payment_method and the label from
    // payment_type, so the demo does the same.
    payment_type: PAYMENT_LABELS[order.paymentType] ?? order.paymentType,
    payment_method: order.paymentType,
    delivery_status: order.deliveryStatus,
    shipping_type: "home_delivery",
    shipping_address: {
      name: customer.name,
      email: `${customer.name.split(" ")[0].toLowerCase()}@mail.com`,
      address: street,
      city: "Lagos",
      state: null,
      country: "Nigeria",
      postal_code: "101245",
      phone: customer.phone,
    },
    shipping_cost: naira(order.shipping),
    subtotal: naira(orderSubtotal(order)),
    coupon_discount: naira(order.coupon),
    tax: naira(order.tax),
    order_items: order.items.map((item) => ({
      name: item.name,
      description: item.variation
        ? `${item.quantity} x ${item.variation}`
        : String(item.quantity),
      delivery_status: order.deliveryStatus,
      price: naira(item.unitPrice * item.quantity),
    })),
  };
}

on("GET", /^\/seller\/orders$/, (request) => {
  const { query } = request;
  const delivery = asString(query.delivery_status);
  const payment = asString(query.payment_status);
  const rows = newestFirst(dbOf(request).orders).filter(
    (o) =>
      (!delivery || o.deliveryStatus === delivery) &&
      (!payment || o.paymentStatus === payment),
  );
  const page = paginate(rows, query);
  return ok({ data: page.data.map(summary), meta: page.meta });
});

on("GET", /^\/seller\/orders\/details\/(\d+)$/, (request, [id]) => {
  const order = dbOf(request).orders.find((o) => o.id === Number(id));
  return order ? ok({ data: [detail(order)] }) : ok({ data: [] });
});

function pushNotification(
  db: DemoDb,
  entry: Omit<DemoDb["notifications"][number], "id" | "at" | "unread">,
) {
  db.notifications.unshift({
    ...entry,
    id: `demo-notification-${Date.now()}-${db.notifications.length}`,
    at: new Date(),
    unread: true,
  });
}

on("POST", /^\/seller\/orders\/update-delivery-status$/, (request) => {
  const db = dbOf(request);
  const order = db.orders.find((o) => o.id === asNumber(request.body.order_id));
  const status = asString(request.body.status) as DemoOrder["deliveryStatus"];
  if (!order) return refuse("Order not found");
  if (
    order.deliveryStatus === "delivered" ||
    order.deliveryStatus === "cancelled"
  ) {
    // Same answer as Seller\OrderController::updateStatus for closed orders.
    return fail(422, "This order is closed and cannot be changed.", {
      errors: { status: ["This order is closed and cannot be changed."] },
    });
  }
  if (order.deliveryStatus === status) {
    return message("Status is already up to date");
  }

  order.deliveryStatus = status;
  if (status === "delivered") {
    const total = orderTotal(order);
    const commission = Math.round((total * COMMISSION_RATE) / 100);
    db.commissions.unshift({
      id: 4000 + db.commissions.length + 100,
      orderCode: order.code,
      commission,
      earning: total - commission,
      at: new Date(),
    });
    if (order.paymentStatus === "paid") db.balance += total - commission;
  }
  pushNotification(db, {
    kind: "Order",
    data: { order_id: order.id, order_code: order.code, status },
    text: `${order.code} is now ${status.replace(/_/g, " ")}`,
  });
  return message("Order status updated");
});

on("POST", /^\/seller\/orders\/update-payment-status$/, (request) => {
  const order = dbOf(request).orders.find(
    (o) => o.id === asNumber(request.body.order_id),
  );
  if (!order)
    return fail(404, "No query results for model [App\\Models\\Order]");
  order.paymentStatus = "paid";
  return message("Order status updated");
});

// ---------------------------------------------------------------------------
// Menu
// ---------------------------------------------------------------------------

const DAY_NAMES = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
] as const;

function availabilityOf(
  listing: DemoListing,
  now: Date,
): FoodAvailabilityInfo | null {
  if (listing.listingType !== "food") return null;
  const meta = listing.foodMeta ?? {};
  const info = (
    status: FoodAvailabilityInfo["status"],
  ): FoodAvailabilityInfo => ({
    is_available: status === "available",
    status,
    timezone: "Africa/Lagos",
  });

  if (!listing.published) return info("unpublished");
  if (
    meta.manual_override === "sold_out" ||
    (meta.stock_mode === "limited" && listing.stock <= 0)
  ) {
    return info("sold_out");
  }
  if (meta.availability_mode === "scheduled") {
    const today = DAY_NAMES[now.getDay()];
    const minutes = now.getHours() * 60 + now.getMinutes();
    const inSlot = (meta.time_slots ?? []).some((slot) => {
      const [sh, sm] = slot.start.split(":").map(Number);
      const [eh, em] = slot.end.split(":").map(Number);
      return minutes >= sh * 60 + sm && minutes <= eh * 60 + em;
    });
    if (!(meta.available_days ?? []).includes(today) || !inSlot) {
      return info("outside_schedule");
    }
  }
  return info("available");
}

function listingRow(listing: DemoListing, now: Date) {
  return {
    id: listing.id,
    name: listing.name,
    listing_type: listing.listingType,
    food_meta: listing.foodMeta ?? [],
    food_availability: availabilityOf(listing, now),
    thumbnail_img: listing.thumbnail,
    price: naira(listing.unitPrice),
    current_stock: listing.stock,
    status: listing.published,
    category: categoryName(listing.categoryIds[0]),
    featured: listing.featured,
    approved: listing.approved,
  };
}

on("GET", /^\/seller\/products\/all$/, (request) => {
  const db = dbOf(request);
  const type = asString(request.query.listing_type);
  const search = asString(request.query.search).trim().toLowerCase();
  const rows = newestFirst(db.listings).filter(
    (l) =>
      (!type || l.listingType === type) &&
      (!search || l.name.toLowerCase().includes(search)),
  );
  const page = paginate(rows, request.query);
  return ok({
    data: page.data.map((l) => listingRow(l, new Date())),
    meta: page.meta,
  });
});

on("GET", /^\/seller\/products\/categories$/, () =>
  ok({ data: CATEGORY_TREE }),
);

on("POST", /^\/seller\/products\/add$/, (request) => {
  const db = dbOf(request);
  const { body } = request;
  const name = asString(body.name).trim();

  const errors: Record<string, string[]> = {};
  if (!name) errors.name = ["The name field is required."];
  if (body.unit_price === "" || body.unit_price == null) {
    errors.unit_price = ["The unit price field is required."];
  }
  if (Object.keys(errors).length > 0) {
    return fail(422, "The given data was invalid.", { errors });
  }

  const limit = db.shop.product_upload_limit;
  if (limit !== null && db.listings.length >= limit) {
    return refuse(
      "Upload limit has been reached. Please upgrade your package.",
    );
  }

  const firstPhoto = urisFor(db, body.thumbnail_img || body.photos)[0];
  const categoryIds = Array.isArray(body.category_ids)
    ? (body.category_ids as unknown[]).map(Number)
    : [asNumber(body.category_id)];

  db.listings.push({
    id: db.next.listing++,
    listingType: "food",
    name,
    categoryIds,
    unitPrice: asNumber(body.unit_price),
    unit: asString(body.unit) || null,
    stock: asNumber(body.current_stock),
    thumbnail: firstPhoto ?? demoImage("shop/placeholder"),
    published: asString(body.button) === "publish",
    featured: false,
    approved: true,
    description: asString(body.description),
    foodMeta: (body.food_meta as FoodMeta | undefined) ?? null,
  });

  return message("Food has been inserted successfully");
});

/** The upload id of an image URI, registering bundled images on first use. */
function uploadIdFor(db: DemoDb, uri: string): number {
  for (const [id, stored] of db.uploads) if (stored === uri) return id;
  const id = db.next.upload++;
  db.uploads.set(id, uri);
  return id;
}

// Seller\ProductDetailsCollection, the fields the edit form reads.
on("GET", /^\/seller\/products\/edit\/(\d+)$/, (request, [id]) => {
  const db = dbOf(request);
  const listing = db.listings.find((l) => l.id === Number(id));
  if (!listing)
    return fail(404, "No query results for model [App\\Models\\Product]");
  const photo = {
    id: uploadIdFor(db, listing.thumbnail),
    url: listing.thumbnail,
  };
  return ok({
    data: {
      id: listing.id,
      lang: "en",
      product_name: listing.name,
      product_unit: listing.unit,
      description: listing.description,
      category_id: listing.categoryIds[0],
      category_ids: listing.categoryIds,
      listing_type: listing.listingType,
      food_meta: listing.foodMeta ?? [],
      food_availability: availabilityOf(listing, new Date()),
      photos: { data: [photo] },
      thumbnail_img: { data: [photo] },
      tags: "",
      unit_price: listing.unitPrice,
      current_stock: listing.stock,
      stocks: { data: [{ variant: "", qty: listing.stock }] },
      variant_product: 0,
      published: listing.published ? 1 : 0,
      approved: listing.approved ? 1 : 0,
    },
    result: true,
    status: 200,
  });
});

on("POST", /^\/seller\/products\/update\/(\d+)$/, (request, [id]) => {
  const db = dbOf(request);
  const { body } = request;
  const listing = db.listings.find((l) => l.id === Number(id));
  if (!listing)
    return fail(404, "No query results for model [App\\Models\\Product]");
  const name = asString(body.name).trim();
  if (!name) {
    return fail(422, "The name field is required.", {
      errors: { name: ["The name field is required."] },
    });
  }
  const firstPhoto = urisFor(db, body.thumbnail_img || body.photos)[0];
  listing.name = name;
  listing.categoryIds = Array.isArray(body.category_ids)
    ? (body.category_ids as unknown[]).map(Number)
    : [asNumber(body.category_id)];
  listing.unitPrice = asNumber(body.unit_price);
  listing.unit = asString(body.unit) || null;
  listing.stock = asNumber(body.current_stock);
  if (firstPhoto) listing.thumbnail = firstPhoto;
  listing.published = asString(body.button) !== "unpublish";
  listing.foodMeta = (body.food_meta as FoodMeta | undefined) ?? null;
  return message("Product has been updated successfully");
});

on("POST", /^\/seller\/product\/change-status$/, (request) => {
  const db = dbOf(request);
  const listing = db.listings.find((l) => l.id === asNumber(request.body.id));
  if (!listing) return refuse("Food item not found");
  listing.published = asNumber(request.body.status) === 1;
  return message("Food item status has been updated");
});

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

on("GET", /^\/seller\/conversations$/, (request) => {
  const db = dbOf(request);
  const latest = (c: DemoDb["conversations"][number]) =>
    Math.max(...c.messages.map((m) => m.at.getTime()), 0);
  const rows = [...db.conversations].sort((a, b) => latest(b) - latest(a));
  return ok({
    data: rows.map((c) => {
      const customer = customerById(c.customerId);
      return {
        id: c.id,
        image: demoImage(customer.avatar),
        name: customer.name,
        title: c.title,
      };
    }),
  });
});

on("GET", /^\/seller\/conversations\/show\/(\d+)$/, (request, [id]) => {
  const db = dbOf(request);
  const conversation = db.conversations.find((c) => c.id === Number(id));
  if (!conversation) return ok({ data: [] });
  const now = Date.now();
  const rows = conversation.messages
    .filter((m) => m.visibleAt <= now)
    .sort((a, b) => b.id - a.id)
    .map((m): RawMessage => ({
      id: m.id,
      user_id: m.fromSeller ? db.shop.user_id : conversation.customerId,
      send_type: m.fromSeller ? "seller" : "customer",
      message: m.text,
      ...messageStamp(m.at),
    }));
  return ok({ data: rows });
});

on("POST", /^\/seller\/conversations\/message\/store$/, (request) => {
  const db = dbOf(request);
  const conversation = db.conversations.find(
    (c) => c.id === asNumber(request.body.conversation_id),
  );
  const text = asString(request.body.message).trim();
  if (!conversation || !text) return refuse("Message could not be sent");

  const now = new Date();
  conversation.messages.push({
    id: db.next.message++,
    fromSeller: true,
    text,
    at: now,
    visibleAt: 0,
  });

  // The customer answers a few seconds later, so polling shows a reply.
  const delay = 4000;
  conversation.messages.push({
    id: db.next.message++,
    fromSeller: false,
    text: AUTO_REPLIES[conversation.messages.length % AUTO_REPLIES.length],
    at: new Date(now.getTime() + delay),
    visibleAt: now.getTime() + delay,
  });
  return message("Message sent");
});

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

function rawNotification(
  entry: DemoDb["notifications"][number],
  unread: boolean,
): RawNotification {
  return {
    id: entry.id,
    isChecked: false,
    read_at: unread ? null : entry.at.toISOString(),
    type: `App\\Notifications\\${entry.kind}Notification`,
    data: entry.data,
    notification_text: entry.text,
    image: null,
    date: notificationDate(entry.at),
  };
}

on("GET", /^\/unread-notifications$/, (request) => {
  const unread = dbOf(request).notifications.filter((n) => n.unread);
  return ok({
    count: unread.length,
    data: { data: unread.map((n) => rawNotification(n, true)) },
  });
});

on("GET", /^\/all-notification$/, (request) => {
  const db = dbOf(request);
  const rows = [...db.notifications]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map((n) => rawNotification(n, n.unread));
  return ok({ data: rows, success: true, status: 200 });
});

on("GET", /^\/notifications\/mark-as-read$/, (request) => {
  dbOf(request).notifications.forEach((n) => {
    n.unread = false;
  });
  return message("Notifications marked as read");
});

// ---------------------------------------------------------------------------
// Money
// ---------------------------------------------------------------------------

on("GET", /^\/seller\/payment-history$/, (request) => {
  const rows = [...dbOf(request).payments].sort(
    (a, b) => b.at.getTime() - a.at.getTime(),
  );
  const page = paginate(rows, request.query);
  return ok({
    ...page,
    data: page.data.map((p) => ({
      id: p.id,
      amount: naira(p.amount),
      payment_method: p.method,
      payment_date: dmy(p.at),
    })),
  });
});

on("GET", /^\/seller\/withdraw-request$/, (request) => {
  const rows = [...dbOf(request).withdrawals].sort(
    (a, b) => b.at.getTime() - a.at.getTime(),
  );
  const page = paginate(rows, request.query);
  return ok({
    ...page,
    data: page.data.map((w) => ({
      id: w.id,
      amount: naira(w.amount),
      status: w.status,
      status_code: w.status === "Pending" ? 0 : 1,
      message: "",
      created_at: dmy(w.at),
    })),
  });
});

on("GET", /^\/seller\/commission-list$/, (request) => {
  const rows = [...dbOf(request).commissions].sort(
    (a, b) => b.at.getTime() - a.at.getTime(),
  );
  const page = paginate(rows, request.query);
  return ok({
    ...page,
    data: page.data.map((c) => ({
      id: c.id,
      order_code: c.orderCode,
      admin_commission: c.commission.toFixed(2),
      admin_commission_formatted: naira(c.commission),
      seller_earning: naira(c.earning),
      created_at: dmy(c.at),
    })),
  });
});

on("POST", /^\/seller\/withdraw-request\/store$/, (request) => {
  const db = dbOf(request);
  const amount = asNumber(request.body.amount);
  // Same 422 answers as Seller\WithdrawRequestController::store.
  if (amount < MINIMUM_WITHDRAWAL) {
    const text = `The amount field must be at least ${MINIMUM_WITHDRAWAL}.`;
    return fail(422, text, { errors: { amount: [text] } });
  }
  if (amount > db.balance) {
    const text =
      "That amount exceeds your available balance after pending withdrawals.";
    return fail(422, text, { errors: { amount: [text] } });
  }
  db.balance -= amount;
  db.withdrawals.push({
    id: db.next.withdrawal++,
    amount,
    status: "Pending",
    at: new Date(),
  });
  pushNotification(db, {
    kind: "Payout",
    data: { status: "pending" },
    text: `Your withdrawal of ${naira(amount).replace(".00", "")} is being processed`,
  });
  return {
    status: 201,
    data: { result: true, message: "Withdrawal request submitted" },
  };
});

on("POST", /^\/business-settings$/, () =>
  ok([
    {
      type: "minimum_seller_amount_withdraw",
      value: String(MINIMUM_WITHDRAWAL),
    },
    { type: "vendor_commission_activation", value: "1" },
    { type: "seller_commission_type", value: "fixed_rate" },
    { type: "vendor_commission", value: String(COMMISSION_RATE) },
  ]),
);

// ---------------------------------------------------------------------------
// Support tickets
// ---------------------------------------------------------------------------

// Same shapes as Seller\SupportTicketController (ids as strings, `d-m-Y`
// dates, the thread under `replies` with `mine`). `attachments` is the
// proposed TODO(backend) extra the real API does not send yet.

const TICKET_STATUS = {
  pending: "Pending",
  open: "Open",
  solved: "Solved",
} as const;

function ticketRow(ticket: DemoDb["tickets"][number]) {
  return {
    id: String(ticket.id),
    subject: ticket.subject,
    date: dmy(ticket.at),
    status: TICKET_STATUS[ticket.status],
  };
}

const ticketStamp = (at: Date) =>
  `${dmy(at)} ${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`;

on("GET", /^\/seller\/support\/tickets$/, (request) => {
  const rows = [...dbOf(request).tickets].sort((a, b) => b.id - a.id);
  return ok({ data: rows.map(ticketRow) });
});

on("GET", /^\/seller\/support\/tickets\/(\d+)$/, (request, [id]) => {
  const db = dbOf(request);
  const ticket = db.tickets.find((t) => t.id === Number(id));
  if (!ticket)
    return fail(404, "No query results for model [App\\Models\\Ticket]");
  const now = Date.now();
  const account = DEMO_ACCOUNTS.find((a) => a.userId === db.shop.user_id);
  return ok({
    ...ticketRow(ticket),
    replies: ticket.messages
      .filter((m) => m.visibleAt <= now)
      .sort((a, b) => a.at.getTime() - b.at.getTime())
      .map((m, index) => ({
        id: index === 0 ? 0 : m.id,
        author: m.fromSupport
          ? (m.senderName ?? "Support")
          : (account?.name ?? "Demo seller"),
        mine: !m.fromSupport,
        when: ticketStamp(m.at),
        text: m.body,
        attachments: m.attachments,
      })),
  });
});

on("POST", /^\/seller\/support\/tickets$/, (request) => {
  const db = dbOf(request);
  const subject = asString(request.body.subject).trim();
  const details = asString(request.body.details).trim();
  const errors: Record<string, string[]> = {};
  if (subject.length < 3) {
    errors.subject = ["The subject field must be at least 3 characters."];
  }
  if (details.length < 10) {
    errors.details = ["The details field must be at least 10 characters."];
  }
  if (Object.keys(errors).length > 0) {
    return fail(422, Object.values(errors)[0][0], { errors });
  }
  const id = db.next.ticket++;
  const now = new Date();
  const code = String(id);
  const ticket: DemoDb["tickets"][number] = {
    id,
    code,
    subject,
    status: "pending",
    at: now,
    messages: [
      {
        id: db.next.ticketMessage++,
        body: details,
        fromSupport: false,
        senderName: null,
        attachments: urisFor(db, request.body.attachments),
        at: now,
        visibleAt: 0,
      },
    ],
  };
  db.tickets.push(ticket);
  return { status: 201, data: { result: true, data: ticketRow(ticket) } };
});

on("POST", /^\/seller\/support\/tickets\/(\d+)\/reply$/, (request, [id]) => {
  const db = dbOf(request);
  const ticket = db.tickets.find((t) => t.id === Number(id));
  if (!ticket)
    return fail(404, "No query results for model [App\\Models\\Ticket]");
  const reply = asString(request.body.reply).trim();
  const attachments = urisFor(db, request.body.attachments);
  // The real API requires `reply` (min 2); demo photos may go alone.
  if (reply.length < 2 && attachments.length === 0) {
    const text = "The reply field must be at least 2 characters.";
    return fail(422, text, { errors: { reply: [text] } });
  }

  const now = new Date();
  ticket.messages.push({
    id: db.next.ticketMessage++,
    body: reply,
    fromSupport: false,
    senderName: null,
    attachments,
    at: now,
    visibleAt: 0,
  });
  // Like the backend, a seller reply puts the ticket back to pending.
  ticket.status = "pending";
  // Support answers a few seconds later.
  ticket.messages.push({
    id: db.next.ticketMessage++,
    body: SUPPORT_REPLIES[ticket.messages.length % SUPPORT_REPLIES.length],
    fromSupport: true,
    senderName: "Stuqet Support",
    attachments: [],
    at: new Date(now.getTime() + 6000),
    visibleAt: now.getTime() + 6000,
  });
  return message("Reply saved");
});

// ---------------------------------------------------------------------------

/** Finds the handler for a request, or null for an unknown endpoint. */
export function resolveRoute(
  method: string,
  path: string,
): { route: Route; params: string[] } | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    const match = route.pattern.exec(path);
    if (match) return { route, params: match.slice(1) };
  }
  return null;
}
