import type { DemoAccount } from "../types";

/** Password of every demo account. */
export const DEMO_PASSWORD = "Demo@1234";

/** Reset-code accepted by the demo "forgot password" flow. */
export const DEMO_RESET_CODE = "123456";

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    kind: "food",
    label: "Food shop",
    hint: "Mama Ngozi's Kitchen: a food shop, five tabs",
    email: "kitchen@mamangozi.com",
    phone: "08052345678",
    password: DEMO_PASSWORD,
    userId: 4022,
    name: "Ngozi Eze",
  },
  {
    kind: "review",
    label: "Under review",
    hint: "Shows the under-review screen (approved on the 2nd check)",
    email: "review@stuqet.com",
    phone: "08074567890",
    password: DEMO_PASSWORD,
    userId: 4024,
    name: "Sade Bello",
  },
  {
    kind: "verify",
    label: "Confirm email",
    hint: "Asks for the emailed code first (code 123456), then an empty shop",
    email: "verify@stuqet.com",
    phone: "08096789012",
    password: DEMO_PASSWORD,
    userId: 4024,
    name: "Sade Bello",
  },
  {
    kind: "stuqet",
    label: "Stuqet seller",
    hint: "Has a Stuqet (product) shop: verify with code 123456 to join Stufood. Also try registering with this email and password",
    email: "seller@stuqet.com",
    phone: "08063456789",
    password: DEMO_PASSWORD,
    userId: 4026,
    name: "Tunde Ade",
  },
  {
    kind: "suspended",
    label: "Suspended",
    hint: "Shows the suspended screen",
    email: "suspended@stuqet.com",
    phone: "08085678901",
    password: DEMO_PASSWORD,
    userId: 4025,
    name: "Ifeanyi Obi",
  },
];

/** Shops registered through the form in this session (until reload). */
export const REGISTERED_ACCOUNTS: DemoAccount[] = [];

export function findAccount(identifier: string): DemoAccount | undefined {
  const value = identifier.trim().toLowerCase();
  const digits = value.replace(/[^\d]/g, "");
  return [...REGISTERED_ACCOUNTS, ...DEMO_ACCOUNTS].find(
    (account) =>
      account.email === value ||
      (digits.length >= 7 && account.phone.endsWith(digits.slice(-10))),
  );
}
