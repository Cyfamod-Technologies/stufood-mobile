import { isDemoMode } from "~/demo/flag";

/**
 * The single switch for "Build your plate" in the customer app: the floating
 * button on the restaurant screen, the builder, review and request screens,
 * and the plate cards in Orders and Notifications. Off by default because the
 * backend has no plate endpoints yet; demo mode turns it on.
 *
 * Turn it on with `EXPO_PUBLIC_ENABLE_BUILD_PLATE="true"`.
 */
export const isBuildPlateEnabled =
  isDemoMode || process.env.EXPO_PUBLIC_ENABLE_BUILD_PLATE === "true";

/**
 * Where plate data comes from. Until the backend ships the endpoints in
 * `api.ts`, the app uses the in-memory `mock-service.ts`. Set
 * `EXPO_PUBLIC_PLATE_API="live"` to call the real API instead.
 */
export const isPlateApiLive = process.env.EXPO_PUBLIC_PLATE_API === "live";
