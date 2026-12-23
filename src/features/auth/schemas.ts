import { z } from "zod";
import { passwordRegex } from "~/lib/utils/constants";
import {
  REGISTER_LIMITS,
  RESET_CODE_LENGTH,
  VENDOR_PASSWORD_MIN_LENGTH,
} from "./constants";

// Length of the emailed reset code (kept as an alias for the customer screens).
export const OTP_LENGTH = RESET_CODE_LENGTH;

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    otp: z
      .string()
      .length(OTP_LENGTH, `Enter the ${OTP_LENGTH}-digit code from your email`),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(
        passwordRegex,
        "Must contain uppercase, lowercase, number, and special character",
      ),
    rePassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.rePassword, {
    message: "Passwords do not match",
    path: ["rePassword"],
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

// --- Vendor app: email OR phone, backend rules (min 6 password) ------------

const emailSchema = z.string().trim().email("Enter a valid email address");
// The API only checks `numeric`; accept an optional + and spaces/dashes.
const phoneSchema = z
  .string()
  .trim()
  .regex(/^\+?[\d\s-]{7,16}$/, "Enter a valid phone number");

/** Strips formatting so the backend's `numeric` rule passes. */
export function normalizePhone(value: string): string {
  return value.replace(/[\s-]/g, "");
}

const identifierSchema = z
  .object({
    method: z.enum(["email", "phone"]),
    identifier: z.string().trim(),
  })
  .superRefine((data, ctx) => {
    if (!data.identifier) {
      ctx.addIssue({
        code: "custom",
        path: ["identifier"],
        message:
          data.method === "email"
            ? "Email is required"
            : "Phone number is required",
      });
      return;
    }
    const result = (
      data.method === "email" ? emailSchema : phoneSchema
    ).safeParse(data.identifier);
    if (!result.success) {
      ctx.addIssue({
        code: "custom",
        path: ["identifier"],
        message: result.error.issues[0]?.message ?? "Invalid value",
      });
    }
  });

export const vendorLoginSchema = identifierSchema.and(
  z.object({ password: z.string().min(1, "Password is required") }),
);

export const vendorForgotPasswordSchema = identifierSchema;

export const vendorResetPasswordSchema = z.object({
  code: z
    .string()
    .length(RESET_CODE_LENGTH, `Enter the ${RESET_CODE_LENGTH}-digit code`),
  password: z
    .string()
    .min(
      VENDOR_PASSWORD_MIN_LENGTH,
      `At least ${VENDOR_PASSWORD_MIN_LENGTH} characters`,
    ),
});

export type VendorLoginFormValues = z.infer<typeof vendorLoginSchema>;
export type VendorForgotPasswordFormValues = z.infer<
  typeof vendorForgotPasswordSchema
>;
export type VendorResetPasswordFormValues = z.infer<
  typeof vendorResetPasswordSchema
>;

// --- Vendor app: native shop registration (POST /seller/shops/create) ------

/**
 * True when `email`'s whole domain is one of the school's approved domains
 * (case-insensitive), like the backend's SchoolEmail rule. UX only: the
 * server decides.
 */
export function matchesSchoolDomain(email: string, domains: string[]): boolean {
  const at = email.trim().lastIndexOf("@");
  if (at < 1) return false;
  const domain = email
    .trim()
    .slice(at + 1)
    .toLowerCase();
  return domains.includes(domain);
}

/**
 * Registration form. `schoolDomains(id)` returns the selected school's
 * approved domains (null while unknown), so the school email can be checked
 * before submitting; an empty list means students cannot register there.
 */
export function createVendorRegisterSchema(
  schoolDomains: (schoolId: string) => string[] | null,
) {
  return z
    .object({
      name: z
        .string()
        .trim()
        .min(1, "Enter your full name")
        .max(
          REGISTER_LIMITS.name,
          `At most ${REGISTER_LIMITS.name} characters`,
        ),
      email: emailSchema.max(
        REGISTER_LIMITS.email,
        `At most ${REGISTER_LIMITS.email} characters`,
      ),
      phone: phoneSchema.max(
        REGISTER_LIMITS.phone,
        `At most ${REGISTER_LIMITS.phone} characters`,
      ),
      password: z
        .string()
        .min(
          VENDOR_PASSWORD_MIN_LENGTH,
          `At least ${VENDOR_PASSWORD_MIN_LENGTH} characters`,
        ),
      password_confirmation: z.string().min(1, "Confirm your password"),
      shop_name: z
        .string()
        .trim()
        .min(1, "Enter your shop name")
        .max(
          REGISTER_LIMITS.shopName,
          `At most ${REGISTER_LIMITS.shopName} characters`,
        ),
      address: z.string().trim().min(1, "Enter your shop address"),
      student_status: z.enum(["student", "non_student"]),
      school_id: z.string(),
      school_email: z.string().trim(),
    })
    .superRefine((data, ctx) => {
      if (data.password !== data.password_confirmation) {
        ctx.addIssue({
          code: "custom",
          path: ["password_confirmation"],
          message: "Passwords do not match",
        });
      }
      if (data.student_status !== "student") return;
      if (!data.school_id) {
        ctx.addIssue({
          code: "custom",
          path: ["school_id"],
          message: "Choose your school",
        });
        return;
      }
      const domains = schoolDomains(data.school_id);
      // No domains: the screen explains that student registration is
      // unavailable; the submit button stays off.
      if (!domains || domains.length === 0) return;
      if (!emailSchema.safeParse(data.school_email).success) {
        ctx.addIssue({
          code: "custom",
          path: ["school_email"],
          message: "Enter your school email address",
        });
      } else if (!matchesSchoolDomain(data.school_email, domains)) {
        ctx.addIssue({
          code: "custom",
          path: ["school_email"],
          message: `Use your student email (${domains
            .map((domain) => `@${domain}`)
            .join(" or ")})`,
        });
      }
    });
}

export type VendorRegisterFormValues = z.infer<
  ReturnType<typeof createVendorRegisterSchema>
>;

// Vendor app: "Set up your Stufood shop" for an existing Stuqet seller (same
// shop rules as registration; the account itself already exists).
export const vendorJoinShopSchema = z.object({
  shop_name: z
    .string()
    .trim()
    .min(1, "Enter your shop name")
    .max(
      REGISTER_LIMITS.shopName,
      `At most ${REGISTER_LIMITS.shopName} characters`,
    ),
  address: z.string().trim().min(1, "Enter your shop address"),
  phone: phoneSchema.max(
    REGISTER_LIMITS.phone,
    `At most ${REGISTER_LIMITS.phone} characters`,
  ),
});

export type VendorJoinShopFormValues = z.infer<typeof vendorJoinShopSchema>;
