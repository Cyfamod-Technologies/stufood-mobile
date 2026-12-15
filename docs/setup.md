# Setup & Local Development

This guide covers getting the app running locally and producing builds via EAS.
For the branching and deployment process, see [dev.md](./dev.md).

## Prerequisites

- **Node.js** (20+) and **npm**
- An **Expo / EAS account** — needed to run EAS builds/submits and to install
  development client builds. Run `eas init` to link a project.
- **EAS CLI** (`npm install -g eas-cli`, then `eas login`)
- **Xcode** (macOS) for iOS simulator builds and local iOS runs
- **Android Studio** (with an emulator/AVD) for Android runs

## Install dependencies

```bash
npm install
```

## Environment variables

This app uses Expo public env vars (the `EXPO_PUBLIC_` prefix inlines them into
the JS bundle at build time). Copy the example file and fill it in — never commit
secrets.

```bash
cp .env.example .env.local
```

| Variable                             | Required         | Description                                                                                                                                                                                                                                             |
| ------------------------------------ | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_ROUTE`                  | No               | Which app a build targets: `customer` (default) or `vendor`. Picks the route tree, app identity and brand. Set by the `dev:*` scripts and the `*-customer` / `*-vendor` EAS profiles.                                                                   |
| `EAS_PROJECT_ID_CUSTOMER`            | No               | EAS project id for the customer app (build-time). Set after running `eas init` for that app.                                                                                                                                                            |
| `EAS_PROJECT_ID_VENDOR`              | No               | EAS project id for the vendor app (build-time).                                                                                                                                                                                                         |
| `EAS_OWNER`                          | No               | Expo account/organization that owns both EAS projects (build-time).                                                                                                                                                                                     |
| `EXPO_PUBLIC_API_BASE_URL`           | Yes              | Base URL of your backend API. Used by the Axios clients in `src/lib/config/axios.ts`.                                                                                                                                                                   |
| `EXPO_PUBLIC_SYSTEM_KEY`             | Yes (vendor app) | The backend's `app.system_key`. Sent as the `System-Key` header on every request; without it the API answers "Request not found!". Set `EXPO_PUBLIC_API_BASE_URL` to the `/api/v2` root.                                                                |
| `EXPO_PUBLIC_SENTRY_DSN`             | No               | Sentry DSN read by `src/lib/config/sentry.ts`. Sentry only initializes for `preview`/`production` builds when set.                                                                                                                                      |
| `EXPO_PUBLIC_ENABLE_THEME_SWITCH`    | No               | Shows the light/dark theme switch. Set to `"false"` to hide it and lock the theme (default light). Read in `src/lib/config/features.ts`.                                                                                                                |
| `EXPO_PUBLIC_ENABLE_SOCIAL_LOGIN`    | No               | Shows the Google / Apple buttons on login and create account. Hidden unless set to `"true"`, because OAuth is not wired up yet (default hidden). Read in `src/lib/config/features.ts`.                                                                  |
| `EXPO_PUBLIC_ENABLE_PHONE_AUTH`      | No               | Shows the Email / Phone switch on login, sign-up and forgot password in both apps. Off by default, so they are email-only; set to `"true"` to bring phone sign-in back. Read in `src/lib/config/features.ts`.                                           |
| `EXPO_PUBLIC_ENABLE_ACCOUNT_RESOLVE` | No               | Vendor payout form: when `"true"` the account name is filled from the bank lookup (`POST /seller/bank/resolve`, not in the backend yet). Default off: the name is typed.                                                                                |
| `EXPO_PUBLIC_ENABLE_SUPPORT_TICKETS` | No               | Vendor app: shows support tickets in More (`/seller/support/tickets`). Default on; `"false"` hides them.                                                                                                                                                |
| `EXPO_PUBLIC_ENABLE_TICKET_PHOTOS`   | No               | Vendor app: photo attachments on support tickets. Default off: the API stores ticket text only (see `docs/vendor-api-integration.md`). Demo mode turns it on.                                                                                           |
| `EXPO_PUBLIC_SUPPORT_EMAIL`          | No               | Vendor app: address used by "Contact support".                                                                                                                                                                                                          |
| `EXPO_PUBLIC_ENABLE_PLATE_REQUESTS`  | No               | Vendor app: plate requests and "Build your own". **Disabled (code kept)**: every entry point is commented out with `DISABLED(plate)` and the routes redirect home, so setting this alone shows nothing. Read in `src/features/seller-plates/config.ts`. |
| `EXPO_PUBLIC_ENABLE_BUILD_PLATE`     | No               | Customer app: "Build your plate". **Disabled (code kept)**: every entry point is commented out with `DISABLED(plate)` and the routes redirect home, so setting this alone shows nothing. Read in `src/features/customer-plate/flag.ts`.                 |
| `EXPO_PUBLIC_PLATE_API`              | No               | `"live"` makes Build your plate call the proposed `/food/plate-requests` API in `customer-plate/api.ts`; anything else uses the in-memory sample data in `mock-service.ts`. Has no effect while the feature is disabled.                                |
| `EXPO_PUBLIC_DEMO_MODE`              | No               | `"true"` runs the app on bundled sample data (no API, no network): the vendor data in `src/demo` (`npm run dev:vendor:demo`) or the customer + rider data in `src/demo/customer` (`npm run dev:customer:demo`). Never set it in a production build.     |

> `APP_VARIANT` (separate from the `EXPO_PUBLIC_*` vars) selects the native app
> identity — bundle id, app name, and URL scheme — in `app.config.ts`. It is set
> per EAS profile in `eas.json` and by the `dev` script. It defaults to
> `production`.

## First-time customization

Search the codebase for `TODO` and set:

- `app.config.ts` — per-app identity lives in `ROUTE_CONFIG` (name, bundle id,
  scheme, slug, brand colour). Android keeps `com.stuqet.customer` / `com.stuqet.vendor`; iOS uses `com.stufood.customer` /
  `com.stufood.vendor` (the app is named Stufood). Confirm them before the first store build; they cannot change after
  publishing. Also set up Sentry (one project per app) and the store URLs.
- EAS (optional — only if you build or ship OTA updates through EAS rather than
  the GitHub workflows) — create **one project per app**: run `eas init` once
  with `EXPO_PUBLIC_ROUTE=customer` and once with `EXPO_PUBLIC_ROUTE=vendor`,
  then put the ids in `EAS_PROJECT_ID_CUSTOMER` / `EAS_PROJECT_ID_VENDOR`.
- Brand artwork — add per-app icons under `assets/brand/customer/` and
  `assets/brand/vendor/` (see [assets/brand/README.md](../assets/brand/README.md)
  for the file names). `app.config.ts` uses each file only if it exists, so
  builds work before the artwork does.
- `src/components/logo.tsx` — placeholder wordmark/icon.
- `src/features/auth/api.ts` — auth endpoints.
- `src/components/force-update-modal.tsx` — store URLs.

## Local development

| Command                        | What it does                                                                                 |
| ------------------------------ | -------------------------------------------------------------------------------------------- |
| `npm start`                    | Starts the Expo dev server / Metro bundler.                                                  |
| `npm run dev`                  | Starts Expo with `APP_VARIANT=development` (default app: customer).                          |
| `npm run dev:customer`         | Starts the customer + rider app (`EXPO_PUBLIC_ROUTE=customer`).                              |
| `npm run dev:vendor`           | Starts the vendor app (`EXPO_PUBLIC_ROUTE=vendor`).                                          |
| `npm run dev:customer:demo`    | Customer + rider app on demo data (see `src/demo/customer/README.md`).                       |
| `npm run demo:images:customer` | Redraws the customer and rider demo logos, map and documents (Pillow); photos are untouched. |
| `npm run start:tunnel`         | Starts the dev server over an Expo tunnel (use on a different network).                      |
| `npm run ios`                  | Starts and opens the app in the iOS Simulator.                                               |
| `npm run android`              | Starts and opens the app in the Android emulator.                                            |
| `npm run web`                  | Starts the app in a browser (React Native Web).                                              |

### Use a development build, not Expo Go

This template uses native modules (`expo-secure-store`, `expo-updates`) and
config plugins, so day-to-day work should run on the **EAS development client**
(the `development` / `ios-simulator` profile builds), not Expo Go. Install a
`development` build from the EAS dashboard, then run `npm run dev` and open the
project in that client.

## Quality checks

| Command                      | What it does                                                                                                                 |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `npm run lint`               | ESLint.                                                                                                                      |
| `npm run format`             | Format with Prettier (`format:check` to verify).                                                                             |
| `npm run typecheck`          | `tsc --noEmit`.                                                                                                              |
| `npm run typecheck:vendor`   | Generates the vendor typed routes, then type-checks with `tsconfig.vendor.json` (customer/rider files excluded).             |
| `npm run typecheck:customer` | Same for the customer app with `tsconfig.customer.json` (vendor files excluded); restores the vendor route types afterwards. |
| `npm run build`              | Export the JS bundle for **both** apps (`build:customer` then `build:vendor`).                                               |

The first three run in CI on every PR into `main` (`.github/workflows/ci.yml`);
PRs into `prod` skip them, since only `main` can open one.

## EAS builds

Build profiles are defined in `eas.json`. The `build:*` scripts wrap `eas build`:

| Command                      | Profile      | Platform |
| ---------------------------- | ------------ | -------- |
| `npm run build:android`      | `preview`    | Android  |
| `npm run build:ios`          | `preview`    | iOS      |
| `npm run build:prod:ios`     | `production` | iOS      |
| `npm run build:prod:android` | `production` | Android  |
| `npm run build:prod:all`     | `production` | all      |

The route-less commands above build the default app (customer). For a specific
app use the per-app scripts:

| Command                          | Profile               | Platform |
| -------------------------------- | --------------------- | -------- |
| `npm run build:android:customer` | `preview-customer`    | Android  |
| `npm run build:android:vendor`   | `preview-vendor`      | Android  |
| `npm run build:ios:customer`     | `preview-customer`    | iOS      |
| `npm run build:ios:vendor`       | `preview-vendor`      | iOS      |
| `npm run build:prod:customer`    | `production-customer` | all      |
| `npm run build:prod:vendor`      | `production-vendor`   | all      |
| `npm run submit:customer`        | `production-customer` | all      |
| `npm run submit:vendor`          | `production-vendor`   | all      |

To build a development client directly:

```bash
eas build --profile development-customer --platform android
eas build --profile development-vendor --platform android
eas build --profile ios-simulator --platform ios   # customer app
```

## EAS build profiles (`eas.json`)

| Profile         | Highlights                                                                |
| --------------- | ------------------------------------------------------------------------- |
| `development`   | Dev client, internal distribution, `development` channel.                 |
| `ios-simulator` | Extends `development-customer` with `ios.simulator: true`.                |
| `preview`       | Internal distribution, `preview` channel. Used by the preview workflow.   |
| `production`    | Auto-incrementing, `production` channel. Used by the production workflow. |

Each of `development`, `preview` and `production` also has a `-customer` and a
`-vendor` variant that extends it, sets `EXPO_PUBLIC_ROUTE`, and uses its own
channel (for example `preview-vendor` publishes on the `preview-vendor`
channel), so the two apps never receive each other's OTA updates.

## Local iOS simulator builds

To build a dev client locally instead of installing one from EAS:

```bash
LANG=en_US.UTF-8 npx expo run:ios
```

- **Set `LANG`.** With CocoaPods 1.17 on Ruby 4, `pod install` fails with
  `Unicode Normalization not appropriate for ASCII-8BIT` when the shell's
  `LANG` is unset. Export `LANG=en_US.UTF-8` (or add it to your shell profile).
- **`expo prebuild` rewrites `package.json`.** It changes the `ios` and
  `android` scripts from `expo start --ios/--android` to `expo run:ios/android`.
  Don't commit that change: run `git checkout package.json` after a local
  build, or use `npx expo run:ios` directly as above.
- **Two apps, two Metro ports.** Run `npm run dev:vendor -- --port 8081` and
  `npm run dev:customer -- --port 8082` so both dev clients can be open at once.

## Local Android builds

APKs and AABs for both apps can be built on your own machine, without EAS — see
[local-builds.md](./local-builds.md). The scripts are `npm run apk:customer`,
`apk:vendor`, `apk:all`, `aab:customer`, `aab:vendor` and `aab:all`.

## GitHub Actions secrets and variables

The build, release and distribution workflows (see [dev.md](./dev.md)) read these
repository **secrets**. The per-app ones exist once for Stuqet Customer and once
for Stuqet Vendor. The non-sensitive `EXPO_PUBLIC_API_BASE_URL`,
`EXPO_PUBLIC_ENABLE_THEME_SWITCH` and `EXPO_PUBLIC_SYSTEM_KEY` may be repository
**variables** instead; when both exist, the secret wins.

| Secret                                                                                                | Used for                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_BASE_URL`                                                                            | Production API base URL embedded in the app (must be `https://`). Not sensitive, so it can be a repository variable instead; the secret wins if both are set.                                                                                       |
| `EXPO_PUBLIC_ENABLE_THEME_SWITCH`                                                                     | Theme switch flag for release builds. Secret or repository variable.                                                                                                                                                                                |
| `EXPO_PUBLIC_SYSTEM_KEY`                                                                              | Backend `app.system_key`, sent as the `System-Key` header. Secret or repository variable; empty means no header.                                                                                                                                    |
| `EXPO_PUBLIC_SENTRY_DSN_CUSTOMER` / `_VENDOR`                                                         | Per-app Sentry DSN.                                                                                                                                                                                                                                 |
| `SENTRY_AUTH_TOKEN`, `SENTRY_PROJECT_CUSTOMER`, `SENTRY_PROJECT_VENDOR`                               | Source map upload (also needs `SENTRY_ORG`).                                                                                                                                                                                                        |
| `ANDROID_UPLOAD_KEYSTORE_BASE64_CUSTOMER` / `_VENDOR`                                                 | Base64 upload keystore for each app.                                                                                                                                                                                                                |
| `ANDROID_UPLOAD_STORE_PASSWORD_*`, `ANDROID_UPLOAD_KEY_ALIAS_*`, `ANDROID_UPLOAD_KEY_PASSWORD_*`      | Upload key credentials, per app.                                                                                                                                                                                                                    |
| `PLAY_PUBLISHER_SERVICE_ACCOUNT_JSON`                                                                 | Google Play publisher service-account key (raw JSON).                                                                                                                                                                                               |
| `DISCORD_BUILD_WEBHOOK_URL`                                                                           | Build and release notifications.                                                                                                                                                                                                                    |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `AWS_S3_BUCKET`, `AWS_S3_PUBLIC_BASE_URL` | Preview APK distribution (also optional `AWS_S3_PREFIX`, `S3_PRESIGN_EXPIRES_SECONDS`).                                                                                                                                                             |
| `APP_VERSION_PUBLISH_KEY`                                                                             | Optional: publishes the build number to the backend after a release.                                                                                                                                                                                |
| `GITLEAKS_LICENSE`                                                                                    | Required for this organization-owned repository's Gitleaks Action. Get the key from [gitleaks.io](https://gitleaks.io), then add it under **Settings → Secrets and variables → Actions**. `.github/workflows/security.yml` passes it to the action. |

Repository **variables**: `ANDROID_UPLOAD_SHA1_CUSTOMER` and
`ANDROID_UPLOAD_SHA1_VENDOR` (the upload-key SHA-1 fingerprints). The Play track
is chosen each time you run **Release — Build & Publish Android**, so there is
no per-app track variable.

The macOS-runner iOS workflow (`release-ios-macos.yml`) reads the build-time
values above for the app it builds (`EXPO_PUBLIC_API_BASE_URL`,
`EXPO_PUBLIC_ENABLE_THEME_SWITCH`, `EXPO_PUBLIC_SYSTEM_KEY`, `EXPO_PUBLIC_SENTRY_DSN_*`, `SENTRY_*`,
`DISCORD_BUILD_WEBHOOK_URL`) plus the Apple ones in the next section.

## iOS release on GitHub macOS runners — one-time setup

`release-ios-macos.yml` builds, signs and uploads the iOS apps on a GitHub-hosted
macOS runner, without EAS. Build numbers come from App Store Connect (see [dev.md](./dev.md#shipping-an-ios-release-macos-runner)).
It needs your own Apple signing material and an App Store Connect API key,
supplied as GitHub secrets and variables.

Both apps ship from **one Apple Developer team**, so the certificate, the API
key and the team id are shared. Only the provisioning profile and the App Store
Connect app id are per app (suffix `_CUSTOMER` / `_VENDOR`).

You need an Apple Developer Program membership, a Mac with Keychain Access, and
the right to create certificates and API keys (Account Holder or Admin). The App
Store Connect app records for `com.stufood.customer` and `com.stufood.vendor` must
already exist.

### 1. Apple Distribution certificate (once, shared)

1. On a Mac, open Keychain Access → Certificate Assistant → **Request a
   Certificate From a Certificate Authority**. Enter your email and a common
   name, choose **Saved to disk**, and continue. This creates a
   `.certSigningRequest` file and a private key in your keychain. Keep that Mac:
   the private key never leaves it except in the `.p12` below.
2. At developer.apple.com → Certificates, IDs & Profiles → Certificates → **+**,
   choose **Apple Distribution**, upload the CSR, and download the `.cer`. (If
   your team already has a valid Apple Distribution certificate whose private
   key you hold, for example one EAS created, you can export that instead.)
3. Double-click the `.cer` to install it. In Keychain Access, open **My
   Certificates**, find **Apple Distribution: …** (with the private key under
   it), right-click → **Export**, save as `.p12`, and set an export password.
4. Encode it and put it on the clipboard:

   ```bash
   base64 -i cert.p12 | pbcopy
   ```

   That is `IOS_DISTRIBUTION_CERT_BASE64`; the export password is
   `IOS_DISTRIBUTION_CERT_PASSWORD`.

### 2. Bundle IDs and App Store provisioning profiles (once per app)

Repeat for **each** app: `com.stufood.customer` and `com.stufood.vendor`.

1. At developer.apple.com → Identifiers → **+** → App IDs → App, register an
   explicit bundle ID with **no capabilities** ticked. (If it already exists,
   for example from EAS, reuse it.)
2. Profiles → **+** → Distribution → **App Store Connect** (App Store). Select
   that app's App ID, then the Apple Distribution certificate from step 1, name
   the profile (for example "Stuqet Customer App Store"), and download the
   `.mobileprovision`.
3. Encode it:

   ```bash
   base64 -i Stuqet_Customer_App_Store.mobileprovision | pbcopy
   ```

   That is `IOS_PROVISIONING_PROFILE_BASE64_CUSTOMER` (or `_VENDOR` for the
   vendor app's profile). The profile's name is read from the file at run time,
   so renaming it needs no workflow change. A profile for the wrong app, or a
   wildcard profile, fails the preflight.

### 3. App Store Connect API key (once, shared)

1. App Store Connect → Users and Access → Integrations → **App Store Connect
   API** → Team Keys → **+**. Name it, set access to **App Manager**, and
   generate it.
2. Note the **Key ID** (`ASC_KEY_ID`) and the **Issuer ID** shown at the top of
   the page (`ASC_ISSUER_ID`).
3. Download the `.p8` **once**: Apple will not offer it again. Either paste the
   file's full contents into the secret, or (a single line, easier to paste)
   use `base64 -i AuthKey_XXXXXXXXXX.p8 | pbcopy`. Both are accepted for
   `ASC_KEY_P8`.

### 4. App IDs and Team ID

- `ASC_APP_ID_CUSTOMER` / `ASC_APP_ID_VENDOR`: each app's numeric **Apple ID**,
  under App Store Connect → My Apps → the app → App Information → General
  Information. It is not the bundle ID. The preflight checks that the id belongs
  to the right bundle ID.
- `APPLE_TEAM_ID`: the 10-character **Team ID**, under developer.apple.com →
  Account → Membership details (shared).

### 5. Add them to GitHub

In GitHub → Settings → Secrets and variables → Actions, add the following as
**repository** secrets and variables. The workflow does not use a GitHub
Environment (like `release-android.yml`), so environment-level values are not
seen. Only the app you dispatch needs its own per-app entries.

| Name                                          | Kind     | Scope   | Value                                                    |
| --------------------------------------------- | -------- | ------- | -------------------------------------------------------- |
| `IOS_DISTRIBUTION_CERT_BASE64`                | Secret   | Shared  | Base64 of the `.p12` (step 1)                            |
| `IOS_DISTRIBUTION_CERT_PASSWORD`              | Secret   | Shared  | The `.p12` export password (step 1)                      |
| `ASC_KEY_ID`                                  | Secret   | Shared  | API key's Key ID (step 3)                                |
| `ASC_ISSUER_ID`                               | Secret   | Shared  | API key's Issuer ID (step 3)                             |
| `ASC_KEY_P8`                                  | Secret   | Shared  | Contents of the `.p8`, raw or base64 (step 3)            |
| `APPLE_TEAM_ID`                               | Variable | Shared  | 10-character Team ID (step 4)                            |
| `IOS_PROVISIONING_PROFILE_BASE64_CUSTOMER`    | Secret   | Per app | Base64 of the customer app's `.mobileprovision` (step 2) |
| `IOS_PROVISIONING_PROFILE_BASE64_VENDOR`      | Secret   | Per app | Base64 of the vendor app's `.mobileprovision` (step 2)   |
| `ASC_APP_ID_CUSTOMER`                         | Variable | Per app | Numeric Apple ID of the customer app (step 4)            |
| `ASC_APP_ID_VENDOR`                           | Variable | Per app | Numeric Apple ID of the vendor app (step 4)              |
| `EXPO_PUBLIC_API_BASE_URL`                    | Either   | Shared  | Secret or variable, same as Android; must be `https://…` |
| `SENTRY_AUTH_TOKEN`                           | Secret   | Shared  | Optional on iOS; without it source maps are not uploaded |
| `EXPO_PUBLIC_SENTRY_DSN_CUSTOMER` / `_VENDOR` | Secret   | Per app | Optional on iOS; if set, must be `https://…`             |
| `SENTRY_PROJECT_CUSTOMER` / `_VENDOR`         | Secret   | Per app | Optional on iOS; without it source maps are not uploaded |
| `EXPO_PUBLIC_ENABLE_THEME_SWITCH`             | Either   | Shared  | Optional; same as Android                                |
| `EXPO_PUBLIC_SYSTEM_KEY`                      | Either   | Shared  | Same as Android; sent as the `System-Key` header         |
| `DISCORD_BUILD_WEBHOOK_URL`                   | Secret   | Shared  | Optional; posts each app's build result to Discord       |

Then dispatch `release-ios-macos.yml` with the app and `preflight_only` checked.
It names, per app and by its exact per-app name, anything that is missing or
wrong.

### Things to know

- The certificate and each provisioning profile expire after 12 months. The
  preflight job checks both and fails early when one has expired (and warns in
  the last 30 days for a profile), so run it from time to time. To renew,
  repeat step 1 and/or 2 and replace the matching secrets. A new certificate
  means new profiles for both apps, since a profile is tied to the certificate
  it was made with.
- **macOS runner minutes bill at 10x on private repositories.** The preflight
  runs on Ubuntu for that reason; only a real release uses macOS runners, and
  `route=both` runs two macOS builds.
- The version name comes from the newest release record for the app
  (`docs/releases/<app>/vX.Y.Z-bN-YYYYMMDD.md`), the same source Android uses, so
  add the record before you release.
- Source map upload to Sentry is switched on by `app.config.ts` only when
  `SENTRY_ORG` is set at build time. Neither the Android nor this iOS workflow
  sets it today, so release builds are produced without source map upload.
- Adding Push Notifications (or any other capability) later: tick it on the
  app's identifier at developer.apple.com, edit and regenerate its App Store
  profile so it picks the capability up, download it, and update that app's
  `IOS_PROVISIONING_PROFILE_BASE64_*`. The app config also has to request the
  matching entitlement.
- Build numbers come from App Store Connect (highest + 1, per app), so builds
  uploaded by hand or by EAS are accounted for automatically. To see the number
  the next run will use without dispatching a workflow, run
  `IOS_BUNDLE_ID=com.stufood.customer node scripts/ios-asc.mjs highest-build-number`
  (or `com.stufood.vendor`) with `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8` and
  that app's `ASC_APP_ID` in the environment. Always set `IOS_BUNDLE_ID`.
  `ios-asc.mjs` and `ios-verify-signing.sh` fall back to `ng.xpro.app` (the
  repository they were copied from) when it is unset.
- Run the script's tests with `node --test scripts/ios-asc.test.mjs`.

## Deployment

Branching, preview vs production distribution, and EAS Workflows are documented
in [dev.md](./dev.md). In short: PRs go into `main`; merging into `main` runs the
preview pipeline; promoting to `prod` runs the production pipeline.

## Typed routes and per-app type checks

Both apps share `src/features`, but typed routes are generated for one app at a
time (`npm run typegen:vendor|customer` writes `.expo/types`). A plain
`npm run typecheck` with one app's route types therefore fails on the other
app's screens (they navigate to routes that do not exist in this tree). Use
`typecheck:vendor` and `typecheck:customer` locally: each generates its own
route types and excludes the other app's feature files through
`tsconfig.vendor.json` / `tsconfig.customer.json`. When you add a feature that
belongs to one app only, add its folder to the other app's `exclude` list. CI
has no generated route types, so `npm run typecheck` passes there as before.
Shared code must not import route-navigating modules of one app; keep shared
state in small files (see `src/features/auth/session-expiry-state.ts`).
