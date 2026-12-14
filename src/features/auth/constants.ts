/** Length of the emailed / texted password reset code (backend: 6 digits). */
export const RESET_CODE_LENGTH = 6;

/** Minimum seller password length (backend signup rule: `min:6`). */
export const VENDOR_PASSWORD_MIN_LENGTH = 6;

/** Support address for the "Contact support" action (optional). */
export const SUPPORT_EMAIL = process.env.EXPO_PUBLIC_SUPPORT_EMAIL ?? "";

/** Seconds between two emailed codes (backend: 60 s, else 422 on `code`). */
export const CODE_RESEND_SECONDS = 60;

/**
 * `business_category` sent by the vendor app's shop registration. Stufood is
 * food only (Stuqet, the website, sends "product"). Never a user choice.
 */
export const SHOP_BUSINESS_CATEGORY = "food" as const;

/** Length limits of POST /seller/shops/create (SellerRegistrationRequest). */
export const REGISTER_LIMITS = {
  name: 255,
  email: 255,
  phone: 20,
  shopName: 255,
} as const;
