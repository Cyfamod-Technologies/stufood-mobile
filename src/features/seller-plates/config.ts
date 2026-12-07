import { isVendorApp } from "~/lib/config/features";
import { isDemoMode } from "~/demo/flag";

/**
 * The one flag for "plate requests" and the "Build your own" side of the Menu
 * tab (docs/redesign/build-your-plate.md). The backend has no endpoints for
 * them yet, so the feature is off in real builds and on in demo mode, where it
 * runs on the in-memory mock in `mock-store.ts`. Set
 * `EXPO_PUBLIC_ENABLE_PLATE_REQUESTS="true"` to turn it on elsewhere (a dev
 * build against the mock, or later against the real API).
 */
export const isPlateRequestsEnabled =
  isVendorApp &&
  (isDemoMode || process.env.EXPO_PUBLIC_ENABLE_PLATE_REQUESTS === "true");

/**
 * Where plate data comes from. Flip to "remote" once the `/seller/plate-*`
 * routes in `api.ts` exist on the backend; nothing else needs to change.
 */
export const PLATE_API_SOURCE: "mock" | "remote" = "mock";
