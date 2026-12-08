import { isVendorApp } from "~/lib/config/features";

/**
 * The one flag for "plate requests" and the "Build your own" side of the Menu
 * tab (docs/redesign/build-your-plate.md). **Off for now**, in real builds and
 * in demo mode alike: no banner, chip, Menu switch or plate screen shows or
 * runs, and the plate routes redirect home. Set
 * `EXPO_PUBLIC_ENABLE_PLATE_REQUESTS="true"` to turn it on (a dev build
 * against the in-memory `mock-store.ts`, or later against the real API).
 */
export const isPlateRequestsEnabled =
  isVendorApp && process.env.EXPO_PUBLIC_ENABLE_PLATE_REQUESTS === "true";

/**
 * Where plate data comes from. Flip to "remote" once the `/seller/plate-*`
 * routes in `api.ts` exist on the backend; nothing else needs to change.
 */
export const PLATE_API_SOURCE: "mock" | "remote" = "mock";
