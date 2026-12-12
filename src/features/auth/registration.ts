import * as Linking from "expo-linking";
import type { UseFormSetError } from "react-hook-form";
import {
  applyServerErrors,
  getValidationErrors,
} from "~/features/seller-products/errors";
import { notifyInfo } from "~/lib/utils/toast";
import { resolveWebRegistrationUrl, SHOP_BUSINESS_CATEGORY } from "./constants";
import type { VendorRegisterFormValues } from "./schemas";
import type { RegisterShopDTO } from "./types";

/**
 * Native shop registration (POST /seller/shops/create, `business_category=food`)
 * replaced the old "open the website" link in this build. This file maps the
 * backend's answers onto the form.
 */

/**
 * Form values -> POST /seller/shops/create body. `business_category` is fixed
 * to food; non-students send no school fields. No `country_code`: the backend
 * would store it as `" <code><digits>"`, which seller phone login can never
 * match (backend gap V-11), so the number is sent as typed (digits only).
 */
export function toRegisterPayload(
  values: VendorRegisterFormValues,
): RegisterShopDTO {
  const student = values.student_status === "student";
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    password: values.password,
    password_confirmation: values.password_confirmation,
    shop_name: values.shop_name.trim(),
    address: values.address.trim(),
    business_category: SHOP_BUSINESS_CATEGORY,
    student_status: values.student_status,
    ...(student
      ? {
          school_id: Number(values.school_id),
          school_email: values.school_email.trim().toLowerCase(),
        }
      : {}),
  };
}

/** Server field (SellerRegistrationRequest) -> form field. */
const FIELD_MAP: Record<string, keyof VendorRegisterFormValues> = {
  name: "name",
  email: "email",
  phone: "phone",
  password: "password",
  password_confirmation: "password_confirmation",
  shop_name: "shop_name",
  address: "address",
  student_status: "student_status",
  school_id: "school_id",
  school_email: "school_email",
};

export interface RegisterErrorResult {
  /** Messages with no field to land on (reCAPTCHA, business_category...). */
  unmapped: string[];
  /** 422 on `email` that is not a format problem: the email is in use. */
  emailTaken: boolean;
}

/**
 * Pushes a Laravel 422 `errors` object onto the form fields. Returns null for
 * any other failure (network, 5xx, legacy HTTP 200 `result:false`), which the
 * screen shows as a general error.
 *
 * Today the backend answers an already registered email with 422 on `email`
 * ("Email should be unique"; `unique:users` across every account type). The
 * form already checked the format, so any `email` error that is not about the
 * format is treated as "taken". TODO(backend V-24): an email + password of an
 * existing Stuqet account should answer 202 `platform_join_required` instead
 * (see platform-join.ts); that case never reaches this function.
 */
export function applyRegisterErrors(
  error: unknown,
  setError: UseFormSetError<VendorRegisterFormValues>,
): RegisterErrorResult | null {
  const errors = getValidationErrors(error);
  if (!errors) return null;
  const emailMessages = errors.email ?? [];
  const emailTaken = emailMessages.some(
    (message) => !/valid|required|max|characters/i.test(message),
  );
  const { unmapped } = applyServerErrors(errors, FIELD_MAP, setError);
  return { unmapped, emailTaken };
}

/**
 * "Create a shop": the backend has no seller registration API (web only), so
 * open the website's registration flow in the browser. Fails gracefully when
 * no URL is configured or the device cannot open it.
 */
export async function openWebRegistration(): Promise<void> {
  const url = resolveWebRegistrationUrl();
  if (!url) {
    notifyInfo({
      message: "Shop registration is on our website",
      description:
        "Visit the Stufood website on your browser to create a shop.",
    });
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    notifyInfo({
      message: "Couldn't open the browser",
      description: "Open the Stufood website to create your shop.",
    });
  }
}
