# Development to Deployment

This document is the standard for how the app is built and shipped: branching,
local development, EAS builds/updates, and preview vs production distribution.

It matches the EAS Workflows in `.eas/workflows/` and the build profiles in
`eas.json`. When process or automation changes, update this file in the same
change.

## Use a development build (not Expo Go)

Day-to-day feature work, bugfixes, and integration testing must run on the **EAS
development client** (`development` / `ios-simulator` profiles), not Expo Go. The
dev client is compiled for this project's native modules, config plugins, and
EAS Update channel semantics, so you catch real build issues early. Expo Go
ships a fixed native runtime and is not the target for work merged into this
repo.

## Branch model

| Branch           | Role                                                                                                                              |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Feature branches | Short-lived branches for a ticket (`feature/…`, `fix/…`). Branch from `main`, PR back into `main`.                                |
| **`main`**       | **Preview** line. PRs here run CI; merging runs the **preview** pipeline and builds preview APKs. Protected — changes via PR.     |
| **`prod`**       | **Production** line. Only ever receives `main` (`prod-pr-guard.yml`). Promoting here runs the **production** pipeline. Protected. |

`main` and `prod` stay protected so release history stays reviewable and
deployments stay predictable.

## End-to-end workflow

1. **Branch from `main`** — sync `main`, then create a feature branch.
2. **Develop and test locally** — run `npm run dev:customer` or
   `npm run dev:vendor` and use the development client (not Expo Go).
3. **Open a PR into `main`** — GitHub Actions CI (`.github/workflows/ci.yml`)
   runs format check, lint, type-check, and audit, and the secret scan
   (`security.yml`) runs alongside it. These are route-agnostic —
   one `tsconfig`/`eslint` pass covers `src/routes/customer` and
   `src/routes/vendor`. Get review + green CI, then merge.
   - **What else runs:** the merge (a push to `main`) triggers the EAS Workflow
     **Deploy to preview** (`.eas/workflows/publish-preview-update.yml`). It
     fingerprints the project, reuses an existing native build when the
     fingerprint matches, otherwise builds with the **`preview`** profile, and
     publishes an OTA update to the **`preview`** branch when a matching build
     exists.
4. **Promote to production** — when preview is validated, open a PR from `main` →
   **`prod`** and merge after review. The only check on that PR is
   `prod-pr-guard.yml` (it must come from `main`): the code already passed CI
   and the secret scan on its way into `main`, so they are not run again.
   - **What runs:** the push to `prod` triggers **Deploy to production**
     (`.eas/workflows/deploy-to-production.yml`). Same fingerprint /
     get-build / build-or-update pattern using the **`production`** profile, OTA
     updates on the **`production`** channel, plus Android/iOS **submit** steps
     for new native builds (TestFlight / Play internal testing per `eas.json`).

## How "PR vs merge" relates to EAS

The EAS workflow files trigger on **`push`** to `main` or `prod`, not on "PR
opened":

- **Merging a PR** into `main` or `prod` updates the branch tip → Git sends a
  **push** event → the matching EAS workflow runs.
- **Opening a PR** alone does not deploy; it only runs the GitHub Actions CI
  checks.

So the operational rule is: **merging into `main` runs preview; merging into
`prod` runs production.**

> **EAS Workflows and the two apps:** both EAS Workflow files use the
> route-less `preview` and `production` profiles, so they build the default app
> (customer) only, and they are deliberately minimal: the preview workflow's
> `on.push` trigger and the iOS jobs in both workflows are commented out. Android
> builds for **both** apps go through the GitHub Actions workflows below. If you
> later move builds onto EAS Workflows, add jobs per app using the
> `preview-customer` / `preview-vendor` and `production-customer` /
> `production-vendor` profiles, and test how EAS fingerprinting behaves with two
> route-specific app configs first.

## GitHub Actions workflows

Android builds, releases and checks run on GitHub Actions
(`.github/workflows/`), all on GitHub-hosted `ubuntu-latest` runners. They build
**Stuqet Customer** and **Stuqet Vendor** separately, using
`scripts/build-android.mjs` (see [local-builds.md](./local-builds.md)).

| Workflow                           | Trigger                                 | What it does                                                                                                                                                                                                                                         |
| ---------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`                           | Push to `main`; PRs into `main`; manual | Format check, lint, type-check and a non-blocking audit. A manual run builds a test **APK** for the chosen app from any branch.                                                                                                                      |
| `security.yml`                     | Push/PR to `main`; weekly               | Gitleaks secret scan.                                                                                                                                                                                                                                |
| `prod-pr-guard.yml`                | PRs into `prod`                         | Fails unless the PR comes from `main` in this repository. Seconds long; it does not re-run CI.                                                                                                                                                       |
| `dev-android-apk-distribution.yml` | Push to `main` (code paths); manual     | Builds both apps' preview APKs, uploads them to S3 and posts download links to Discord. A manual run can re-announce already-uploaded APKs without rebuilding.                                                                                       |
| `release-android.yml`              | Manual, from `prod`                     | Preflight (secrets, signing, Play auth), then builds the signed **AAB** and publishes it to the chosen Play track for `customer`, `vendor` or `both`. `preflight_only` validates only; `skip_publish` builds the AAB and keeps it as an artifact.    |
| `release-ios-macos.yml`            | Manual, from `prod`                     | Preflight on Ubuntu (secrets, signing material, App Store Connect), then builds and signs the iOS app with Xcode on a macOS runner (no EAS) for `customer`, `vendor` or `both`; uploads to App Store Connect/TestFlight with `submit_to_testflight`. |
| `release-ios.yml`                  | Manual, from `prod`                     | Separate, older pipeline: preflight (EAS auth, App Store Connect app id), then an EAS iOS build, uploaded to App Store Connect/TestFlight unless `skip_submit` is checked.                                                                           |

Checks that run on PRs into `main` are deliberately **not** repeated on PRs into
`prod` or on the push to `prod`: only `main` can open a PR into `prod`, so that
code has already been checked.

A real release (anything but `preflight_only`) can only be dispatched with
**`prod`** selected as the branch; the preflight step fails loudly otherwise.
There is no request/approval step — whoever dispatches the workflow is the one
releasing — so protect `prod` and limit who can run workflows in the
repository settings.

To ship an Android release: merge `main` → `prod`, then run **Release — Build &
Publish Android** on `prod`, pick the app and the Play track, and leave the
boxes unchecked. Run it once with `preflight_only` first if credentials or
signing keys changed.

`release-ios-macos.yml` uses its own concurrency group (`ios-release`) so two
iOS runs can never overlap against App Store Connect.

## Shipping an iOS release (macOS runner)

`release-ios-macos.yml` builds each app with Xcode on a GitHub-hosted macOS
runner (`macos-26`, latest stable Xcode), signs it with your own Apple
Distribution certificate and an App Store provisioning profile, and optionally
uploads it to App Store Connect. EAS is not involved. The build number follows
App Store Connect (highest existing build + 1), the way Android's follows Google
Play. Stufood (`com.stufood.customer`) and Stufood Vendor
(`com.stufood.vendor`) are separate App Store Connect apps, so each has its own
build number and its own matrix leg.

One-time setup (certificate, profiles, App Store Connect API key, secrets and
variables) is in
[setup.md](./setup.md#ios-release-on-github-macos-runners--one-time-setup).
**Nothing in this workflow has been run on a macOS runner in this repository
yet, so expect to iterate on the first real run** (the steps are ported from a
working pipeline in another repo, but not yet proven here).

1. Promote: PR `main` → `prod`, review, merge. This ships nothing.
2. Add the release record for each app under `docs/releases/<app>/`. The newest
   record's filename (`vX.Y.Z-bN-YYYYMMDD.md`) gives the version name, exactly as
   for Android; it becomes `CFBundleShortVersionString` through `APP_VERSION`.
   The build number (`CFBundleVersion`) is App Store Connect's highest existing
   build for that app + 1, computed by the release job itself and passed to
   `app.config.ts` as `APP_BUILD_NUMBER`. It does not have to match the `bN` in
   the filename, which is Android's Play-derived number.
3. **Run the preflight first.** Dispatch `release-ios-macos.yml` with the app
   (`customer`, `vendor` or `both`) and `preflight_only` checked (the default),
   from any branch. It runs on Ubuntu, uses no macOS minutes, and per app checks
   that every secret and variable is set, that a release record exists, that the
   distribution certificate and provisioning profile are valid, unexpired, an
   App Store profile for the team and that app's bundle id, and made with that
   certificate, and that the App Store Connect API key can see that app. It
   prints the build number a real run would use. Fix anything it reports before
   going on.
4. Dispatch again with the branch set to **`prod`** and `preflight_only`
   unchecked. Leave `submit_to_testflight` unchecked to get each signed IPA as a
   workflow artifact only (`stuqet-<app>-ios-<sha>`, kept 14 days), or check it
   to upload the builds to App Store Connect as well. The workflow runs the
   preflight again, then builds each app on its own macOS runner, verifies the
   IPA's bundle id, version and build number, uploads the artifact, then uploads
   to App Store Connect. With `both`, one app failing does not stop the other.
   A Discord message per app goes out when `DISCORD_BUILD_WEBHOOK_URL` is
   configured.
5. Hand-off to TestFlight and the App Store: after the upload, the build shows
   as **Processing** in App Store Connect under TestFlight, which can take a
   while. When processing finishes, add it to an internal testing group. To
   release to the store, create (or open) the app version in App Store Connect,
   select this build, complete the listing and submit for review there. The
   workflow never submits for review or releases anything to users.

Run the preflight periodically, not just before a release: the certificate and
profiles expire after 12 months, and the preflight fails early when either has
expired. **macOS runner minutes bill at 10x on private repositories**, so a real
run (two apps means two macOS builds) is worth a clean preflight first.

**Do not mix this workflow and `release-ios.yml` (EAS) for the same app
version.** They are separate pipelines. EAS keeps its own remote build counter
(`appVersionSource: "remote"` plus `autoIncrement`) that does not know about
builds uploaded from the macOS runner, so the two can collide on a build number.
Pick one per release line.

Like `release-ios.yml`, this workflow does not post an iOS build number to the
backend (see below), so that is still done by hand after each App Store release.

## One-time repository setup

The workflows assume:

- A `main` branch and a `prod` branch. Feature PRs go to `main`; `main` is
  promoted to `prod`. In `prod`'s branch protection, mark the
  **Only main may target prod** check (`prod-pr-guard.yml`) as required, so the
  guard is a real gate and not just a red X.
- The secrets and variables listed in
  [setup.md](./setup.md#github-actions-secrets-and-variables).
- For iOS releases on the macOS runner (`release-ios-macos.yml`): the Apple
  secrets and variables in
  [setup.md](./setup.md#ios-release-on-github-macos-runners--one-time-setup).
  Nothing is needed on EAS for that workflow.
- For iOS releases through EAS (`release-ios.yml`): `eas.json` → `submit.production-customer.ios.ascAppId` and
  `submit.production-vendor.ios.ascAppId` set to each app's App Store Connect
  app id, and the build-time values (`EXPO_PUBLIC_API_BASE_URL`, the Sentry
  values) present on the EAS project's `production` environment — nothing set
  on the GitHub runner reaches the EAS build worker.

## Publishing the build number for force-update

The Android release workflow publishes the shipped `versionCode` to the backend
after Google Play accepts a build **on the `production` track** (internal, alpha
and beta builds are not what store users install, so they are skipped), so an in-app force-update check can tell whether
an installed binary is behind. It runs `scripts/publish-app-version.mjs`, which
posts `{ app, platform, build }` to `POST <EXPO_PUBLIC_API_BASE_URL>/app-version`
with the shared key in `X-App-Version-Key`.

This is **optional and off by default**: when `APP_VERSION_PUBLISH_KEY` is not
set the step logs a notice and does nothing, so it can never fail a release. To
use it, the backend needs that endpoint, and the app's force-update check
(`src/features/app-version`, which currently compares the semantic version
against `GET /get-app-version`) needs to compare build numbers. Re-sending the
same number is a safe no-op.

If the backend sits behind a WAF that challenges the release runner, allow the
endpoint for it — match on the path, or on the `stuqet-release-bot/1.0`
user agent the script sends — and skip bot protection for that endpoint. It is
already guarded by the shared key.

Neither iOS workflow (`release-ios-macos.yml`, `release-ios.yml`) posts a build
number, so an iOS build number has to be posted by hand after each App Store
release, with `"app"` set to `customer` or `vendor`.

## Distribution notes

- **Preview (`main`)** — internal distribution on the `preview` channel; no store
  submission. Good for internal QA and stakeholder OTA previews.
- **Production (`prod`)** — new native builds are submitted to the stores
  (TestFlight for iOS, Play internal testing for Android per
  `submit.production` in `eas.json`); otherwise an OTA update ships on the
  `production` channel.

## Secrets

Do not commit API keys, keystores, certificates (`.p12`), provisioning profiles,
`.p8` keys, or provider tokens. Use EAS **environment secrets** (referenced as
`${{ env.SECRET_NAME }}` in workflows), GitHub **Actions secrets**, and local
env files that stay out of git. The macOS-runner iOS workflow's secrets and
variables, shared and per app, are listed in
[setup.md](./setup.md#github-actions-secrets-and-variables).

## Where to look in the repo

- `.eas/workflows/publish-preview-update.yml` — preview pipeline (push to `main`).
- `.eas/workflows/deploy-to-production.yml` — production pipeline (push to `prod`).
- `.github/workflows/ci.yml`, `security.yml` — PR checks (format, lint, typecheck,
  secret scan) for PRs into `main`.
- `.github/workflows/prod-pr-guard.yml` — only `main` may open a PR into `prod`.
- `.github/workflows/release-android.yml`, `release-ios-macos.yml`,
  `release-ios.yml` — manual store releases, from `prod`.
- `.github/workflows/dev-android-apk-distribution.yml` — preview APKs to S3 and
  Discord on pushes to `main`.
- `scripts/` — local build runner, Play version lookup, build-number publish,
  Discord notification and CI runner-disk helper scripts. See [local-builds.md](./local-builds.md).
  The iOS macOS-runner workflow adds `ios-asc.mjs` (App Store Connect API: app
  check and highest build number, with its tests in `ios-asc.test.mjs`, run
  with `node --test scripts/ios-asc.test.mjs`) and `ios-verify-signing.sh`
  (certificate and provisioning profile checks).
- `docs/releases/` — release records, one folder per app.
- `eas.json` — build/submit profile names and channels referenced by the
  workflows.

For Expo's docs, see [EAS Workflows](https://docs.expo.dev/eas/workflows/get-started/)
and [Development builds](https://docs.expo.dev/develop/development-builds/introduction/).
