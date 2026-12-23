# Architecture

Stuqet is an Expo React Native codebase (Expo SDK 58, Expo Router 58, React 19,
React Native 0.88) written in TypeScript. The New Architecture is always on
(it cannot be disabled since SDK 55) and the React Compiler experiment is on. UI is styled
with NativeWind (Tailwind for React Native), server state is handled with
TanStack Query, HTTP with Axios, light client state with Zustand, and forms with
React Hook Form + Zod. Crash/perf reporting uses Sentry and over-the-air updates
use Expo Updates.

## Platform scope

Stufood is a **food** platform. In the mobile apps:

- **Customers** browse, order and track food only. **Vendors** run a food shop
  only: menu (dishes and Build your own), orders, money and payouts. Neither app
  lists, sells, searches, carts or manages products, and there are no product
  or service shop types. The vendor app has one layout: Home, Orders, Menu,
  Money, More.
- Non-food **products** are sold only on the Stufood website and its seller
  dashboard. Those orders are delivered by the same riders, so products appear
  **only in the rider's screens** (assignments, deliveries, delivery detail),
  never in the customer or vendor apps. Tracking a product order is a website
  feature.
- **Riders** therefore handle two kinds of delivery and must be told exactly
  what they are picking up.

### Rider delivery item

Every delivery carries what is being carried, so the rider can handle it
properly. All fields are proposed extensions of the `delivery-boy/*` responses
(`TODO(backend)`, like the other extension fields in `rider-deliveries/types.ts`).

| Field           | Values                                                                                                          |
| --------------- | --------------------------------------------------------------------------------------------------------------- |
| `item_type`     | `food` or `product`                                                                                             |
| `package_count` | Number of bags, boxes or containers                                                                             |
| `size`          | `small`, `medium`, `large`                                                                                      |
| `items`         | Names and quantities                                                                                            |
| `handling_tags` | Any of `hot`, `cold`, `liquid`, `upright`, `fragile`, `heavy`, `bulky`, `dry`, each with a one-line instruction |
| `handling_note` | Optional sender note, up to 140 characters                                                                      |

Where the values come from:

- **Food:** the vendor sets handling tags on each dish (and plate item; that
  feature is disabled) in the vendor app, pre-filled from the category
  (hot meals: Hot; soup, stew and drinks: Liquid and Upright). A plate request
  merges its items' tags.
- **Product:** the website seller sets the tags, size and note in the seller
  dashboard.

How the rider app uses them:

- Delivery cards and assignment alerts show the item type, package count and
  top tags ("New delivery · Food · Hot · 2 bags").
- Delivery detail opens with a **"What you're picking up"** card (type, count,
  size, items, every tag with its instruction, sender note) above the stops.
- **Mark as picked up** opens a checkpoint sheet: confirm the package count and
  that the handling notes were read. While On the way, a handling strip stays
  pinned under the header.
- Several active deliveries list food first (time-sensitive) and products
  after. A Large or Heavy item for a rider on a bicycle or on foot shows a
  "may not fit your vehicle" warning.

### Current code versus this scope

Built: the vendor app is food only (no `ShopType`, one tab bar of Home, Orders,
Menu, Money, More) and riders see the item type badge, package count and top two
handling tags on delivery cards, the "What you're picking up" card at the top of
the delivery detail, and the pickup checkpoint sheet before "Mark as picked up".
The item fields are demo-only until the backend sends them (`TODO(backend)` in
`rider-deliveries/types.ts` and `api.ts`).

Not built yet: handling tags per dish in the vendor Add food form, the pinned
handling strip while On the way, the "may not fit your vehicle" warning, the
food-first ordering of several active deliveries and the time-sensitive
indicator. The vendor category picker also still lists whatever tree the API
returns (`TODO(backend)` in `seller-products/types.ts`).

## Routing

Routing is file-based via **Expo Router 58** (`main: "expo-router/entry"`).
Typed routes are enabled (`experiments.typedRoutes`).

### Two apps, one codebase

One project builds 2 apps: **customer** (customers and riders) and **vendor**.
Both deal with **food only**; see [Platform scope](#platform-scope).
Each has its own self-contained route tree — `src/routes/customer` and
`src/routes/vendor` — while components, hooks, features, `lib`, providers, theme
and styles are shared by both.

`EXPO_PUBLIC_ROUTE` (`customer` | `vendor`, default `customer`) chooses which app
a build targets:

- `app.config.ts` sets `extra.router.root` to `./src/routes/<route>`, which Expo
  Router uses as its routes directory, and derives the app name, bundle id,
  scheme, slug and brand for that route.
- `metro.config.js` points NativeWind's CSS entry at
  `./src/routes/<route>/global.css` and sets `cacheVersion` to the route so
  Metro never reuses another app's cached bundle.
- `eas.json` has a `<profile>-customer` and `<profile>-vendor` variant of each
  build profile that set the env var for you.
- Shared code that must differ per app reads `isCustomerApp` / `isVendorApp`
  (`src/lib/config/features.ts`) or the per-route brand in `src/lib/colors.ts`.

Each route tree has the same shape:

- `index.tsx` — splash/landing screen; redirects to Home when a token is
  present, otherwise shows a "Get started" CTA (the customer app continues to
  the intro slides, the vendor app to its welcome screen).
- `(auth)/` — unauthenticated screens with their own `_layout.tsx`. Vendor:
  `login`, `register` (native shop registration, `POST /seller/shops/create`
  with `business_category=food`), `verify-email` (after registration, or a
  seller login answered HTTP 202: confirm the registration email(s); the last
  code signs in), `existing-account` and `verify-join` (an existing Stuqet
  account joining Stufood; proposed backend contract, `TODO(backend V-24)` in
  `src/features/auth/platform-join.ts`), `forgot-password`, `reset-password`
  and the status screens. Challenge tokens of these flows live in JS memory
  only (`pending-verification.ts`, `pendingJoin`), never in storage or URLs.
  Customer: `intro`, `welcome`, `create-account`, `role`, `terms`, `privacy`,
  `login`, `forgot-password`, `reset-password`, `reset-success`.
- `(tabs)/` — authenticated tab navigator (`_layout.tsx`). Each tab is a folder
  with its own stack (`_layout.tsx` = `PlainStack`); pushed screens hide the tab
  bar.

Add each app's own tabs and nested stacks to its route tree as it grows.

### Customer app: one app, two roles

The customer app serves **customers** and **riders**. `useRoleStore`
(`src/lib/stores/role-store.ts`, persisted) holds the open side and is set from
the account type at sign-in (`customer` or `delivery_boy`), by the role picker
and by Profile > "Switch to ordering food" / "Become a rider".

- Tabs: customers get Home, Search, Orders, Profile; riders get Home,
  Deliveries, Earnings, Profile. All six folders exist; the tab bar hides the
  ones that do not apply (`href: null`). Home and Profile pick their content by
  role.
- Restaurant, dish, cart, checkout, address, order-placed, tracking, chat and
  notification screens exist once per tab stack as one-line re-exports of the
  same screen, so a push stays in the tab it started in and Back returns there.
  `useFoodNav()` (`customer-food/navigation.ts`) builds those paths.
- `setup/` (school, food types, address, notifications, all set)
  and `rider-setup/` (profile, vehicle, documents, payout, review) are plain
  stacks outside the tabs for onboarding.
- Features: `customer-onboarding`, `customer-food`, `customer-cart`,
  `customer-orders`, `customer-account`, `rider-onboarding`, `rider-deliveries`,
  `rider-account`. Demo mode serves the proposed `/food/*` and rider
  application routes; against the real API each `api.ts` maps the generic
  routes (products, shops, carts, purchase-history, notifications) to the same
  view models, and the pieces the backend cannot serve stay `TODO(backend)`.
  See [customer-api-integration.md](./customer-api-integration.md).

### Build your plate: disabled (code kept)

A customer feature with a vendor side, built on mock data layers and
**disabled since b16** (code kept): from a restaurant page the customer
assembles a meal from the shop's single items, sends it to the vendor, and
pays only after the vendor accepts. It adds plate-request statuses in front of
the order statuses (`awaiting_vendor`, `awaiting_payment`, and the dead ends
`declined`, `expired`, `payment_expired`, `cancelled`), a "Build your own"
side of the vendor Menu tab and a vendor "Needs response" queue. The code
lives in `src/features/customer-plate` and `src/features/seller-plates`; every
place that showed or linked to it is commented out with a `DISABLED(plate)`
marker, and its routes always redirect home. Order cancellation keeps its own
reason sheet in `seller-orders`. See
[redesign/build-your-plate.md](./redesign/build-your-plate.md).

### Demo mode

`EXPO_PUBLIC_DEMO_MODE="true"` swaps the axios adapter for an in-memory API:
`src/demo` for the vendor build and `src/demo/customer` + `src/demo/rider` for
the customer build (see `src/demo/README.md` and `src/demo/customer/README.md`).
`src/demo/flag.ts` is the only file feature code imports at module level.
The vendor features always call the real `/seller/*` routes, and the vendor
demo answers them in the backend's own shapes; which vendor screens are
backed by which routes, and what is still flagged off, is in
[vendor-api-integration.md](./vendor-api-integration.md).

## Root layout (`src/routes/<route>/_layout.tsx`)

Each app's root layout is its composition root. It:

- Imports the global NativeWind stylesheet (`./global.css`).
- Initializes Sentry (`initSentry()`) at module load.
- Calls `SplashScreen.preventAutoHideAsync()` and loads the **DM Sans** and **Playfair Display** fonts
  via `useFonts`; once fonts are ready (or error), it hides the splash screen.
- Wraps the tree in `SafeAreaProvider`, then `GestureHandlerRootView`, then
  `TanstackQueryProvider`.
- Hydrates the persisted theme (`useThemeStore`) and applies the theme's CSS
  variables to a root `View` (`darkThemeVars` / `lightThemeVars`).
- Renders the router `<Slot />` alongside cross-cutting UI: `OfflineBanner`,
  `ForceUpdateModal`, `OTAUpdateHandler`, the `DebugOverlay` (when enabled) and,
  last so it sits on top, the `ToastHost`.

## State & data architecture

The app follows a consistent per-feature pattern:

- **TanStack Query provider** — `src/providers/tanstack-query.tsx` creates the
  shared `queryClient` (default `staleTime` 5 min, `retry: 1`,
  `refetchOnWindowFocus: false`). It wires a global `QueryCache`/`MutationCache`
  `onError` that reports to Sentry (non-dev) and routes through `handleApiError`,
  skipping `401/403/404` and anything flagged with `meta.suppressGlobalError`.
- **Query keys** — centralized in `src/lib/utils/query-keys.ts` as `QUERY_KEYS`,
  built from a `createQueryKeys` helper (`all`, `table`, `byId`) plus
  feature-specific keys. Always reference these instead of inlining arrays.
- **API services** — each feature exposes a service in
  `src/features/<feature>/api.ts` that wraps the Axios clients and returns typed
  data. This is the only layer that talks HTTP.
- **Hooks** — `src/features/<feature>/hooks.ts` wraps the services in
  `useQuery`/`useMutation`, keyed by `QUERY_KEYS`. Optimistic mutations are
  documented in [optimistic-updates.md](./optimistic-updates.md).

## Networking (`src/lib/config/axios.ts`)

Two Axios instances are created from the same base config (`baseURL` =
`EXPO_PUBLIC_API_BASE_URL`, 45s timeout):

- **`axiosInstance`** (default export) — public/unauthenticated requests.
- **`axiosPrivate`** — authenticated requests.

Behavior:

- **Token injection** — `axiosPrivate`'s request interceptor attaches
  `Authorization: Bearer <token>`, reading the token asynchronously from
  `expo-secure-store` via `getToken()`.
- **401 logout** — on a `401` whose message indicates an invalid/blacklisted
  token, it deletes the stored token and redirects to `/(auth)/login`.
- **Retry** — both instances use `axios-retry` with `retries: 2` and exponential
  backoff, retrying network errors and `5xx`. `axiosPrivate` never retries `401`
  or other `4xx`.
- **Debug overlay logging** — when the debug overlay is enabled, an extra
  interceptor records each request/response into the in-app `debugStore` that
  powers `DebugOverlay`.

## Auth & token storage

- **Secure storage** — `src/lib/secure-storage.ts` wraps `expo-secure-store`
  with `saveToken` / `getToken` / `deleteToken` / `hasToken` under the
  `app_auth_token` key. This encrypted store is the source of truth used by the
  Axios interceptor.
- **Auth store** — `src/hooks/use-auth-store.ts` is a lightweight Zustand store
  holding the in-memory token with `setAuthToken` / `clearAuthToken` /
  `isAuthenticated`. Server/profile data stays in TanStack Query.
- **Endpoints** — `src/features/auth/api.ts` defines `login`, `logout`,
  `forgotPassword`, `resetPassword`, `getProfile` and `currentUserId` against
  the `v2/auth` routes (customer logins send `identity_matrix`; customer email
  resets send `user_type=customer`).

## Theming

Because React Native has no CSS engine, theming bridges JS color tokens and
NativeWind CSS variables:

- `src/lib/colors.ts` — the single source of truth for `darkColors` /
  `lightColors` hex palettes, plus the `useThemeColors()` hook for components
  that need runtime color values.
- `src/lib/theme-vars.ts` — converts those palettes into NativeWind `vars()`,
  applied on the root `View` in the root layout.
- `tailwind.config.ts` — maps Tailwind color names (`background`, `primary`,
  `card`, …) to the corresponding `var(--…)` CSS variables.
- `src/lib/stores/theme-store.ts` — Zustand store that persists the chosen theme
  to AsyncStorage (`app_theme`), updates `Appearance`, and exposes `hydrate()`.

- `src/lib/design-tokens.ts` — the non-colour tokens (radii, control heights,
  spacing, type scale, motion). It is pure data, so `tailwind.config.ts` imports
  it and exposes the same numbers as classes (`rounded-card`, `h-field`,
  `text-heading`...). Shadows cannot be CSS variables on React Native, so they
  live next to the colours as `SHADOWS` in `colors.ts`.

The visual language is documented in [design-system.md](./design-system.md)
(tokens, type, components, tab bars) and [DESIGN.md](./DESIGN.md) (logo, toasts,
patterns).

Prefer NativeWind class names for styling; use `useThemeColors()` only when a
component needs a runtime color value (e.g. an icon `color` prop).

## Release & runtime services

- **Sentry** — `src/lib/config/sentry.ts` initializes only for `preview` /
  `production` variants when `EXPO_PUBLIC_SENTRY_DSN` is set (skipped in dev).
  Configure the Expo config plugin in `app.config.ts` (commented out with a
  `TODO`).
- **Expo Updates (OTA)** — `OTAUpdateHandler` silently fetches an available
  update and shows a "Restart Now" banner once a bundle is pending. Set
  `updates.url` and `runtimeVersion` in `app.config.ts`; channels are set per
  profile in `eas.json`.
- **Force update / version checks** — `ForceUpdateModal` compares the installed
  version against config fetched via the `app-version` feature and prompts the
  user to update. The check **fails open**, so the modal never appears until you
  wire up the `/get-app-version` endpoint and set your store URLs.
- **Offline banner** — `OfflineBanner` surfaces connectivity loss via
  `@react-native-community/netinfo`.
- **In-app notifications** — `notifySuccess` / `notifyError` / `notifyInfo` /
  `notifyWarning` (`src/lib/utils/toast.ts`) push into a module-level Zustand
  store (`src/lib/stores/toast-store.ts`), so axios interceptors and mutation
  callbacks can use them without a hook; `ToastHost` renders them. Blocking
  choices stay native `Alert.alert`. See "Notifications (toasts)" in
  [DESIGN.md](./DESIGN.md).

See [folder-structure.md](./folder-structure.md) for the full layout,
[code-style.md](./code-style.md) for conventions, and [dev.md](./dev.md) for the
branch/deployment model.

## Existing seller shop onboarding (TSK 00274)

The vendor app keeps the destination-bound onboarding token in `pendingOnboarding`
(memory only). Both OTP confirmation and resumed password login route to
`/(auth)/join-shop` (`vendor-join-shop-screen.tsx`). Status loads account defaults and an existing owned food
shop; completion creates/selects the destination shop. Only the resulting full
session enters secure storage/the auth store and opens tabs. Query cache is cleared
when the full session starts. Leaving or terminating onboarding requires another
password login to resume; credentials are never retained.

This flow requires the backend December 21 activation migration and
`POST /seller/platform/onboarding-complete`. Its restricted token can call only
identity/logout/onboarding status/completion. The backend controls platform/shop
activation and keeps the original product shop intact. Account identity/address
book remain shared. Real device and deployed-backend QA are still required.
