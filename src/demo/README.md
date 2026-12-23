# Vendor demo mode

The customer and rider app has its own demo: see [customer/README.md](customer/README.md).

Runs the whole vendor app on bundled sample data, so every screen and form can
be tried without the Stuqet API, a network or a backend account.

```bash
npm run dev:vendor:demo     # EXPO_PUBLIC_ROUTE=vendor EXPO_PUBLIC_DEMO_MODE=true
```

Then press `i` for the iOS simulator. Nothing else needs configuring.

## How it works

`src/lib/config/axios.ts` swaps the adapter of both axios instances for
`adapter.ts` when `EXPO_PUBLIC_DEMO_MODE="true"`. Every feature keeps calling
its own `api.ts`, so the real hooks, mappers and screens run unchanged; only the
HTTP layer is replaced. `handlers.ts` answers each endpoint of
`/api/v2/seller/*` (plus auth, notifications, business settings and the image
upload) from an in-memory store (`db.ts`), in the same shapes as the real
backend (see `docs/vendor-api-integration.md`). The only extras are the
proposed `TODO(backend)` pieces: support-ticket photos, the bank account
name check and `bank_verified` on shop/info. The "join Stufood with a Stuqet
account" flow follows the real `/seller/platform/verification/*` and
`/seller/platform/onboarding-*` contract. Changes
persist until the app
reloads or you use **More > Demo tools > Reset demo data**.

The code is loaded with `require()` behind a literal
`process.env.EXPO_PUBLIC_DEMO_MODE === "true"` check, so release builds drop the
data and images. Keep that pattern when you add a new call site.

## Sign in

Every account uses the password `Demo@1234`. On the login screen tap a chip to
fill it in.

| Chip          | Email                   | What it shows                                                                                                                                                                             |
| ------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Food shop     | `kitchen@mamangozi.com` | Mama Ngozi's Kitchen: a food shop, five tabs (Home to More)                                                                                                                               |
| Under review  | `review@stuqet.com`     | Under-review screen; approved on the 2nd check, then an empty shop                                                                                                                        |
| Confirm email | `verify@stuqet.com`     | Confirm-email screen (code `123456`), then the same empty shop                                                                                                                            |
| Stuqet seller | `seller@stuqet.com`     | "You already have a Stuqet account" > Verify > code `123456` > "Set up your Stufood shop" > signed in to an empty food shop; logging in again before the setup goes straight to the setup |
| Suspended     | `suspended@stuqet.com`  | Suspended screen                                                                                                                                                                          |

The platform is food only, so there is a single shop. Non-food products exist
only on the website and in the rider demo (see `rider/`).

## Create a shop

Welcome or Login > **Create a shop** opens the registration form. The **Fill
with sample data** chip cycles through a non-student, a student (University of
Lagos, school email `…@live.unilag.test`) and the Stuqet seller's email and
password. Schools come from `data/schools.ts` (made-up `.test` domains);
Lagos State University has no domains, so it shows "student registration
isn't available". `taken@live.unilag.test` answers "already linked to another
account". Every code is `123456` (one for the account email, one for the
school email of a student); the last one signs in to the empty shop with the
name you registered. The registered account can log in again until the app
reloads. Signing up with `seller@stuqet.com` (any password) shows the real
backend's answer ("You already have an account", Log in only): a Stuqet seller
joins Stufood through Log in.

The empty shop's bank details are unverified (`bank_verified: false`), so its
Withdraw screen shows the blocked state; the food shop's are verified.

Phone sign-in works with the numbers in `data/accounts.ts`. A wrong password or
unknown email shows the real error states. Forgot password: any account email
works and the code is `123456` (the reset screen has a fill chip).

## What is in the data

| Area              | Data                                                                                                             |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| Shop              | `data/shops.ts` (logo, banners, bank details, verification state)                                                |
| Menu              | `data/catalogue.ts`: 13 food items; published/unpublished, awaiting approval, scheduled, sold out, limited stock |
| Categories        | `data/categories.ts`: the food category tree                                                                     |
| Orders            | `data/orders.ts`: 12 orders in every delivery status, paid and unpaid, COD, card and bank transfer               |
| Messages          | `data/messages.ts`: 2 chats; the customer answers 4 seconds after you send                                       |
| Notifications     | `data/notifications.ts`: orders, menu, payouts, verification, some unread                                        |
| Money             | `data/money.ts`: 12 payments, 11 withdrawals (one pending), commissions at 10%                                   |
| Support tickets   | `data/support.ts`: pending, open and solved; support replies 6 seconds after you                                 |
| Verification form | `data/verification.ts`: text, file, select, multi-select and radio fields                                        |
| Images            | `images/`: real photos plus drawn logos and documents (see below)                                                |

Dates are relative to when the app starts, so orders and chats always look
recent.

## Forms

Every form shows a dashed **Fill with sample data** chip in demo mode (add
food, shop settings, payout details, withdraw,
verification, support ticket, forgot and reset password). Sample values live in
`samples.ts`; tapping again loads the next variant.

The camera and photo library return bundled illustrations (`picker.ts`)
instead of opening the system picker, and document rows pick a sample PDF or ID
image. Uploaded photos show immediately as the listing thumbnail or logo.

Handy checks:

- Payout: account number `0000000000` shows "account not found"; any other
  10 digits fills in a bank-confirmed name.
- Withdraw: below ₦1,000 or above the balance is refused.
- Orders: delivered and cancelled orders are locked; marking an order delivered
  adds a commission row and moves the balance.

## Demo tools (More screen)

Reset demo data, force the Session expired screen, and a "Simulate no
connection" switch that makes every request fail.

## Images

Food, people (avatars) and the shop banners and placeholder
are real photographs from Unsplash (free commercial use, no attribution needed).
Only the shop logos and the
sample documents (student ID, CAC certificate, support screenshot) are drawn:
`scripts/generate-demo-images.py` redraws just those with Pillow and rewrites
`images/index.ts`; it never touches the photos:

```bash
npm run demo:images
```

To change a photo, replace the file with another of the same name, size and
extension (food 640x640, people 480x480, banners 960x403).

## Not covered

- Push notifications and the bank, Paystack and email services are not
  simulated; the screens that depend on them use the fake responses above.
